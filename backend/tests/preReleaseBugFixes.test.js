const { test, describe, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const vm = require('node:vm');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const testMongoGuard = require('./testMongoGuard');

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test_jwt_secret_prerelease_bug_fixes';
}

const Player = require('../models/Player');
const Tournament = require('../models/Tournament');
const User = require('../models/User');
const UserSession = require('../models/UserSession');
const playerRouter = require('../routes/player');

const ROOT_DIR = path.resolve(__dirname, '../..');

const loadFrontendApiClientHarness = ({ initialPath = '/dashboard', axiosImpl } = {}) => {
  const publicRoutesSrc = fs.readFileSync(
    path.join(ROOT_DIR, 'Frontend/src/utils/publicRoutes.js'),
    'utf8'
  );
  const apiClientSrc = fs.readFileSync(
    path.join(ROOT_DIR, 'Frontend/src/utils/apiClient.js'),
    'utf8'
  );

  const storageMap = new Map();
  const localStorageMock = {
    getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
    setItem: (k, v) => storageMap.set(k, String(v)),
    removeItem: (k) => storageMap.delete(k),
    clear: () => storageMap.clear()
  };

  const eventTarget = new EventTarget();
  const windowMock = {
    location: { pathname: initialPath, href: `http://localhost:5173${initialPath}` },
    addEventListener: (type, fn) => eventTarget.addEventListener(type, fn),
    removeEventListener: (type, fn) => eventTarget.removeEventListener(type, fn),
    dispatchEvent: (ev) => eventTarget.dispatchEvent(ev)
  };

  class MockCustomEvent extends Event {
    constructor(type, params = {}) {
      super(type, params);
      this.detail = params.detail;
    }
  }

  // Evaluate publicRoutes.js in memory
  const publicRoutesExports = {};
  const publicRoutesTransformed = publicRoutesSrc
    .replace(/export const (\w+)\s*=/g, 'const $1 = exports.$1 =');
  vm.runInNewContext(publicRoutesTransformed, { exports: publicRoutesExports });

  // Evaluate apiClient.js in memory with mocked axios/window/localStorage
  const apiExports = {};
  const importMetaEnv = { DEV: true, PROD: false, VITE_API_URL: '' };
  const apiClientTransformed = apiClientSrc
    .replace(/import\s+axios\s+from\s+['"]axios['"];?/, '')
    .replace(/import\s+\{[^}]+\}\s+from\s+['"]\.\/publicRoutes['"];?/, '')
    .replace(/import\.meta\.env/g, '__IMPORT_META_ENV__')
    .replace(/export const (\w+)\s*=/g, 'const $1 = exports.$1 =');

  vm.runInNewContext(apiClientTransformed, {
    exports: apiExports,
    axios: axiosImpl,
    isPublicPagePath: publicRoutesExports.isPublicPagePath,
    __IMPORT_META_ENV__: importMetaEnv,
    window: windowMock,
    localStorage: localStorageMock,
    CustomEvent: MockCustomEvent,
    atob: (b64) => Buffer.from(b64, 'base64').toString('binary'),
    console
  });

  return {
    apiClient: apiExports,
    localStorage: localStorageMock,
    window: windowMock
  };
};

describe('Pre-Release Bug Fixes Suite (Offline / Zero Live DB)', () => {
  test('Mongo guard remains offline (readyState === 0) and rejects Atlas URIs', () => {
    assert.equal(mongoose.connection.readyState, 0);
    assert.equal(
      testMongoGuard.isProductionOrAtlasUri('mongodb+srv://user:pass@cluster0.mongodb.net/prod'),
      true
    );
  });

  describe('Bug 1: Strict Mandatory Photo Validation on Public Player Registration', () => {
    const validTournamentId = '661111111111111111111101';
    const validOrganizerId = '661111111111111111111102';
    const validSessionId = '661111111111111111111103';

    let server;
    let baseUrl;
    let savedPlayers = [];
    let bulkInsertedPlayers = [];
    let tournamentOpen = true;

    let origTournamentFindById;
    let origTournamentFindOne;
    let origTournamentFind;
    let origTournamentCountDocuments;
    let origUserFindById;
    let origUserSessionFindOne;
    let origPlayerCountDocuments;
    let origPlayerSave;
    let origPlayerInsertMany;
    let origStartSession;

    before(async () => {
      origTournamentFindById = Tournament.findById;
      origTournamentFindOne = Tournament.findOne;
      origTournamentFind = Tournament.find;
      origTournamentCountDocuments = Tournament.countDocuments;
      origUserFindById = User.findById;
      origUserSessionFindOne = UserSession.findOne;
      origPlayerCountDocuments = Player.countDocuments;
      origPlayerSave = Player.prototype.save;
      origPlayerInsertMany = Player.insertMany;
      origStartSession = mongoose.startSession;

      const makeChainableResult = (value) => ({
        select: () => makeChainableResult(value),
        limit: () => makeChainableResult(value),
        session: () => makeChainableResult(value),
        lean: async () => value,
        then: (resolve, reject) => Promise.resolve(value).then(resolve, reject)
      });

      Tournament.findById = (id) => {
        const match = String(id) === validTournamentId
          ? { _id: validTournamentId, organizer: validOrganizerId, isRegistrationOpen: tournamentOpen }
          : null;
        return makeChainableResult(match);
      };
      Tournament.findOne = () => makeChainableResult({ _id: validTournamentId, organizer: validOrganizerId });
      Tournament.find = () => makeChainableResult([{ _id: validTournamentId }]);
      Tournament.countDocuments = async () => 1;

      User.findById = () => makeChainableResult({ _id: validOrganizerId, plan: 'Pro', role: 'Organizer' });
      UserSession.findOne = () => makeChainableResult({
        _id: validSessionId,
        user: validOrganizerId,
        revokedAt: null,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000)
      });

      Player.countDocuments = () => makeChainableResult(0);
      Player.prototype.save = async function mockSave() {
        const obj = this.toObject();
        savedPlayers.push(obj);
        return obj;
      };
      Player.insertMany = async (docs) => {
        bulkInsertedPlayers.push(...docs);
        return docs;
      };
      mongoose.startSession = async () => ({
        withTransaction: async (fn) => await fn(),
        endSession: () => {}
      });

      const app = express();
      app.use(express.json());
      app.use('/api/players', playerRouter);
      server = http.createServer(app);
      await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
      baseUrl = `http://127.0.0.1:${server.address().port}`;
    });

    after(async () => {
      Tournament.findById = origTournamentFindById;
      Tournament.findOne = origTournamentFindOne;
      Tournament.find = origTournamentFind;
      Tournament.countDocuments = origTournamentCountDocuments;
      User.findById = origUserFindById;
      UserSession.findOne = origUserSessionFindOne;
      Player.countDocuments = origPlayerCountDocuments;
      Player.prototype.save = origPlayerSave;
      Player.insertMany = origPlayerInsertMany;
      mongoose.startSession = origStartSession;

      if (server) {
        await new Promise((resolve) => server.close(resolve));
      }
    });

    beforeEach(() => {
      savedPlayers = [];
      bulkInsertedPlayers = [];
      tournamentOpen = true;
    });

    const basePayload = {
      name: 'Virat Tester',
      fatherName: 'Prem Tester',
      age: 24,
      mobile: '9876543210',
      city: 'Jaipur',
      role: 'Batsman'
    };

    test('Rejects invalid tournamentId on public registration with HTTP 400', async () => {
      const res = await fetch(`${baseUrl}/api/players/public/not-an-object-id/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...basePayload,
          photoUrl: 'https://res.cloudinary.com/demo/image/upload/v1/player.jpg'
        })
      });
      const body = await res.json();
      assert.equal(res.status, 400);
      assert.equal(body.success, false);
      assert.equal(savedPlayers.length, 0);
    });

    for (const [label, invalidPhotoUrl] of [
      ['missing photoUrl (undefined)', undefined],
      ['empty string ""', ''],
      ['whitespace string "   "', '   '],
      ['blob URL', 'blob:http://localhost:5173/abc-123'],
      ['data URL', 'data:image/png;base64,iVBORw0KGgo='],
      ['non-URL string', 'not-a-valid-url'],
      ['placeholder URL', 'https://via.placeholder.com/150']
    ]) {
      test(`Rejects public registration with ${label} (HTTP 400, success: false)`, async () => {
        const payload = { ...basePayload };
        if (invalidPhotoUrl !== undefined) {
          payload.photoUrl = invalidPhotoUrl;
        }
        const res = await fetch(`${baseUrl}/api/players/public/${validTournamentId}/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const body = await res.json();
        assert.equal(res.status, 400);
        assert.equal(body.success, false);
        assert.equal(body.message, 'Player photo is required to complete registration.');
        assert.equal(savedPlayers.length, 0);
      });
    }

    test('Accepts public registration with a valid https Cloudinary photoUrl (trimmed) -> HTTP 201', async () => {
      const res = await fetch(`${baseUrl}/api/players/public/${validTournamentId}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...basePayload,
          photoUrl: '  https://res.cloudinary.com/dpg5olqt7/image/upload/v123/player.jpg  '
        })
      });
      const body = await res.json();
      assert.equal(res.status, 201);
      assert.equal(body.photoUrl, 'https://res.cloudinary.com/dpg5olqt7/image/upload/v123/player.jpg');
      assert.equal(body.source, 'PublicRegistration');
      assert.equal(savedPlayers.length, 1);
    });

    test('Organizer POST /api/players and POST /api/players/bulk remain unaffected without photoUrl', async () => {
      const orgToken = jwt.sign(
        { id: validOrganizerId, role: 'Organizer', sid: validSessionId },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      const singleRes = await fetch(`${baseUrl}/api/players`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${orgToken}`
        },
        body: JSON.stringify({
          name: 'Organizer Added Player',
          mobile: '9998887776',
          role: 'Bowler'
        })
      });
      const singleBody = await singleRes.json();
      assert.equal(singleRes.status, 200);
      assert.equal(singleBody.source, 'Organizer');
      assert.equal(singleBody.photoUrl, 'https://via.placeholder.com/150');

      const bulkRes = await fetch(`${baseUrl}/api/players/bulk`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${orgToken}`
        },
        body: JSON.stringify({
          players: [
            { name: 'CSV Player 1', mobile: '9111111111', role: 'Batsman' },
            { name: 'CSV Player 2', mobile: '9222222222', role: 'All-Rounder', photoUrl: 'https://res.cloudinary.com/dpg5olqt7/image/upload/v1/p2.jpg' }
          ]
        })
      });
      const bulkBody = await bulkRes.json();
      assert.equal(bulkRes.status, 200);
      assert.equal(bulkBody.insertedCount, 2);
      assert.equal(bulkInsertedPlayers[0].photoUrl, 'https://via.placeholder.com/150');
      assert.equal(bulkInsertedPlayers[1].photoUrl, 'https://res.cloudinary.com/dpg5olqt7/image/upload/v1/p2.jpg');
    });

    test('Frontend contract: PublicPlayerRegistration.jsx enforces uploaded photoUrl and decouples failed photoPreview', () => {
      const regSrc = fs.readFileSync(
        path.join(ROOT_DIR, 'Frontend/src/pages/PublicPlayerRegistration.jsx'),
        'utf8'
      );

      assert.match(regSrc, /const hasUploadedPhoto = Boolean\(String\(formData\.photoUrl \|\| ''\)\.trim\(\)\);/);
      assert.doesNotMatch(regSrc, /Boolean\(formData\.photoUrl \|\| photoPreview\)/);
      assert.match(regSrc, /setFormData\(\(prev\) => \(\{ \.\.\.prev, photoUrl: '' \}\)\);/);
      assert.match(regSrc, /const trimmedPhotoUrl = String\(formData\.photoUrl \|\| ''\)\.trim\(\);\s*if \(!trimmedPhotoUrl\)/);
      assert.match(regSrc, /disabled=\{isUploading \|\| isPhotoUploading \|\| isSubmitting \|\| !hasUploadedPhoto\}/);
    });
  });

  describe('Bug 2: Stale-Tab First-Login Redirect Fix & Contracts', () => {
    test('apiClient.js: delayed 401 from old-token after new-token login does NOT wipe new-token or emit session-expired', async () => {
      let rejectPendingOldRequest;
      const axiosMock = () => new Promise((_, reject) => {
        rejectPendingOldRequest = reject;
      });

      const harness = loadFrontendApiClientHarness({
        initialPath: '/dashboard',
        axiosImpl: axiosMock
      });

      let expiredEventCount = 0;
      let restoredEventCount = 0;
      const unsubExpired = harness.apiClient.onSessionExpired(() => { expiredEventCount += 1; });
      const unsubRestored = harness.apiClient.onSessionRestored(() => { restoredEventCount += 1; });

      // 1. Tab starts with old expired token and fires a pre-login request
      harness.localStorage.setItem('token', 'old-expired-token');
      const inFlightOldRequest = harness.apiClient.apiRequest({ path: '/api/tournament' });

      // 2. User logs in on the tab: new valid token stored & notifySessionRestored called
      harness.localStorage.setItem('token', 'new-valid-token');
      harness.apiClient.notifySessionRestored();
      assert.equal(restoredEventCount, 1);

      // 3. Delayed 401 arrives for the old request
      rejectPendingOldRequest({ response: { status: 401 } });
      await assert.rejects(inFlightOldRequest);

      // New token must remain intact and session-expired must NOT fire
      assert.equal(harness.localStorage.getItem('token'), 'new-valid-token');
      assert.equal(expiredEventCount, 0);

      unsubExpired();
      unsubRestored();
    });

    test('apiClient.js: genuine 401 matching current token on private route still clears session and emits session-expired', async () => {
      const axiosMock = async () => {
        const err = new Error('Unauthorized');
        err.response = { status: 401 };
        throw err;
      };

      const harness = loadFrontendApiClientHarness({
        initialPath: '/dashboard',
        axiosImpl: axiosMock
      });

      let expiredEventCount = 0;
      const unsubExpired = harness.apiClient.onSessionExpired(() => { expiredEventCount += 1; });

      harness.localStorage.setItem('token', 'active-revoked-token');
      await assert.rejects(harness.apiClient.apiRequest({ path: '/api/tournament' }));

      assert.equal(harness.localStorage.getItem('token'), null);
      assert.equal(expiredEventCount, 1);

      unsubExpired();
    });

    test('apiClient.js: 401 while already on /auth never wipes session or emits session-expired; restoreSuperAdminSession notifies restored', async () => {
      const axiosMock = async () => {
        const err = new Error('Unauthorized');
        err.response = { status: 401 };
        throw err;
      };

      const harness = loadFrontendApiClientHarness({
        initialPath: '/auth',
        axiosImpl: axiosMock
      });

      let expiredEventCount = 0;
      let restoredEventCount = 0;
      const unsubExpired = harness.apiClient.onSessionExpired(() => { expiredEventCount += 1; });
      const unsubRestored = harness.apiClient.onSessionRestored(() => { restoredEventCount += 1; });

      harness.localStorage.setItem('token', 'some-token-on-auth');
      await assert.rejects(harness.apiClient.apiRequest({ path: '/api/tournament' }));
      assert.equal(harness.localStorage.getItem('token'), 'some-token-on-auth');
      assert.equal(expiredEventCount, 0);

      harness.localStorage.setItem('adminToken', 'super-admin-token');
      harness.apiClient.restoreSuperAdminSession();
      assert.equal(harness.localStorage.getItem('token'), 'super-admin-token');
      assert.equal(restoredEventCount, 1);

      unsubExpired();
      unsubRestored();
    });

    test('Frontend contracts: App.jsx, Auth.jsx, TournamentContext.jsx, and publicRoutes.js preserve public routes and reset expiry state', () => {
      const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'Frontend/src/App.jsx'), 'utf8');
      const authSrc = fs.readFileSync(path.join(ROOT_DIR, 'Frontend/src/pages/Auth.jsx'), 'utf8');
      const ctxSrc = fs.readFileSync(path.join(ROOT_DIR, 'Frontend/src/context/TournamentContext.jsx'), 'utf8');
      const publicRoutesSrc = fs.readFileSync(path.join(ROOT_DIR, 'Frontend/src/utils/publicRoutes.js'), 'utf8');

      // App.jsx: SessionExpiryWatcher resets onSessionRestored & on /auth; Heartbeat skips /auth
      assert.match(appSrc, /onSessionRestored\(\(\) => setExpired\(false\)\)/);
      assert.match(appSrc, /if \(location\.pathname === '\/auth'\) \{\s*setExpired\(false\);\s*\}/);
      assert.match(appSrc, /const isAuthPage = location\.pathname === '\/auth';\s*React\.useEffect\(\(\) => \{\s*if \(isPublicSpectator \|\| isAuthPage\) return undefined;/);

      // Auth.jsx: skips auth header/redirect on login & register, notifies session restored after saving token
      assert.match(authSrc, /path:\s*'\/api\/auth\/login'[\s\S]*?skipAuthHeader:\s*true[\s\S]*?skipAuthRedirect:\s*true/);
      assert.match(authSrc, /path:\s*'\/api\/auth\/register'[\s\S]*?skipAuthHeader:\s*true[\s\S]*?skipAuthRedirect:\s*true/);
      assert.match(authSrc, /localStorage\.setItem\('token', res\.data\.token\);[\s\S]*?notifySessionRestored\(\);[\s\S]*?await fetchTournament\(\);/);

      // TournamentContext.jsx: defense-in-depth /auth skipAuthRedirect
      assert.match(ctxSrc, /skipAuthRedirect:\s*isPublicPagePath\(currentPath\)\s*\|\|\s*currentPath === '\/auth'/);

      // publicRoutes.js: all public routes remain intact
      for (const route of ['/live', '/live/', '/tournament/', '/broadcast/', '/register/', '/remote-bidding']) {
        assert.ok(publicRoutesSrc.includes(`'${route}'`), `Missing public route ${route}`);
      }
    });
  });
});
