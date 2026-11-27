const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const frontendSrc = path.resolve(__dirname, '../../Frontend/src');
const readFrontendFile = (relPath) => fs.readFileSync(path.join(frontendSrc, relPath), 'utf8');
const importFrontendModule = (relPath) => import(pathToFileURL(path.join(frontendSrc, relPath)).href);

describe('Phase C: Frontend Public Auth Safety, Shared Stream, Projector & ControlPanel Hydration', () => {
  describe('1. Public Route Classification (publicRoutes.js)', () => {
    test('1A. Identifies public spectator routes and canonical public paths accurately', async () => {
      const {
        isPublicSpectatorRoute,
        isCanonicalPublicSpectatorRoute,
        isPublicPagePath
      } = await importFrontendModule('utils/publicRoutes.js');

      const sampleId = '65f1a2b3c4d5e6f708091011';

      assert.equal(isCanonicalPublicSpectatorRoute(`/live/${sampleId}`), true);
      assert.equal(isCanonicalPublicSpectatorRoute(`/tournament/${sampleId}`), true);
      assert.equal(isCanonicalPublicSpectatorRoute('/live'), false);
      assert.equal(isCanonicalPublicSpectatorRoute('/dashboard'), false);

      assert.equal(isPublicSpectatorRoute('/live'), true);
      assert.equal(isPublicSpectatorRoute(`/live/${sampleId}`), true);
      assert.equal(isPublicSpectatorRoute(`/tournament/${sampleId}`), true);
      assert.equal(isPublicSpectatorRoute('/dashboard'), false);
      assert.equal(isPublicSpectatorRoute('/control-panel'), false);

      assert.equal(isPublicPagePath('/'), true);
      assert.equal(isPublicPagePath('/register/abc'), true);
      assert.equal(isPublicPagePath(`/live/${sampleId}`), true);
      assert.equal(isPublicPagePath(`/tournament/${sampleId}`), true);
      assert.equal(isPublicPagePath('/remote-bidding'), true);
      assert.equal(isPublicPagePath('/dashboard'), false);
      assert.equal(isPublicPagePath('/teams'), false);
    });
  });

  describe('2. Team Resolver & Public Auction Stream State Helpers', () => {
    test('2A. createTeamResolver resolves ObjectId strings, team names, populated objects, logos and shortNames', async () => {
      const { createTeamResolver } = await importFrontendModule('components/live-screen/teamResolver.js');
      const teams = [
        { _id: 't1', teamName: 'Royal Challengers', shortName: 'RCB', logoUrl: 'https://img/rcb.png' },
        { _id: 't2', teamName: 'Super Kings', logo: 'https://img/csk.png' }
      ];

      const resolver = createTeamResolver(teams);

      assert.equal(resolver.resolveTeam('t1')?.teamName, 'Royal Challengers');
      assert.equal(resolver.resolveTeam('  super kings ')?.teamName, 'Super Kings');
      assert.equal(resolver.getTeamShortName('t2'), 'SUP');
      assert.equal(resolver.getTeamLogo('t2'), 'https://img/csk.png');
      assert.equal(resolver.getTeamFullName({ _id: 't1' }), 'Royal Challengers');
      assert.equal(resolver.getTeamShortName('Titans'), 'TIT');
    });

    test('2B. deriveAuctionSnapshotState enforces Common BID isAwaitingTeam suppression and idle reset', async () => {
      const {
        isValidTournamentId,
        shouldApplyConfigVersion,
        deriveAuctionSnapshotState,
        deriveAudienceUpdateState,
        mapPublicStreamError
      } = await importFrontendModule('utils/publicAuctionStreamState.js');

      assert.equal(isValidTournamentId('65f1a2b3c4d5e6f708091011'), true);
      assert.equal(isValidTournamentId('invalid-id'), false);
      assert.equal(shouldApplyConfigVersion(5, 4), true);
      assert.equal(shouldApplyConfigVersion(5, 5), true);
      assert.equal(shouldApplyConfigVersion(4, 5), false);

      // Common BID awaiting team attribution (> basePrice with no highestBidder)
      const awaitingState = deriveAuctionSnapshotState({
        status: 'bidding',
        currentBid: 2500,
        activePlayer: { _id: 'p1', name: 'Player One', basePrice: 1000 },
        highestBidder: null,
        biddingActive: true
      });
      assert.equal(awaitingState.isAwaitingTeam, true);
      assert.equal(awaitingState.liveBid, 2500);
      assert.equal(awaitingState.liveTeam, '');
      assert.equal(awaitingState.liveTeamData, null);

      // Idle reset clears player and team cleanly
      const idleState = deriveAuctionSnapshotState({ status: 'idle', activePlayer: null });
      assert.equal(idleState.currentPlayer, null);
      assert.equal(idleState.liveBid, 0);
      assert.equal(idleState.liveTeam, '');

      // Incremental audience update for SOLD retains winning team
      const soldUpdate = deriveAudienceUpdateState({
        status: 'sold',
        bidAmount: 8000,
        teamId: 't1',
        teamName: 'Royal Challengers',
        shortName: 'RCB',
        logoUrl: 'https://img/rcb.png',
        player: { _id: 'p1', name: 'Player One', basePrice: 1000 }
      });
      assert.equal(soldUpdate.playerStatus, 'sold');
      assert.equal(soldUpdate.liveTeam, 'Royal Challengers');
      assert.equal(soldUpdate.isAwaitingTeam, false);

      // Incremental UNSOLD clears bidder while retaining current player
      const prevPlayer = { _id: 'p1', name: 'Player One', basePrice: 1000 };
      const unsoldUpdate = deriveAudienceUpdateState({
        status: 'unsold',
        bidAmount: 1000,
        teamId: 't1',
        teamName: 'Royal Challengers'
      }, prevPlayer);
      assert.equal(unsoldUpdate.playerStatus, 'unsold');
      assert.equal(unsoldUpdate.liveTeam, '');
      assert.deepEqual(unsoldUpdate.currentPlayer, prevPlayer);

      // Error mapping covers backend public error codes
      assert.equal(mapPublicStreamError({ response: { status: 403 } }).code, 'PUBLIC_LIVE_DISABLED');
      assert.equal(mapPublicStreamError({ response: { status: 404 } }).code, 'TOURNAMENT_NOT_FOUND');
      assert.equal(mapPublicStreamError({ response: { status: 429 } }).code, 'RATE_LIMITED');
      assert.equal(mapPublicStreamError({ message: 'PUBLIC_LIVE_DISABLED' }).code, 'PUBLIC_LIVE_DISABLED');
    });
  });

  describe('3. Public Auth Safety, Routing & Shared Stream Contracts', () => {
    test('3A. apiClient, TournamentContext and App protect public spectator sessions without login redirects', () => {
      const apiClientSrc = readFrontendFile('utils/apiClient.js');
      const contextSrc = readFrontendFile('context/TournamentContext.jsx');
      const appSrc = readFrontendFile('App.jsx');
      const streamHookSrc = readFrontendFile('hooks/usePublicAuctionStream.js');

      // apiClient provides publicApiRequest with no Auth header and never clears session on public pages
      assert.match(apiClientSrc, /export const publicApiRequest/);
      assert.match(apiClientSrc, /skipAuthHeader:\s*true/);
      assert.match(apiClientSrc, /skipAuthRedirect:\s*true/);
      assert.match(apiClientSrc, /isPublicPagePath\(window\.location\.pathname\)/);

      // TournamentContext bypasses organizer fetch on /live/:tournamentId and /tournament/:tournamentId
      assert.match(contextSrc, /isCanonicalPublicSpectatorRoute\(currentPath\)/);
      assert.match(contextSrc, /isTokenExpired\(token\)/);

      // App registers /live/:tournamentId cleanly without ProtectedRoute and suppresses auth/admin UI
      assert.match(appSrc, /<Route path="\/live\/:tournamentId" element=\{<PublicProjectorScreen \/>\} \/>/);
      assert.match(appSrc, /<Route path="\/live" element=\{<LiveScreen \/>\} \/>/);
      assert.match(appSrc, /isPublicSpectatorRoute\(location\.pathname\)/);

      // usePublicAuctionStream calls unauthenticated /hub endpoint & connects strictly to /public namespace
      assert.match(streamHookSrc, /publicApiRequest\(`\/api\/public\/tournaments\//);
      assert.match(streamHookSrc, /`\$\{getSocketBaseUrl\(\)\}\/public`/);
      assert.match(streamHookSrc, /publicCatalogRefresh/);
      assert.match(streamHookSrc, /publicAccessUpdated/);
      assert.match(streamHookSrc, /isOperatorOnline/);
      assert.match(streamHookSrc, /biddingPaused/);
      assert.match(streamHookSrc, /hasLiveActivityInSession/);
    });

    test('3B. deriveAuctionSnapshotState preserves biddingPaused flag for both idle and active snapshots', async () => {
      const { deriveAuctionSnapshotState } = await importFrontendModule('utils/publicAuctionStreamState.js');

      const pausedActive = deriveAuctionSnapshotState({
        status: 'bidding',
        currentBid: 2000,
        isAwaitingTeam: false,
        biddingActive: false,
        biddingPaused: true,
        isOperatorOnline: true,
        activePlayer: { _id: 'p1', name: 'Player One', basePrice: 2000 }
      });
      assert.equal(pausedActive.biddingPaused, true);
      assert.equal(pausedActive.biddingActive, false);
      assert.equal(pausedActive.isOperatorOnline, true);

      const preStartIntro = deriveAuctionSnapshotState({
        status: 'bidding',
        currentBid: 2000,
        isAwaitingTeam: false,
        biddingActive: false,
        biddingPaused: false,
        isOperatorOnline: true,
        activePlayer: { _id: 'p1', name: 'Player One', basePrice: 2000 }
      });
      assert.equal(preStartIntro.biddingPaused, false);
      assert.equal(preStartIntro.biddingActive, false);

      const idleSnapshot = deriveAuctionSnapshotState({
        status: 'idle',
        biddingActive: false,
        biddingPaused: false,
        isOperatorOnline: false
      });
      assert.equal(idleSnapshot.biddingPaused, false);
      assert.equal(idleSnapshot.isOperatorOnline, false);
    });
  });

  describe('4. Zero-Control Public Projector, All 4 Layouts, /live Compatibility & ControlPanel Race Fix', () => {
    test('4A. PublicProjectorScreen and LiveAuctionStage have zero organizer/display controls and keep all 4 layouts', () => {
      const projectorSrc = readFrontendFile('pages/PublicProjectorScreen.jsx');
      const stageSrc = readFrontendFile('components/live-screen/LiveAuctionStage.jsx');
      const legacyLiveSrc = readFrontendFile('pages/LiveScreen.jsx');
      const primitivesSrc = readFrontendFile('components/live-screen/BroadcastPrimitives.jsx');

      // Zero admin, exit, theme, layout, or break controls exposed to spectators
      for (const forbidden of [
        '/dashboard',
        '/auth',
        'BreakModeManager',
        'SettingsModal',
        'setDisplayMode',
        'setLayout',
        'setPhotoSize',
        'setScreenView',
        'setBreakView'
      ]) {
        assert.equal(projectorSrc.includes(forbidden), false, `PublicProjectorScreen must not contain ${forbidden}`);
        assert.equal(stageSrc.includes(forbidden), false, `LiveAuctionStage must not contain ${forbidden}`);
      }
      assert.equal(/\bExit\b/.test(projectorSrc), false, 'PublicProjectorScreen must not render an Exit button');

      // Preserves BreakViewRenderer, LiveAuctionStage, SoldUnsoldOverlay, PublicBrandSplash, watermark & public error states
      assert.match(projectorSrc, /<BreakViewRenderer/);
      assert.match(projectorSrc, /<LiveAuctionStage/);
      assert.match(projectorSrc, /<SoldUnsoldOverlay/);
      assert.match(projectorSrc, /<PublicBrandSplash/);
      assert.match(projectorSrc, /OPERATOR OFFLINE/);
      assert.match(projectorSrc, /AUCTION PAUSED/);
      assert.match(projectorSrc, /biddingPaused/);
      assert.match(primitivesSrc, /offline:\s*WifiOff/);
      assert.match(projectorSrc, /pointer-events-none select-none/);
      assert.match(projectorSrc, /\/branding\/clm-app-icon-180\.png/);
      assert.match(projectorSrc, /CricLeagueManager/);
      assert.match(projectorSrc, /PUBLIC_LIVE_DISABLED/);
      assert.match(projectorSrc, /TOURNAMENT_NOT_FOUND/);

      // All 4 layouts and Common BID suppression checks exist in LiveAuctionStage
      assert.match(stageSrc, /layout === 'classic'/);
      assert.match(stageSrc, /layout === 'split'/);
      assert.match(stageSrc, /layout === 'spotlight'/);
      assert.match(stageSrc, /LiveAuctionStage/);
      assert.match(stageSrc, /isAwaitingTeam/);

      // /live wrapper preserves backward-compatible redirect for signed-in organizers with zero /auth redirect
      assert.match(legacyLiveSrc, /<Navigate to=\{`\/live\/\$\{tournament\._id\}`\} replace \/>/);
      assert.equal(legacyLiveSrc.includes('/auth'), false, '/live must not redirect unauthenticated users to /auth');
    });

    test('4B. ControlPanel and useControlPanelSocket fix liveScreenConfig hydration race & normalize selectedSquadTeam', () => {
      const controlPanelSrc = readFrontendFile('pages/ControlPanel.jsx');
      const socketHookSrc = readFrontendFile('components/control-panel/useControlPanelSocket.js');

      assert.match(controlPanelSrc, /hasHydratedConfigRef/);
      assert.match(controlPanelSrc, /normalizeSquadSelection/);
      assert.match(controlPanelSrc, /initialScreenConfig\?\.version/);

      assert.match(socketHookSrc, /hasHydratedConfigRef && !hasHydratedConfigRef\.current/);
      assert.match(socketHookSrc, /hasHydratedConfigRef\?\.current && incomingVersion < configVersionRef\.current/);
      assert.match(socketHookSrc, /Math\.max\(configVersionRef\.current, incomingVersion\)/);
      assert.match(socketHookSrc, /if \(lastSyncedConfigRef\.current === nextKey\) return;/);
    });
  });
});
