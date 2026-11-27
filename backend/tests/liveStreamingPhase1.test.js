const { test, describe, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const http = require('http');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const { io: ioClient } = require('../../Frontend/node_modules/socket.io-client');

require('./testMongoGuard');

const Plan = require('../models/Plan');
const Tournament = require('../models/Tournament');
const Team = require('../models/Team');
const Player = require('../models/Player');
const AuctionState = require('../models/AuctionState');
const User = require('../models/User');
const UserSession = require('../models/UserSession');

const {
  DEFAULT_PLAN_POLICIES,
  getEffectivePlanPolicy,
  invalidatePlanCache
} = require('../utils/planPolicy');
const { seedAndBackfillPlans } = require('../routes/plan');
const {
  computeBroadcastPoolStats,
  computeBroadcastTeamRows,
  verifyStreamToken
} = require('../utils/broadcastStats');
const { decorateTeamsWithMaxBid } = require('../utils/maxBid');
const {
  clearAllPublicTournamentCaches
} = require('../services/publicTournamentService');
const { publicBroadcastIpLimiter } = require('../utils/rateLimiter');
const { initAuctionSockets } = require('../socket/auctionSocketHandler');
const {
  emitPublicAudienceUpdate,
  emitPublicBreakSnapshot,
  clearPublicBroadcastTimers
} = require('../socket/publicSocketHandler');
const { clearBiddingState } = require('../utils/biddingState');
const { getJwtSecret } = require('../utils/sessionAuth');

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test_jwt_secret_live_streaming_phase1';
}

const frontendSrc = path.resolve(__dirname, '../../Frontend/src');
const readFrontendFile = (relPath) => fs.readFileSync(path.join(frontendSrc, relPath), 'utf8');
const importFrontendModule = (relPath) => import(pathToFileURL(path.join(frontendSrc, relPath)).href);

const FORBIDDEN_KEYS = new Set([
  'mobile',
  'fatherName',
  'customData',
  'source',
  'organizer',
  'ownerName',
  'remoteAccessEnabled',
  'remoteUsername',
  'remotePasswordHash',
  'upiQrUrl',
  'upiId',
  'paymentMessage',
  'customFields',
  'autoIncrementSlabs',
  'broadcastStreamToken'
]);

const FORBIDDEN_SENTINELS = [
  '9888877777',
  'Secret Father',
  'SECRET-UTR-111',
  'Secret Team Owner',
  'secret_stream_token_value_12345',
  'Pending Hidden Player',
  'Rejected Hidden Player'
];

const assertNoForbiddenKeys = (obj, currentPath = 'root') => {
  if (obj === null || obj === undefined || typeof obj !== 'object') return;
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => assertNoForbiddenKeys(item, `${currentPath}[${idx}]`));
    return;
  }
  for (const [key, val] of Object.entries(obj)) {
    assert.equal(FORBIDDEN_KEYS.has(key), false, `Forbidden key "${key}" leaked at ${currentPath}.${key}`);
    assertNoForbiddenKeys(val, `${currentPath}.${key}`);
  }
};

const mockQuery = (result) => {
  const query = {
    select: () => query,
    session: () => query,
    lean: async () => result,
    then: (onFulfilled, onRejected) => Promise.resolve(result).then(onFulfilled, onRejected),
    catch: (onRejected) => Promise.resolve(result).catch(onRejected)
  };
  return query;
};

const waitForConnect = (sock) => new Promise((resolve, reject) => {
  if (sock.connected) return resolve();
  sock.once('connect', resolve);
  sock.once('connect_error', reject);
});

const waitForEvent = (sock, evt, timeoutMs = 2500) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error(`Timed out waiting for ${evt}`)), timeoutMs);
  sock.once(evt, (data) => {
    clearTimeout(timer);
    resolve(data);
  });
});

describe('Phase 1: Live Streaming Plan Flag, Broadcast Backend, /broadcast Socket & Transparent Overlay', () => {
  const organizerAId = new mongoose.Types.ObjectId('670000000000000000000101');
  const superAdminId = new mongoose.Types.ObjectId('670000000000000000000102');
  const tournamentAId = new mongoose.Types.ObjectId('670000000000000000000201');
  const tournamentBId = new mongoose.Types.ObjectId('670000000000000000000202');
  const team1Id = new mongoose.Types.ObjectId('670000000000000000000301');
  const team2Id = new mongoose.Types.ObjectId('670000000000000000000302');
  const playerIconId = new mongoose.Types.ObjectId('670000000000000000000401');
  const playerSoldId = new mongoose.Types.ObjectId('670000000000000000000402');
  const playerReadyId = new mongoose.Types.ObjectId('670000000000000000000403');
  const playerUnsoldId = new mongoose.Types.ObjectId('670000000000000000000404');
  const playerPendingId = new mongoose.Types.ObjectId('670000000000000000000405');
  const sessionAId = new mongoose.Types.ObjectId('670000000000000000000501');
  const sessionAdminId = new mongoose.Types.ObjectId('670000000000000000000502');

  const STREAM_TOKEN_A = 'secret_stream_token_value_12345_aaaaaaaaaaaaaaaa';
  const STREAM_TOKEN_B = 'stream_token_b_67890_bbbbbbbbbbbbbbbbbbbbbbbbbbbb';

  let mockState;
  let originals;
  let app;
  let server;
  let io;
  let baseUrl;
  let organizerAToken;
  let superAdminToken;
  const openClients = [];

  const trackClient = (c) => {
    openClients.push(c);
    return c;
  };

  const resetMockData = () => {
    mockState = {
      users: [
        { _id: organizerAId, role: 'Organizer', plan: 'Free' },
        { _id: superAdminId, role: 'SuperAdmin', plan: 'Pro' }
      ],
      planLiveStreamingEnabled: true,
      tournaments: [
        {
          _id: tournamentAId,
          name: 'Champions Trophy Auction',
          logoUrl: 'https://cdn.example/ct-logo.png',
          tournamentPoster: 'https://cdn.example/ct-poster.png',
          venue: 'Jaipur Arena',
          teamBudget: 100000,
          minPlayersPerTeam: 4,
          organizer: organizerAId,
          isPublicLiveEnabled: true,
          isBroadcastEnabled: true,
          broadcastStreamToken: STREAM_TOKEN_A,
          broadcastConfig: {
            themeId: 'stage-classic',
            activeScene: 'live',
            showTicker: true,
            showSponsors: true,
            showLowerThird: true,
            showPoolStats: true,
            sponsorRotationSec: 8,
            version: 1,
            updatedAtMs: 1700000000000
          },
          sponsors: [
            {
              _id: new mongoose.Types.ObjectId('670000000000000000000601'),
              name: 'Apex Sports',
              logoUrl: 'https://cdn.example/apex.png',
              label: 'Title Sponsor',
              isActive: true,
              order: 0
            },
            {
              _id: new mongoose.Types.ObjectId('670000000000000000000602'),
              name: 'Hidden Sponsor',
              logoUrl: 'https://cdn.example/hidden.png',
              label: 'Inactive',
              isActive: false,
              order: 1
            }
          ],
          liveScreenConfig: {
            displayMode: 'night',
            layout: 'classic',
            photoSize: 'medium',
            screenView: 'live',
            breakView: 'teams-dashboard',
            selectedSquadTeam: '',
            version: 1,
            updatedAtMs: 1
          }
        },
        {
          _id: tournamentBId,
          name: 'Second League',
          venue: 'Delhi',
          teamBudget: 100000,
          minPlayersPerTeam: 4,
          organizer: superAdminId,
          isPublicLiveEnabled: true,
          isBroadcastEnabled: true,
          broadcastStreamToken: STREAM_TOKEN_B,
          broadcastConfig: {
            themeId: 'stage-classic',
            activeScene: 'live',
            showTicker: true,
            showSponsors: true,
            showLowerThird: true,
            showPoolStats: true,
            sponsorRotationSec: 8,
            version: 1,
            updatedAtMs: 1
          },
          sponsors: []
        }
      ],
      teams: [
        {
          _id: team1Id,
          teamName: 'Royal Strikers',
          shortName: 'RS',
          ownerName: 'Secret Team Owner',
          mobile: '9888877777',
          tournament: tournamentAId,
          organizer: organizerAId,
          logoUrl: 'https://cdn.example/rs.png',
          totalPurse: 100000,
          remainingPurse: 70000
        },
        {
          _id: team2Id,
          teamName: 'Thunder Kings',
          shortName: 'TK',
          ownerName: 'Second Owner',
          mobile: '9777766666',
          tournament: tournamentAId,
          organizer: organizerAId,
          logoUrl: 'https://cdn.example/tk.png',
          totalPurse: 100000,
          remainingPurse: 100000
        }
      ],
      players: [
        {
          _id: playerIconId,
          name: 'Icon Captain',
          age: 29,
          mobile: '9888877777',
          fatherName: 'Secret Father',
          city: 'Jaipur',
          role: 'All-Rounder',
          category: 'Marquee',
          basePrice: 5000,
          organizer: organizerAId,
          tournament: tournamentAId,
          approvalStatus: 'Approved',
          auctionStatus: 'Icon',
          isIcon: true,
          soldTo: team1Id,
          soldPrice: 10000,
          customData: { utr: 'SECRET-UTR-111' }
        },
        {
          _id: playerSoldId,
          name: 'Virat Star',
          age: 26,
          mobile: '9888877777',
          city: 'Delhi',
          role: 'Batsman',
          category: 'Grade A',
          basePrice: 5000,
          organizer: organizerAId,
          tournament: tournamentAId,
          approvalStatus: 'Approved',
          auctionStatus: 'Sold',
          isIcon: false,
          soldTo: team1Id,
          soldPrice: 20000,
          soldAt: new Date('2026-11-25T10:00:00.000Z')
        },
        {
          _id: playerReadyId,
          name: 'Active Batter',
          age: 23,
          mobile: '9888877777',
          city: 'Kota',
          role: 'Batsman',
          category: 'Uncategorized',
          basePrice: 2000,
          organizer: organizerAId,
          tournament: tournamentAId,
          approvalStatus: 'Approved',
          auctionStatus: 'ReadyForAuction',
          isIcon: false,
          soldTo: null,
          soldPrice: 0
        },
        {
          _id: playerUnsoldId,
          name: 'Unsold Bowler',
          age: 24,
          mobile: '9888877777',
          city: 'Ajmer',
          role: 'Bowler',
          category: 'Grade B',
          basePrice: 1000,
          organizer: organizerAId,
          tournament: tournamentAId,
          approvalStatus: 'Approved',
          auctionStatus: 'Unsold',
          isIcon: false,
          soldTo: null,
          soldPrice: 0
        },
        {
          _id: playerPendingId,
          name: 'Pending Hidden Player',
          age: 21,
          mobile: '9888877777',
          city: 'Pune',
          role: 'Bowler',
          basePrice: 1000,
          organizer: organizerAId,
          tournament: tournamentAId,
          approvalStatus: 'Pending',
          auctionStatus: 'ReadyForAuction',
          isIcon: false
        }
      ],
      auctionStates: [
        {
          _id: new mongoose.Types.ObjectId(),
          organizer: organizerAId,
          tournament: tournamentAId,
          status: 'bidding',
          activePlayer: playerReadyId,
          currentBid: 6000,
          highestBidder: team2Id,
          isAwaitingTeam: false,
          version: 7
        }
      ]
    };
  };

  before(async () => {
    originals = {
      TournamentFindById: Tournament.findById,
      TournamentFindOne: Tournament.findOne,
      TournamentFind: Tournament.find,
      TournamentFindByIdAndUpdate: Tournament.findByIdAndUpdate,
      TournamentCountDocuments: Tournament.countDocuments,
      TeamFind: Team.find,
      PlayerFind: Player.find,
      PlayerAggregate: Player.aggregate,
      AuctionStateFindOne: AuctionState.findOne,
      UserFindById: User.findById,
      UserSessionFindOne: UserSession.findOne,
      PlanFind: Plan.find,
      PlanUpdateOne: Plan.updateOne,
      PlanInsertMany: Plan.insertMany,
      ReadyStateDesc: Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState') ||
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(mongoose.connection), 'readyState')
    };

    Object.defineProperty(mongoose.connection, 'readyState', {
      value: 1,
      configurable: true
    });

    resetMockData();

    Tournament.findById = (id) => mockQuery(
      mockState.tournaments.find((t) => String(t._id) === String(id)) || null
    );
    Tournament.findOne = (filter = {}) => mockQuery(
      mockState.tournaments.find((t) =>
        (!filter._id || String(t._id) === String(filter._id)) &&
        (!filter.organizer || String(t.organizer) === String(filter.organizer))
      ) || null
    );
    Tournament.find = (filter = {}) => mockQuery(
      mockState.tournaments.filter((t) => !filter.organizer || String(t.organizer) === String(filter.organizer))
    );
    Tournament.countDocuments = async (filter = {}) =>
      mockState.tournaments.filter((t) => !filter.organizer || String(t.organizer) === String(filter.organizer)).length;
    Tournament.findByIdAndUpdate = (id, update = {}) => {
      const doc = mockState.tournaments.find((t) => String(t._id) === String(id)) || null;
      if (doc && update.$set) {
        Object.assign(doc, update.$set);
      }
      return mockQuery(doc);
    };

    Team.find = (filter = {}) => {
      const allMatches = mockState.teams.filter((tm) => {
        const str = JSON.stringify(filter);
        if (str.includes(String(tournamentBId)) && String(tm.tournament) !== String(tournamentBId)) return false;
        if (str.includes(String(tournamentAId)) && String(tm.tournament) !== String(tournamentAId)) return false;
        return true;
      });
      return mockQuery(allMatches);
    };

    Player.find = (filter = {}) => {
      const str = JSON.stringify(filter);
      const matches = mockState.players.filter((p) => {
        if (str.includes('"Pending"') && p.approvalStatus !== 'Pending') return false;
        if (str.includes('"Approved"') && p.approvalStatus !== 'Approved') return false;
        if (str.includes('"ReadyForAuction"') && p.auctionStatus !== 'ReadyForAuction') return false;
        if (str.includes(String(tournamentBId)) && String(p.tournament) !== String(tournamentBId)) return false;
        if (str.includes(String(tournamentAId)) && String(p.tournament) !== String(tournamentAId)) return false;
        return true;
      });
      return mockQuery(matches);
    };

    Player.aggregate = () => ({
      session: async () => {
        const grouped = new Map();
        for (const p of mockState.players) {
          if (['Sold', 'Icon'].includes(p.auctionStatus) && p.soldTo) {
            const key = String(p.soldTo);
            grouped.set(key, (grouped.get(key) || 0) + 1);
          }
        }
        return Array.from(grouped.entries()).map(([_id, count]) => ({ _id, count }));
      }
    });

    AuctionState.findOne = (filter = {}) => mockQuery(
      mockState.auctionStates.find((s) => !filter.tournament || String(s.tournament) === String(filter.tournament)) || null
    );

    User.findById = (id) => mockQuery(
      mockState.users.find((u) => String(u._id) === String(id)) || null
    );

    UserSession.findOne = (query = {}) => {
      const sid = String(query?._id || '');
      const uid = String(query?.user || '');
      const ok =
        (sid === String(sessionAId) && uid === String(organizerAId)) ||
        (sid === String(sessionAdminId) && uid === String(superAdminId));
      return mockQuery(
        ok
          ? {
              _id: query._id,
              user: query.user,
              revokedAt: null,
              expiresAt: new Date(Date.now() + 60 * 60 * 1000)
            }
          : null
      );
    };

    const mockPlans = [
      { _id: new mongoose.Types.ObjectId(), name: 'Free', teamLimit: 3, playerLimit: 50, canPublicRegistration: false, canViewTeams: false, canLiveScreen: false, canCustomFields: false, canRemoteBidding: false, canLiveStreaming: true, price: 0 },
      { _id: new mongoose.Types.ObjectId(), name: 'Basic', teamLimit: 8, playerLimit: 150, canPublicRegistration: false, canViewTeams: true, canLiveScreen: true, canCustomFields: false, canRemoteBidding: false, canLiveStreaming: true, price: 2999 },
      { _id: new mongoose.Types.ObjectId(), name: 'Pro', teamLimit: -1, playerLimit: -1, canPublicRegistration: true, canViewTeams: true, canLiveScreen: true, canCustomFields: true, canRemoteBidding: true, canLiveStreaming: true, price: 7999 }
    ];
    Plan.find = () => {
      const dynamicPlans = mockPlans.map((p) => ({
        ...p,
        canLiveStreaming: p.name === 'Free' ? mockState.planLiveStreamingEnabled : true
      }));
      return mockQuery(dynamicPlans);
    };
    Plan.updateOne = async () => ({ acknowledged: true });
    Plan.insertMany = async () => [];

    organizerAToken = jwt.sign(
      { id: String(organizerAId), role: 'Organizer', plan: 'Free', sid: String(sessionAId) },
      getJwtSecret(),
      { expiresIn: '2h' }
    );
    superAdminToken = jwt.sign(
      { id: String(superAdminId), role: 'SuperAdmin', plan: 'Pro', sid: String(sessionAdminId) },
      getJwtSecret(),
      { expiresIn: '2h' }
    );

    app = express();
    app.use(express.json());
    const broadcastRoutes = require('../routes/broadcast');
    app.use('/api/broadcast', broadcastRoutes.organizerRouter);
    app.use('/api/public/broadcast', broadcastRoutes.publicRouter);

    server = http.createServer(app);
    io = new Server(server, { cors: { origin: '*' } });
    app.set('io', io);
    initAuctionSockets(io);

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    for (const c of openClients) {
      try { c.disconnect(); } catch {}
    }
    clearPublicBroadcastTimers();
    clearAllPublicTournamentCaches();
    clearBiddingState();
    invalidatePlanCache();
    publicBroadcastIpLimiter.resetAll();

    if (io) await new Promise((resolve) => io.close(resolve));
    else if (server) await new Promise((resolve) => server.close(resolve));

    Tournament.findById = originals.TournamentFindById;
    Tournament.findOne = originals.TournamentFindOne;
    Tournament.find = originals.TournamentFind;
    Tournament.findByIdAndUpdate = originals.TournamentFindByIdAndUpdate;
    Tournament.countDocuments = originals.TournamentCountDocuments;
    Team.find = originals.TeamFind;
    Player.find = originals.PlayerFind;
    Player.aggregate = originals.PlayerAggregate;
    AuctionState.findOne = originals.AuctionStateFindOne;
    User.findById = originals.UserFindById;
    UserSession.findOne = originals.UserSessionFindOne;
    Plan.find = originals.PlanFind;
    Plan.updateOne = originals.PlanUpdateOne;
    Plan.insertMany = originals.PlanInsertMany;
    if (originals.ReadyStateDesc) {
      Object.defineProperty(mongoose.connection, 'readyState', originals.ReadyStateDesc);
    } else {
      delete mongoose.connection.readyState;
    }
  });

  beforeEach(() => {
    resetMockData();
    clearAllPublicTournamentCaches();
    clearBiddingState();
    invalidatePlanCache();
    publicBroadcastIpLimiter.resetAll();
  });

  test('1. Plan.canLiveStreaming defaults to true, backfills legacy plans, and enforces when toggled off', async () => {
    const planDoc = new Plan({ name: 'Free', price: 0 });
    assert.equal(planDoc.canLiveStreaming, true);
    assert.equal(DEFAULT_PLAN_POLICIES.Free.canLiveStreaming, true);
    assert.equal(DEFAULT_PLAN_POLICIES.Basic.canLiveStreaming, true);
    assert.equal(DEFAULT_PLAN_POLICIES.Pro.canLiveStreaming, true);

    // Backfill test on legacy plan missing canLiveStreaming
    const originalFind = Plan.find;
    const originalUpdateOne = Plan.updateOne;
    let capturedUpdate = null;
    try {
      Plan.find = async () => [{ _id: 'p1', name: 'Free', playerLimit: 50, canLiveScreen: false, canCustomFields: false }];
      Plan.updateOne = async (_filter, update) => {
        capturedUpdate = update;
        return { acknowledged: true };
      };
      await seedAndBackfillPlans();
      assert.equal(capturedUpdate?.$set?.canLiveStreaming, true);
    } finally {
      Plan.find = originalFind;
      Plan.updateOne = originalUpdateOne;
    }

    // Disable canLiveStreaming on Free plan -> blocks Free organizer & public broadcast snapshot, but allows SuperAdmin
    mockState.planLiveStreamingEnabled = false;
    invalidatePlanCache();

    const freePolicy = await getEffectivePlanPolicy('Free');
    assert.equal(freePolicy.canLiveStreaming, false);

    const orgConfigRes = await fetch(`${baseUrl}/api/broadcast/config?tournamentId=${tournamentAId}`, {
      headers: { Authorization: `Bearer ${organizerAToken}` }
    });
    assert.equal(orgConfigRes.status, 403);
    const orgConfigBody = await orgConfigRes.json();
    assert.equal(orgConfigBody.code, 'PLAN_FEATURE_DISABLED');

    const pubDisabledByPlanRes = await fetch(
      `${baseUrl}/api/public/broadcast/${tournamentAId}/snapshot?token=${STREAM_TOKEN_A}`
    );
    assert.equal(pubDisabledByPlanRes.status, 403);
    const pubBody = await pubDisabledByPlanRes.json();
    assert.equal(pubBody.code, 'PLAN_FEATURE_DISABLED');

    // Genuine SuperAdmin bypasses plan gate
    const adminRes = await fetch(`${baseUrl}/api/broadcast/config?tournamentId=${tournamentBId}`, {
      headers: { Authorization: `Bearer ${superAdminToken}` }
    });
    assert.equal(adminRes.status, 200);
  });

  test('2. broadcastStats.js math matches backend purse/maxBid and computes ICON/RETAINED, PURCHASED, AVAILABLE, TO PURCHASE', () => {
    assert.equal(verifyStreamToken(STREAM_TOKEN_A, STREAM_TOKEN_A), true);
    assert.equal(verifyStreamToken(STREAM_TOKEN_A, 'wrong_token'), false);
    assert.equal(verifyStreamToken(STREAM_TOKEN_A, ''), false);

    const decorated = decorateTeamsWithMaxBid({
      teams: mockState.teams,
      auctionState: {
        minPlayersPerTeam: 4,
        squadCountMap: new Map([[String(team1Id), 2]]),
        tournamentMinBasePrice: 2000
      },
      currentBasePrice: 2000
    });

    const breakSnapshot = {
      squadsByTeam: {
        [String(team1Id)]: [mockState.players[0], mockState.players[1]],
        [String(team2Id)]: []
      }
    };

    const rows = computeBroadcastTeamRows({ teams: decorated, breakSnapshot });
    assert.equal(rows.length, 2);

    // Team 1: 1 Icon (10k), 1 Purchased (20k), min 4 => available = 2, spent = 30k, rem = 70k, maxBid = 70k - (2-1)*2k = 68k
    assert.equal(rows[0].iconRetained, 1);
    assert.equal(rows[0].purchased, 1);
    assert.equal(rows[0].available, 2);
    assert.equal(rows[0].spentAmount, 30000);
    assert.equal(rows[0].remainingBalance, 70000);
    assert.equal(rows[0].maxBidLimit, decorated[0].maxBid);
    assert.equal(rows[0].maxBidLimit, 68000);

    // Team 2: 0 Icon, 0 Purchased, min 4 => available = 4, spent = 0, rem = 100k, maxBid = 100k - 3*2k = 94k
    assert.equal(rows[1].iconRetained, 0);
    assert.equal(rows[1].purchased, 0);
    assert.equal(rows[1].available, 4);
    assert.equal(rows[1].maxBidLimit, 94000);

    const approvedPlayers = mockState.players.filter((p) => p.approvalStatus === 'Approved');
    const poolStats = computeBroadcastPoolStats({
      players: approvedPlayers,
      teams: decorated,
      breakSnapshot
    });
    assert.deepEqual(poolStats, {
      total: 4,
      iconRetained: 1,
      sold: 1,
      unsold: 1,
      available: 1,
      toPurchase: 6
    });
  });

  test('3. Broadcast Snapshot API enforces token/toggle security, strips private data, and stays independent of isPublicLiveEnabled', async () => {
    // Missing / wrong token rejected
    const noTokenRes = await fetch(`${baseUrl}/api/public/broadcast/${tournamentAId}/snapshot`);
    assert.equal(noTokenRes.status, 403);
    assert.equal((await noTokenRes.json()).code, 'INVALID_STREAM_TOKEN');

    const badTokenRes = await fetch(`${baseUrl}/api/public/broadcast/${tournamentAId}/snapshot?token=bad_token`);
    assert.equal(badTokenRes.status, 403);
    assert.equal((await badTokenRes.json()).code, 'INVALID_STREAM_TOKEN');

    // Independent of isPublicLiveEnabled === false
    mockState.tournaments[0].isPublicLiveEnabled = false;
    const validRes = await fetch(
      `${baseUrl}/api/public/broadcast/${tournamentAId}/snapshot?token=${STREAM_TOKEN_A}`
    );
    assert.equal(validRes.status, 200);
    assert.equal(validRes.headers.get('cache-control'), 'no-store');
    const body = await validRes.json();

    assert.equal(body.success, true);
    assert.equal(body.data.tournament.name, 'Champions Trophy Auction');
    assert.equal(body.data.sponsors.length, 1);
    assert.equal(body.data.sponsors[0].name, 'Apex Sports');
    assert.equal(body.data.broadcastStats.iconRetained, 1);
    assert.equal(body.data.broadcastStats.sold, 1);
    assert.equal(body.data.broadcastStats.toPurchase, 6);
    assert.equal(body.data.broadcastTeams[0].iconRetained, 1);
    assert.equal(body.data.broadcastTeams[0].purchased, 1);

    // Zero private field / sentinel leakage
    assertNoForbiddenKeys(body.data, 'broadcastSnapshot');
    const serialized = JSON.stringify(body.data);
    for (const sentinel of FORBIDDEN_SENTINELS) {
      assert.equal(serialized.includes(sentinel), false, `Secret sentinel "${sentinel}" leaked!`);
    }

    // Disabled broadcast rejects cleanly
    mockState.tournaments[0].isBroadcastEnabled = false;
    const disabledRes = await fetch(
      `${baseUrl}/api/public/broadcast/${tournamentAId}/snapshot?token=${STREAM_TOKEN_A}`
    );
    assert.equal(disabledRes.status, 403);
    assert.equal((await disabledRes.json()).code, 'BROADCAST_DISABLED');
  });

  test('4. Read-only /broadcast Socket.IO isolates rooms, rejects client writes, syncs mutations, and disconnects on token regeneration', async () => {
    // Reject wrong token at handshake
    const badClient = trackClient(
      ioClient(`${baseUrl}/broadcast`, {
        auth: { tournamentId: String(tournamentAId), token: 'wrong_token' },
        reconnection: false
      })
    );
    const badErr = await new Promise((resolve) => badClient.once('connect_error', resolve));
    assert.equal(badErr.message, 'INVALID_STREAM_TOKEN');
    badClient.disconnect();

    // Connect Tournament A broadcast viewer + Tournament B broadcast viewer + Tournament A /public projector viewer
    const clientA = trackClient(
      ioClient(`${baseUrl}/broadcast`, {
        auth: { tournamentId: String(tournamentAId), token: STREAM_TOKEN_A },
        reconnection: false
      })
    );
    const cfgPromiseA = waitForEvent(clientA, 'broadcastConfigSync');
    const sponsorsPromiseA = waitForEvent(clientA, 'broadcastSponsorsSync');
    const auctionPromiseA = waitForEvent(clientA, 'publicAuctionSync');
    await waitForConnect(clientA);

    const [cfgA, sponsorsA, auctionA] = await Promise.all([cfgPromiseA, sponsorsPromiseA, auctionPromiseA]);
    assert.equal(cfgA.themeId, 'stage-classic');
    assert.equal(sponsorsA.length, 1);
    assert.equal(auctionA.activePlayer.name, 'Active Batter');

    const clientB = trackClient(
      ioClient(`${baseUrl}/broadcast`, {
        auth: { tournamentId: String(tournamentBId), token: STREAM_TOKEN_B },
        reconnection: false
      })
    );
    await waitForConnect(clientB);

    const publicProjA = trackClient(
      ioClient(`${baseUrl}/public`, {
        auth: { tournamentId: String(tournamentAId) },
        reconnection: false
      })
    );
    await waitForConnect(publicProjA);

    // Client-emitted event must be rejected with READ_ONLY_BROADCAST_SOCKET
    const readOnlyErrPromise = waitForEvent(clientA, 'broadcastSocketError');
    const ackRes = await new Promise((resolve) => {
      clientA.emit('broadcastConfigUpdate', { activeScene: 'clean-camera' }, resolve);
    });
    const readOnlyErr = await readOnlyErrPromise;
    assert.equal(ackRes.code, 'READ_ONLY_BROADCAST_SOCKET');
    assert.equal(readOnlyErr.code, 'READ_ONLY_BROADCAST_SOCKET');

    // Room isolation: Tournament A update must NOT leak to Tournament B
    let leakedToB = false;
    clientB.on('updateAudienceScreen', () => { leakedToB = true; });
    clientB.on('broadcastConfigUpdate', () => { leakedToB = true; });

    const bidPromiseA = waitForEvent(clientA, 'updateAudienceScreen');
    emitPublicAudienceUpdate(io, tournamentAId, {
      tournamentId: String(tournamentAId),
      bidAmount: 9000,
      teamId: team2Id,
      teamName: 'Thunder Kings',
      player: mockState.players[2],
      status: 'bidding',
      version: 9,
      biddingActive: true
    });
    const receivedBidA = await bidPromiseA;
    assert.equal(receivedBidA.bidAmount, 9000);
    assertNoForbiddenKeys(receivedBidA, 'socketAudienceUpdate');

    // Organizer scene switch via PUT /api/broadcast/config reaches Tournament A /broadcast only
    const sceneUpdatePromise = waitForEvent(clientA, 'broadcastConfigUpdate');
    const putSceneRes = await fetch(`${baseUrl}/api/broadcast/config?tournamentId=${tournamentAId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${organizerAToken}`
      },
      body: JSON.stringify({ activeScene: 'team-budget' })
    });
    assert.equal(putSceneRes.status, 200);
    const receivedScene = await sceneUpdatePromise;
    assert.equal(receivedScene.activeScene, 'team-budget');

    // Break snapshot reaches /broadcast even when isPublicLiveEnabled === false
    mockState.tournaments[0].isPublicLiveEnabled = false;
    const statsSyncPromise = waitForEvent(clientA, 'broadcastStatsSync');
    await emitPublicBreakSnapshot(io, tournamentAId);
    const statsSync = await statsSyncPromise;
    assert.equal(statsSync.broadcastStats.toPurchase, 6);
    assert.equal(leakedToB, false, 'Tournament A events leaked into Tournament B /broadcast room!');

    // Token regeneration disconnects stale /broadcast sockets without disconnecting /public
    const accessRevokedPromise = waitForEvent(clientA, 'broadcastAccessUpdated');
    const disconnectPromise = new Promise((resolve) => clientA.once('disconnect', resolve));
    const regenRes = await fetch(`${baseUrl}/api/broadcast/token/regenerate?tournamentId=${tournamentAId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${organizerAToken}` }
    });
    assert.equal(regenRes.status, 200);
    const regenBody = await regenRes.json();
    assert.ok(regenBody.data.streamToken && regenBody.data.streamToken !== STREAM_TOKEN_A);

    const revokedEvt = await accessRevokedPromise;
    assert.equal(revokedEvt.reason, 'TOKEN_REVOKED');
    await disconnectPromise;
    assert.equal(clientA.connected, false);
    assert.equal(publicProjA.connected, true, '/public projector socket must stay connected on broadcast token rotation');
  });

  test('5. Frontend /broadcast route safety, transparent shell, Theme 1 fields, and Common BID suppression contracts', async () => {
    const {
      isPublicSpectatorRoute,
      isCanonicalPublicSpectatorRoute,
      isPublicPagePath
    } = await importFrontendModule('utils/publicRoutes.js');

    const sampleId = '670000000000000000000201';
    assert.equal(isPublicSpectatorRoute(`/broadcast/${sampleId}`), true);
    assert.equal(isCanonicalPublicSpectatorRoute(`/broadcast/${sampleId}`), true);
    assert.equal(isPublicPagePath(`/broadcast/${sampleId}`), true);

    const appSrc = readFrontendFile('App.jsx');
    const overlayPageSrc = readFrontendFile('pages/BroadcastOverlayScreen.jsx');
    const shellSrc = readFrontendFile('components/broadcast/BroadcastViewportShell.jsx');
    const lowerThirdSrc = readFrontendFile('components/broadcast/BroadcastLowerThird.jsx');
    const budgetOverlaySrc = readFrontendFile('components/broadcast/scenes/TeamBudgetOverlay.jsx');
    const tickerSrc = readFrontendFile('components/broadcast/BroadcastPurseTicker.jsx');

    assert.match(appSrc, /<Route path="\/broadcast\/:tournamentId" element=\{<BroadcastOverlayScreen \/>\} \/>/);
    assert.equal(overlayPageSrc.includes('PublicBrandSplash'), false);
    assert.equal(shellSrc.includes("background', 'transparent', 'important'"), true);

    // Zero via.placeholder.com, zero serial/lot/form number, zero fake hand tags
    for (const src of [overlayPageSrc, lowerThirdSrc, budgetOverlaySrc, tickerSrc]) {
      assert.equal(src.includes('via.placeholder.com'), false);
      assert.equal(/formNumber|lotNumber|battingHand|bowlingStyle/i.test(src), false);
    }

    // Required Team Budget Dashboard columns
    for (const col of ['ICON / RETAINED', 'PURCHASED', 'AVAILABLE', 'SPENT AMOUNT', 'REMAINING BALANCE', 'MAX BID LIMIT']) {
      assert.equal(budgetOverlaySrc.includes(col), true, `Missing required column: ${col}`);
    }

    // Strict Common BID (isAwaitingTeam) suppression without forbidden placeholder copy
    assert.match(lowerThirdSrc, /!isAwaitingTeam/);
    assert.match(tickerSrc, /isAwaitingTeam \? null : leadingTeam/);
    for (const forbiddenText of ['Waiting for Team', 'Team Pending', 'Unclaimed']) {
      assert.equal(lowerThirdSrc.includes(forbiddenText), false);
      assert.equal(tickerSrc.includes(forbiddenText), false);
    }
  });
});
