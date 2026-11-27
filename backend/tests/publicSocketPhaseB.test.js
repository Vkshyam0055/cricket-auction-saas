const { test, describe, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const { io: ioClient } = require('../../Frontend/node_modules/socket.io-client');

const Tournament = require('../models/Tournament');
const Team = require('../models/Team');
const Player = require('../models/Player');
const AuctionState = require('../models/AuctionState');
const User = require('../models/User');
const UserSession = require('../models/UserSession');
const auctionService = require('../services/auctionService');
const playerAuctionService = require('../services/playerAuctionService');
const { initAuctionSockets } = require('../socket/auctionSocketHandler');
const {
  emitPublicAudienceUpdate,
  emitPublicAccessUpdated,
  clearPublicBroadcastTimers
} = require('../socket/publicSocketHandler');
const { clearAllPublicTournamentCaches } = require('../services/publicTournamentService');
const {
  isBiddingActive,
  isBiddingPaused,
  hasActiveOperators,
  setBiddingActive,
  clearBiddingState
} = require('../utils/biddingState');
const { getJwtSecret } = require('../utils/sessionAuth');

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test_jwt_secret_phase_b_public_sockets';
}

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
  'bidButton1',
  'bidButton2',
  'bidButton3',
  'biddingButtonsCount',
  'isRegistrationOpen',
  'approvalStatus'
]);

const assertNoForbiddenKeys = (obj, path = 'root') => {
  if (obj === null || obj === undefined || typeof obj !== 'object') return;
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => assertNoForbiddenKeys(item, `${path}[${idx}]`));
    return;
  }
  for (const [key, val] of Object.entries(obj)) {
    assert.equal(FORBIDDEN_KEYS.has(key), false, `Forbidden key "${key}" leaked at ${path}.${key}`);
    assertNoForbiddenKeys(val, `${path}.${key}`);
  }
};

const waitMs = (ms) => new Promise((r) => setTimeout(r, ms));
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

describe('Phase B: Read-Only /public Socket.IO Namespace & Mutation Sync Suite', () => {
  const organizerAId = new mongoose.Types.ObjectId('660000000000000000001101');
  const organizerBId = new mongoose.Types.ObjectId('660000000000000000001102');
  const tournamentAId = new mongoose.Types.ObjectId('660000000000000000001201');
  const tournamentBId = new mongoose.Types.ObjectId('660000000000000000001202');
  const disabledTournamentId = new mongoose.Types.ObjectId('660000000000000000001203');
  const teamA1Id = new mongoose.Types.ObjectId('660000000000000000001301');
  const teamA2Id = new mongoose.Types.ObjectId('660000000000000000001302');
  const playerApprovedId = new mongoose.Types.ObjectId('660000000000000000001401');
  const playerSoldId = new mongoose.Types.ObjectId('660000000000000000001402');
  const playerPendingId = new mongoose.Types.ObjectId('660000000000000000001403');
  const orgSessionId = new mongoose.Types.ObjectId('660000000000000000001501');
  const teamSessionId = new mongoose.Types.ObjectId('660000000000000000001502');

  let mockState;
  let originals;
  let server;
  let io;
  let baseUrl;
  let organizerAToken;
  let teamOwnerToken;
  const openClients = [];

  const trackClient = (c) => {
    openClients.push(c);
    return c;
  };

  const resetMockData = () => {
    mockState = {
      organizerPlan: 'Free',
      tournaments: [
        {
          _id: tournamentAId,
          name: 'Free Plan Live League',
          logoUrl: 'https://cdn.example/logo-a.png',
          tournamentPoster: 'https://cdn.example/poster-a.png',
          venue: 'Jaipur',
          teamBudget: 100000,
          minPlayersPerTeam: 3,
          organizer: organizerAId,
          isPublicLiveEnabled: true,
          upiId: 'secret@upi',
          paymentMessage: 'Secret Fee',
          liveScreenConfig: {
            displayMode: 'night',
            layout: 'spotlight',
            photoSize: 'medium',
            screenView: 'live',
            breakView: 'teams-dashboard',
            selectedSquadTeam: '',
            version: 2,
            updatedAtMs: 1700000000000
          }
        },
        {
          _id: tournamentBId,
          name: 'Tournament B',
          venue: 'Delhi',
          teamBudget: 100000,
          minPlayersPerTeam: 3,
          organizer: organizerBId,
          isPublicLiveEnabled: true,
          liveScreenConfig: { displayMode: 'day', layout: 'classic', photoSize: 'small', screenView: 'live', breakView: 'teams-dashboard', selectedSquadTeam: '', version: 1, updatedAtMs: 1 }
        },
        {
          _id: disabledTournamentId,
          name: 'Private Draft League',
          venue: 'Pune',
          teamBudget: 100000,
          minPlayersPerTeam: 3,
          organizer: organizerBId,
          isPublicLiveEnabled: false,
          liveScreenConfig: { displayMode: 'night', layout: 'classic', photoSize: 'medium', screenView: 'live', breakView: 'teams-dashboard', selectedSquadTeam: '', version: 1, updatedAtMs: 1 }
        }
      ],
      teams: [
        {
          _id: teamA1Id,
          teamName: 'Alpha Lions',
          shortName: 'AL',
          ownerName: 'Secret Team Owner',
          mobile: '9888888888',
          tournament: tournamentAId,
          organizer: organizerAId,
          logoUrl: 'https://cdn.example/al.png',
          totalPurse: 100000,
          remainingPurse: 85000,
          remoteAccessEnabled: true,
          remoteUsername: 'al_secret_user',
          remotePasswordHash: '$2b$10$secret_hash_al'
        },
        {
          _id: teamA2Id,
          teamName: 'Beta Tigers',
          shortName: 'BT',
          ownerName: 'Second Secret Owner',
          mobile: '9777777777',
          tournament: tournamentAId,
          organizer: organizerAId,
          logoUrl: 'https://cdn.example/bt.png',
          totalPurse: 100000,
          remainingPurse: 100000,
          remoteAccessEnabled: false,
          remoteUsername: 'bt_secret_user',
          remotePasswordHash: '$2b$10$secret_hash_bt'
        }
      ],
      players: [
        {
          _id: playerApprovedId,
          name: 'Rohan Striker',
          fatherName: 'Hidden Father',
          age: 25,
          mobile: '9999900000',
          city: 'Jaipur',
          role: 'Batsman',
          category: 'A',
          basePrice: 2000,
          photoUrl: 'https://cdn.example/rohan.png',
          organizer: organizerAId,
          tournament: tournamentAId,
          approvalStatus: 'Approved',
          source: 'PublicRegistration',
          isIcon: false,
          soldTo: null,
          soldPrice: 0,
          auctionStatus: 'ReadyForAuction',
          customData: { UTR: 'UTR-PRIVATE-123', Docs: 'aadhaar.jpg' }
        },
        {
          _id: playerSoldId,
          name: 'Suresh Allrounder',
          fatherName: 'Hidden Father 2',
          age: 28,
          mobile: '9999900001',
          city: 'Kota',
          role: 'All-Rounder',
          category: 'Marquee',
          basePrice: 5000,
          photoUrl: 'https://cdn.example/suresh.png',
          organizer: organizerAId,
          tournament: tournamentAId,
          approvalStatus: 'Approved',
          source: 'Organizer',
          isIcon: false,
          soldTo: teamA1Id,
          soldPrice: 15000,
          auctionStatus: 'Sold',
          customData: {}
        },
        {
          _id: playerPendingId,
          name: 'Unapproved Pending Player',
          fatherName: 'Hidden Father 3',
          age: 20,
          mobile: '9999900002',
          city: 'Ajmer',
          role: 'Bowler',
          category: 'C',
          basePrice: 1000,
          organizer: organizerAId,
          tournament: tournamentAId,
          approvalStatus: 'Pending',
          source: 'PublicRegistration',
          isIcon: false,
          soldTo: null,
          soldPrice: 0,
          auctionStatus: 'Pending',
          customData: { UTR: 'UTR-PENDING' }
        }
      ],
      auctionState: {
        _id: new mongoose.Types.ObjectId('660000000000000000001601'),
        tournament: tournamentAId,
        organizer: organizerAId,
        activePlayer: playerApprovedId,
        currentBid: 4000,
        highestBidder: teamA1Id,
        isAwaitingTeam: false,
        status: 'bidding',
        version: 4
      }
    };
  };

  const matchesFilter = (doc, filter) => {
    if (!filter || typeof filter !== 'object') return true;
    if (Array.isArray(filter.$and)) return filter.$and.every((sub) => matchesFilter(doc, sub));
    if (Array.isArray(filter.$or)) return filter.$or.some((sub) => matchesFilter(doc, sub));
    for (const [k, v] of Object.entries(filter)) {
      if (v && typeof v === 'object' && '$exists' in v) {
        if (v.$exists === false && doc[k] !== undefined) return false;
        continue;
      }
      if (v === null) {
        if (doc[k] !== null && doc[k] !== undefined) return false;
        continue;
      }
      if (String(doc[k]) !== String(v)) return false;
    }
    return true;
  };

  before(async () => {
    originals = {
      TournamentFindById: Tournament.findById,
      TournamentFindOne: Tournament.findOne,
      TournamentFind: Tournament.find,
      TournamentFindOneAndUpdate: Tournament.findOneAndUpdate,
      TournamentCountDocuments: Tournament.countDocuments,
      TeamFindById: Team.findById,
      TeamFindOne: Team.findOne,
      TeamFind: Team.find,
      TeamCountDocuments: Team.countDocuments,
      TeamSave: Team.prototype.save,
      TeamDeleteOne: Team.deleteOne,
      PlayerFind: Player.find,
      PlayerAggregate: Player.aggregate,
      AuctionStateFindOne: AuctionState.findOne,
      UserFindById: User.findById,
      UserSessionFindOne: UserSession.findOne,
      placeBid: auctionService.placeBid,
      sellPlayer: playerAuctionService.sellPlayer
    };

    resetMockData();

    Tournament.findById = (id) => {
      const found = mockState.tournaments.find((t) => String(t._id) === String(id)) || null;
      return mockQuery(found ? { ...found } : null);
    };
    Tournament.findOne = (filter) => {
      const found = mockState.tournaments.find((t) => {
        if (filter?._id && String(t._id) !== String(filter._id)) return false;
        if (filter?.organizer && String(t.organizer) !== String(filter.organizer)) return false;
        return true;
      }) || null;
      return mockQuery(found ? { ...found } : null);
    };
    Tournament.find = (filter) => {
      const rows = mockState.tournaments.filter((t) => matchesFilter(t, filter));
      return mockQuery(rows.map((r) => ({ ...r })));
    };
    Tournament.findOneAndUpdate = (filter, update) => {
      const idx = mockState.tournaments.findIndex((t) => {
        if (filter?._id && String(t._id) !== String(filter._id)) return false;
        if (filter?.organizer && String(t.organizer) !== String(filter.organizer)) return false;
        return true;
      });
      if (idx === -1) return Promise.resolve(null);
      const setData = update?.$set || update || {};
      mockState.tournaments[idx] = { ...mockState.tournaments[idx], ...setData };
      return Promise.resolve({ ...mockState.tournaments[idx] });
    };
    Tournament.countDocuments = async (filter) =>
      mockState.tournaments.filter((t) => matchesFilter(t, filter)).length;

    Team.findById = (id) => {
      const found = mockState.teams.find((t) => String(t._id) === String(id)) || null;
      return mockQuery(found ? { ...found } : null);
    };
    Team.findOne = (filter) => {
      const found = mockState.teams.find((t) => matchesFilter(t, filter)) || null;
      return mockQuery(found ? { ...found } : null);
    };
    Team.find = (filter) => {
      const rows = mockState.teams.filter((t) => matchesFilter(t, filter));
      return mockQuery(rows.map((r) => ({ ...r })));
    };
    Team.countDocuments = async (filter) =>
      mockState.teams.filter((t) => matchesFilter(t, filter)).length;
    Team.prototype.save = async function saveMock() {
      const doc = this.toObject ? this.toObject() : { ...this };
      mockState.teams.push(doc);
      return doc;
    };

    Player.find = (filter) => {
      const rows = mockState.players.filter((p) => matchesFilter(p, filter));
      return mockQuery(rows.map((r) => ({ ...r })));
    };
    Player.aggregate = () => ({
      session: async () => {
        const counts = new Map();
        for (const p of mockState.players) {
          if (['Sold', 'Icon'].includes(p.auctionStatus) && p.soldTo) {
            const k = String(p.soldTo);
            counts.set(k, (counts.get(k) || 0) + 1);
          }
        }
        return Array.from(counts.entries()).map(([k, count]) => ({ _id: k, count }));
      }
    });

    AuctionState.findOne = (filter) => {
      if (mockState.extraAuctionStates && filter?.tournament) {
        const extra = mockState.extraAuctionStates.get(String(filter.tournament));
        if (extra) return mockQuery({ ...extra });
      }
      if (filter?.tournament && String(filter.tournament) !== String(tournamentAId)) {
        return mockQuery(null);
      }
      return mockQuery(mockState.auctionState ? { ...mockState.auctionState } : null);
    };

    User.findById = (id) => mockQuery({ _id: id, plan: mockState.organizerPlan || 'Free', role: 'Organizer' });
    UserSession.findOne = (query) => {
      if (String(query?._id) === String(orgSessionId) && String(query?.user) === String(organizerAId)) {
        return mockQuery({ _id: orgSessionId, user: organizerAId, expiresAt: new Date(Date.now() + 3600000), revokedAt: null });
      }
      if (String(query?._id) === String(teamSessionId) && String(query?.team) === String(teamA1Id)) {
        return mockQuery({ _id: teamSessionId, team: teamA1Id, sessionRole: 'TeamOwner', expiresAt: new Date(Date.now() + 3600000), revokedAt: null });
      }
      if (mockState.extraTeamSessions) {
        const hit = mockState.extraTeamSessions.find((s) => String(s._id) === String(query?._id) && String(s.team) === String(query?.team));
        if (hit) return mockQuery({ ...hit });
      }
      return mockQuery(null);
    };

    auctionService.placeBid = async ({ teamId, playerId }) => {
      const team = mockState.teams.find((t) => String(t._id) === String(teamId));
      const player = mockState.players.find((p) => String(p._id) === String(playerId));
      mockState.auctionState = {
        ...mockState.auctionState,
        currentBid: mockState.auctionState.currentBid + 1000,
        highestBidder: team._id,
        version: mockState.auctionState.version + 1
      };
      return { state: mockState.auctionState, team, player };
    };

    playerAuctionService.sellPlayer = async ({ playerId, teamId, soldPrice }) => {
      const player = mockState.players.find((p) => String(p._id) === String(playerId));
      const team = mockState.teams.find((t) => String(t._id) === String(teamId));
      player.auctionStatus = 'Sold';
      player.soldTo = team._id;
      player.soldPrice = soldPrice;
      team.remainingPurse -= soldPrice;
      mockState.auctionState = {
        ...mockState.auctionState,
        status: 'sold',
        currentBid: soldPrice,
        highestBidder: team._id,
        version: mockState.auctionState.version + 1
      };
      return { message: 'Sold', player, team, state: mockState.auctionState };
    };

    const app = express();
    app.use(express.json());
    server = http.createServer(app);
    io = new Server(server, { cors: { origin: '*' } });
    app.set('io', io);
    initAuctionSockets(io);

    app.use('/api/tournament', require('../routes/tournament'));
    app.use('/api/auction', require('../routes/auction'));
    app.use('/api/players', require('../routes/player'));
    app.use('/api/teams', require('../routes/team'));
    app.use('/api/public/tournaments', require('../routes/publicTournament'));

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;

    organizerAToken = jwt.sign(
      { id: String(organizerAId), role: 'Organizer', sid: String(orgSessionId) },
      getJwtSecret(),
      { expiresIn: '1h' }
    );
    teamOwnerToken = jwt.sign(
      { role: 'TeamOwner', teamId: String(teamA1Id), organizerId: String(organizerAId), tournamentId: String(tournamentAId), sid: String(teamSessionId) },
      getJwtSecret(),
      { expiresIn: '1h' }
    );
  });

  after(async () => {
    for (const c of openClients) {
      try { c.disconnect(); } catch {}
    }
    clearPublicBroadcastTimers();
    clearAllPublicTournamentCaches();
    clearBiddingState();
    if (io) io.close();
    if (server) await new Promise((resolve) => server.close(resolve));

    Tournament.findById = originals.TournamentFindById;
    Tournament.findOne = originals.TournamentFindOne;
    Tournament.find = originals.TournamentFind;
    Tournament.findOneAndUpdate = originals.TournamentFindOneAndUpdate;
    Tournament.countDocuments = originals.TournamentCountDocuments;
    Team.findById = originals.TeamFindById;
    Team.findOne = originals.TeamFindOne;
    Team.find = originals.TeamFind;
    Team.countDocuments = originals.TeamCountDocuments;
    Team.prototype.save = originals.TeamSave;
    Player.find = originals.PlayerFind;
    Player.aggregate = originals.PlayerAggregate;
    AuctionState.findOne = originals.AuctionStateFindOne;
    User.findById = originals.UserFindById;
    UserSession.findOne = originals.UserSessionFindOne;
    auctionService.placeBid = originals.placeBid;
    playerAuctionService.sellPlayer = originals.sellPlayer;
  });

  beforeEach(() => {
    resetMockData();
    clearPublicBroadcastTimers();
    clearAllPublicTournamentCaches();
    clearBiddingState();
  });

  test('1. /public connects without JWT (even for Free plan), joins only public:tournament:id, and hydrates DB state with no Control Panel open', async () => {
    const client = trackClient(ioClient(`${baseUrl}/public`, {
      auth: { tournamentId: String(tournamentAId) },
      transports: ['websocket'],
      reconnection: false
    }));

    const configPromise = waitForEvent(client, 'liveScreenConfigSync');
    const auctionPromise = waitForEvent(client, 'publicAuctionSync');
    const breakPromise = waitForEvent(client, 'breakDataSnapshotSync');

    await waitForConnect(client);
    const [configSync, auctionSync, breakSync] = await Promise.all([configPromise, auctionPromise, breakPromise]);

    assert.equal(configSync.layout, 'spotlight');
    assert.equal(auctionSync.status, 'bidding');
    assert.equal(auctionSync.activePlayer.name, 'Rohan Striker');
    assert.equal(auctionSync.activePlayer.age, 25);
    assert.equal(auctionSync.highestBidder.teamName, 'Alpha Lions');
    assert.equal(breakSync.soldPlayers.length, 1);
    assert.equal(breakSync.summary.totalTeams, 2);

    // Server room isolation check
    const serverSocket = Array.from(io.of('/public').sockets.values()).find((s) => s.tournamentId === String(tournamentAId));
    assert.ok(serverSocket);
    assert.equal(serverSocket.rooms.has(`public:tournament:${tournamentAId}`), true);
    assert.equal(serverSocket.rooms.has(`tournament:${tournamentAId}`), false);
    assert.equal(serverSocket.rooms.has(`organizer:${organizerAId}`), false);

    assertNoForbiddenKeys({ configSync, auctionSync, breakSync }, 'initialSync');
    client.disconnect();
  });

  test('2. /public rejects invalid ID, missing tournament, and disabled tournament; / still rejects empty/invalid JWT', async () => {
    const invalidClient = trackClient(ioClient(`${baseUrl}/public`, {
      auth: { tournamentId: 'bad-id' },
      transports: ['websocket'],
      reconnection: false
    }));
    const invalidErr = await new Promise((resolve) => invalidClient.once('connect_error', resolve));
    assert.equal(invalidErr.message, 'INVALID_TOURNAMENT_ID');
    invalidClient.disconnect();

    const missingClient = trackClient(ioClient(`${baseUrl}/public`, {
      auth: { tournamentId: '660000000000000000009999' },
      transports: ['websocket'],
      reconnection: false
    }));
    const missingErr = await new Promise((resolve) => missingClient.once('connect_error', resolve));
    assert.equal(missingErr.message, 'TOURNAMENT_NOT_FOUND');
    missingClient.disconnect();

    const disabledClient = trackClient(ioClient(`${baseUrl}/public`, {
      auth: { tournamentId: String(disabledTournamentId) },
      transports: ['websocket'],
      reconnection: false
    }));
    const disabledErr = await new Promise((resolve) => disabledClient.once('connect_error', resolve));
    assert.equal(disabledErr.message, 'PUBLIC_LIVE_DISABLED');
    disabledClient.disconnect();

    // Existing / namespace security invariant intact
    const unauthRoot = trackClient(ioClient(baseUrl, {
      auth: {},
      transports: ['websocket'],
      reconnection: false
    }));
    const rootErr = await new Promise((resolve) => unauthRoot.once('connect_error', resolve));
    assert.equal(rootErr.message, 'Unauthorized');
    unauthRoot.disconnect();
  });

  test('3. Strict Read-Only Guard blocks all write events emitted on /public without mutation or broadcast', async () => {
    const spectator = trackClient(ioClient(`${baseUrl}/public`, {
      auth: { tournamentId: String(tournamentAId) },
      transports: ['websocket'],
      reconnection: false
    }));
    const watcher = trackClient(ioClient(`${baseUrl}/public`, {
      auth: { tournamentId: String(tournamentAId) },
      transports: ['websocket'],
      reconnection: false
    }));

    await Promise.all([waitForConnect(spectator), waitForConnect(watcher)]);
    await waitMs(80);

    let leakedBroadcast = false;
    watcher.on('updateAudienceScreen', () => { leakedBroadcast = true; });
    watcher.on('liveScreenConfigUpdate', () => { leakedBroadcast = true; });
    watcher.on('breakDataSnapshotUpdate', () => { leakedBroadcast = true; });
    watcher.on('biddingStateUpdate', () => { leakedBroadcast = true; });

    for (const evt of ['requestRemoteBid', 'newLiveBid', 'liveScreenConfigUpdate', 'breakDataSnapshotUpdate', 'setBiddingActive']) {
      const ack = await new Promise((resolve) => {
        spectator.emit(evt, { playerId: String(playerApprovedId), amount: 999999, layout: 'hacked', active: true }, resolve);
      });
      assert.equal(ack.success, false, `Event ${evt} must be rejected`);
      assert.equal(ack.code, 'READ_ONLY_PUBLIC_SOCKET');
    }

    await waitMs(80);
    assert.equal(leakedBroadcast, false, 'Blocked spectator events must never broadcast to peers');

    spectator.disconnect();
    watcher.disconnect();
  });

  test('4. Live updates to /public strip all secrets, keep player.age, block Pending players, and isolate tournaments', async () => {
    const spectatorA = trackClient(ioClient(`${baseUrl}/public`, {
      auth: { tournamentId: String(tournamentAId) },
      transports: ['websocket'],
      reconnection: false
    }));
    const spectatorB = trackClient(ioClient(`${baseUrl}/public`, {
      auth: { tournamentId: String(tournamentBId) },
      transports: ['websocket'],
      reconnection: false
    }));
    const orgSocket = trackClient(ioClient(baseUrl, {
      auth: { token: organizerAToken, clientType: 'operator', tournamentId: String(tournamentAId) },
      transports: ['websocket'],
      reconnection: false
    }));

    await Promise.all([waitForConnect(spectatorA), waitForConnect(spectatorB), waitForConnect(orgSocket)]);
    await waitMs(80);

    let tournamentBLeaked = false;
    spectatorB.on('updateAudienceScreen', () => { tournamentBLeaked = true; });

    const audPromise = waitForEvent(spectatorA, 'updateAudienceScreen');
    orgSocket.emit('newLiveBid', {
      bidAmount: 7500,
      teamId: String(teamA1Id),
      teamName: 'Alpha Lions',
      teamData: mockState.teams[0],
      player: mockState.players[0],
      status: 'bidding',
      version: 5
    });

    const sanitizedPayload = await audPromise;
    assert.equal(sanitizedPayload.bidAmount, 7500);
    assert.equal(sanitizedPayload.player.name, 'Rohan Striker');
    assert.equal(sanitizedPayload.player.age, 25);
    assertNoForbiddenKeys(sanitizedPayload, 'livePublicBid');

    // Attempt emitting Pending player directly via helper -> must suppress to idle!
    const suppressedPromise = waitForEvent(spectatorA, 'updateAudienceScreen');
    emitPublicAudienceUpdate(io, tournamentAId, {
      bidAmount: 9000,
      teamId: String(teamA1Id),
      player: mockState.players[2], // Pending
      status: 'bidding',
      version: 6
    });
    const suppressed = await suppressedPromise;
    assert.equal(suppressed.status, 'idle');
    assert.equal(suppressed.player, null);
    assert.equal(suppressed.bidAmount, 0);

    await waitMs(80);
    assert.equal(tournamentBLeaked, false, 'Tournament A events must never cross to Tournament B spectators');

    spectatorA.disconnect();
    spectatorB.disconnect();
    orgSocket.disconnect();
  });

  test('5. Organizer liveScreenConfigUpdate, setBiddingActive, and remote bid sync cleanly to /public', async () => {
    mockState.organizerPlan = 'Pro';
    const spectator = trackClient(ioClient(`${baseUrl}/public`, {
      auth: { tournamentId: String(tournamentAId) },
      transports: ['websocket'],
      reconnection: false
    }));
    const orgSocket = trackClient(ioClient(baseUrl, {
      auth: { token: organizerAToken, clientType: 'operator', tournamentId: String(tournamentAId) },
      transports: ['websocket'],
      reconnection: false
    }));
    const teamSocket = trackClient(ioClient(baseUrl, {
      auth: { token: teamOwnerToken },
      transports: ['websocket'],
      reconnection: false
    }));

    await Promise.all([waitForConnect(spectator), waitForConnect(orgSocket), waitForConnect(teamSocket)]);
    await waitMs(80);

    // Enable bidding and verify /public receives biddingStateUpdate
    const bidStatePromise = waitForEvent(spectator, 'biddingStateUpdate');
    await new Promise((resolve) => orgSocket.emit('setBiddingActive', { active: true }, resolve));
    const bidState = await bidStatePromise;
    assert.equal(bidState.biddingActive, true);

    // Team Owner places remote bid -> /public receives sanitized updateAudienceScreen
    const remoteAudPromise = waitForEvent(spectator, 'updateAudienceScreen');
    const remoteAck = await new Promise((resolve) => {
      teamSocket.emit('requestRemoteBid', { playerId: String(playerApprovedId), amount: 1000, bidType: 'auto' }, resolve);
    });
    assert.equal(remoteAck.success, true);
    const remotePublic = await remoteAudPromise;
    assert.equal(remotePublic.teamName, 'Alpha Lions');
    assert.equal(remotePublic.player.age, 25);
    assertNoForbiddenKeys(remotePublic, 'remoteBidPublic');

    // Organizer switches to Break Mode -> /public receives liveScreenConfigUpdate + breakDataSnapshotUpdate
    const cfgPromise = waitForEvent(spectator, 'liveScreenConfigUpdate');
    const breakUpdatePromise = waitForEvent(spectator, 'breakDataSnapshotUpdate');
    orgSocket.emit('liveScreenConfigUpdate', {
      displayMode: 'projector',
      layout: 'broadcast',
      photoSize: 'large',
      screenView: 'break',
      breakView: 'top-biddings',
      selectedSquadTeam: String(teamA1Id),
      version: 9,
      updatedAtMs: Date.now()
    });
    const [cfg, brk] = await Promise.all([cfgPromise, breakUpdatePromise]);
    assert.equal(cfg.screenView, 'break');
    assert.equal(cfg.displayMode, 'projector');
    assert.equal(brk.summary.soldPlayers, 1);
    assertNoForbiddenKeys(brk, 'liveBreakUpdate');

    spectator.disconnect();
    orgSocket.disconnect();
    teamSocket.disconnect();
  });

  test('6. Route mutations (bid, sell, team create, public-live-status toggle) sync /public and handle disconnect on disable', async () => {
    const spectator = trackClient(ioClient(`${baseUrl}/public`, {
      auth: { tournamentId: String(tournamentAId) },
      transports: ['websocket'],
      reconnection: false
    }));
    await waitForConnect(spectator);
    await waitMs(80);

    // 1. HTTP Bid route
    setBiddingActive(organizerAId, true);
    const bidEvtPromise = waitForEvent(spectator, 'updateAudienceScreen');
    const bidRes = await fetch(`${baseUrl}/api/auction/bid?tournamentId=${tournamentAId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${organizerAToken}` },
      body: JSON.stringify({ teamId: String(teamA2Id), playerId: String(playerApprovedId), bidType: 'auto' })
    });
    assert.equal(bidRes.status, 200);
    const bidEvt = await bidEvtPromise;
    assert.equal(bidEvt.teamName, 'Beta Tigers');
    assertNoForbiddenKeys(bidEvt, 'httpBidEvt');

    // 2. HTTP Sell route -> emits updateAudienceScreen, breakDataSnapshotUpdate, publicCatalogRefresh
    const soldEvtPromise = waitForEvent(spectator, 'updateAudienceScreen');
    const soldBreakPromise = waitForEvent(spectator, 'breakDataSnapshotUpdate');
    const soldRefreshPromise = waitForEvent(spectator, 'publicCatalogRefresh');
    const sellRes = await fetch(`${baseUrl}/api/players/sell/${playerApprovedId}?tournamentId=${tournamentAId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${organizerAToken}` },
      body: JSON.stringify({ teamId: String(teamA2Id), soldPrice: 5000 })
    });
    assert.equal(sellRes.status, 200);
    const [soldEvt, soldBreak, soldRefresh] = await Promise.all([soldEvtPromise, soldBreakPromise, soldRefreshPromise]);
    assert.equal(soldEvt.status, 'sold');
    assert.equal(soldEvt.player.soldTo.teamName, 'Beta Tigers');
    assert.equal(soldBreak.summary.soldPlayers, 2);
    assert.equal(soldRefresh.reason, 'player-sold');
    assertNoForbiddenKeys({ soldEvt, soldBreak }, 'httpSell');

    // 3. Toggle public access OFF -> notifies and disconnects spectator
    const accessPromise = waitForEvent(spectator, 'publicAccessUpdated');
    const disconnectPromise = new Promise((resolve) => spectator.once('disconnect', resolve));
    const toggleRes = await fetch(`${baseUrl}/api/tournament/public-live-status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${organizerAToken}` },
      body: JSON.stringify({ tournamentId: String(tournamentAId), isPublicLiveEnabled: false })
    });
    assert.equal(toggleRes.status, 200);
    const [accessPayload] = await Promise.all([accessPromise, disconnectPromise]);
    assert.equal(accessPayload.isPublicLiveEnabled, false);
    assert.equal(spectator.connected, false);

    // Direct helper check on re-enabling
    await emitPublicAccessUpdated(io, tournamentAId, true);
  });

  test('7. POST /api/teams triggers /public break snapshot update and coalesced publicCatalogRefresh', async () => {
    const spectator = trackClient(ioClient(`${baseUrl}/public`, {
      auth: { tournamentId: String(tournamentAId) },
      transports: ['websocket'],
      reconnection: false
    }));
    await waitForConnect(spectator);
    await waitMs(80);

    const breakPromise = waitForEvent(spectator, 'breakDataSnapshotUpdate');
    const refreshPromise = waitForEvent(spectator, 'publicCatalogRefresh');

    const res = await fetch(`${baseUrl}/api/teams?tournamentId=${tournamentAId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${organizerAToken}` },
      body: JSON.stringify({
        teamName: 'Gamma Hawks',
        shortName: 'GH',
        totalPurse: 100000,
        ownerName: 'Private Team Owner',
        mobile: '9666666666',
        logoUrl: 'https://cdn.example/gh.png'
      })
    });
    assert.equal(res.status, 200);

    const [brk, refresh] = await Promise.all([breakPromise, refreshPromise]);
    assert.equal(brk.summary.totalTeams, 3);
    assert.equal(refresh.reason, 'team-created');
    assertNoForbiddenKeys(brk, 'teamCreateBreak');

    spectator.disconnect();
  });

  test('8. Operator Control Panel connect and disconnect emit biddingStateUpdate with isOperatorOnline cleanly to /public', async () => {
    const spectator = trackClient(ioClient(`${baseUrl}/public`, {
      auth: { tournamentId: String(tournamentAId) },
      transports: ['websocket'],
      reconnection: false
    }));

    const initialAuctionPromise = waitForEvent(spectator, 'publicAuctionSync');
    await waitForConnect(spectator);
    const initialAuction = await initialAuctionPromise;
    assert.equal(initialAuction.isOperatorOnline, false);
    await waitMs(80);

    const onlinePromise = waitForEvent(spectator, 'biddingStateUpdate');
    const orgSocket = trackClient(ioClient(baseUrl, {
      auth: { token: organizerAToken, clientType: 'operator', tournamentId: String(tournamentAId) },
      transports: ['websocket'],
      reconnection: false
    }));
    await waitForConnect(orgSocket);
    const onlineState = await onlinePromise;
    assert.equal(onlineState.isOperatorOnline, true);

    const offlinePromise = waitForEvent(spectator, 'biddingStateUpdate');
    orgSocket.disconnect();
    const offlineState = await offlinePromise;
    assert.equal(offlineState.isOperatorOnline, false);
    assert.equal(offlineState.biddingActive, false);
    assert.equal(offlineState.biddingPaused, false);

    spectator.disconnect();
  });

  test('9. Explicit Organizer Pause vs pre-start Intro and Operator Offline sync cleanly to /public listeners and late-join publicAuctionSync', async () => {
    const spectator = trackClient(ioClient(`${baseUrl}/public`, {
      auth: { tournamentId: String(tournamentAId) },
      transports: ['websocket'],
      reconnection: false
    }));

    const initialSyncPromise = waitForEvent(spectator, 'publicAuctionSync');
    await waitForConnect(spectator);
    const initialSync = await initialSyncPromise;
    assert.equal(initialSync.biddingActive, false);
    assert.equal(initialSync.biddingPaused, false);
    assert.equal(initialSync.isOperatorOnline, false);
    await waitMs(80);

    // Operator comes online before Start Bidding
    const onlinePromise = waitForEvent(spectator, 'biddingStateUpdate');
    const orgSocket = trackClient(ioClient(baseUrl, {
      auth: { token: organizerAToken, clientType: 'operator', tournamentId: String(tournamentAId) },
      transports: ['websocket'],
      reconnection: false
    }));
    await waitForConnect(orgSocket);
    const onlineEvt = await onlinePromise;
    assert.equal(onlineEvt.isOperatorOnline, true);
    assert.equal(onlineEvt.biddingActive, false);
    assert.equal(onlineEvt.biddingPaused, false);

    // Defensive check: socket setBiddingActive(false) when never started keeps biddingPaused: false (Player Intro intact)
    const noopStopEvtPromise = waitForEvent(spectator, 'biddingStateUpdate');
    const noopAck = await new Promise((resolve) => {
      orgSocket.emit('setBiddingActive', { active: false }, resolve);
    });
    const noopEvt = await noopStopEvtPromise;
    assert.equal(noopAck.biddingPaused, false);
    assert.equal(noopEvt.biddingPaused, false);
    assert.equal(isBiddingPaused(organizerAId), false);

    // 1. Organizer clicks Start Bidding -> biddingActive: true, biddingPaused: false
    const startEvtPromise = waitForEvent(spectator, 'biddingStateUpdate');
    const startRes = await fetch(`${baseUrl}/api/auction/toggle-bidding?tournamentId=${tournamentAId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${organizerAToken}` },
      body: JSON.stringify({ active: true })
    });
    assert.equal(startRes.status, 200);
    const startBody = await startRes.json();
    assert.equal(startBody.biddingActive, true);
    assert.equal(startBody.biddingPaused, false);
    const startEvt = await startEvtPromise;
    assert.equal(startEvt.biddingActive, true);
    assert.equal(startEvt.biddingPaused, false);

    const startMirrorEvtPromise = waitForEvent(spectator, 'biddingStateUpdate');
    const startAck = await new Promise((resolve) => {
      orgSocket.emit('setBiddingActive', { active: true }, resolve);
    });
    const startMirrorEvt = await startMirrorEvtPromise;
    assert.equal(startAck.biddingActive, true);
    assert.equal(startAck.biddingPaused, false);
    assert.equal(startMirrorEvt.biddingPaused, false);

    // 2. Organizer explicitly clicks Pause -> biddingActive: false, biddingPaused: true
    const pauseEvtPromise = waitForEvent(spectator, 'biddingStateUpdate');
    const pauseRes = await fetch(`${baseUrl}/api/auction/toggle-bidding?tournamentId=${tournamentAId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${organizerAToken}` },
      body: JSON.stringify({ active: false })
    });
    assert.equal(pauseRes.status, 200);
    const pauseBody = await pauseRes.json();
    assert.equal(pauseBody.biddingActive, false);
    assert.equal(pauseBody.biddingPaused, true);
    const pauseEvt = await pauseEvtPromise;
    assert.equal(pauseEvt.biddingActive, false);
    assert.equal(pauseEvt.biddingPaused, true);
    assert.equal(pauseEvt.isOperatorOnline, true);
    assert.equal(isBiddingPaused(organizerAId), true);

    // ControlPanel socket mirror of pause keeps biddingPaused: true
    const pauseMirrorEvtPromise = waitForEvent(spectator, 'biddingStateUpdate');
    const pauseAck = await new Promise((resolve) => {
      orgSocket.emit('setBiddingActive', { active: false }, resolve);
    });
    const pauseMirrorEvt = await pauseMirrorEvtPromise;
    assert.equal(pauseAck.biddingPaused, true);
    assert.equal(pauseMirrorEvt.biddingPaused, true);

    // Late-joining projector receives biddingPaused: true in initial publicAuctionSync
    const lateSpectator = trackClient(ioClient(`${baseUrl}/public`, {
      auth: { tournamentId: String(tournamentAId) },
      transports: ['websocket'],
      reconnection: false
    }));
    const lateSyncPromise = waitForEvent(lateSpectator, 'publicAuctionSync');
    await waitForConnect(lateSpectator);
    const lateSync = await lateSyncPromise;
    assert.equal(lateSync.biddingActive, false);
    assert.equal(lateSync.biddingPaused, true);
    assert.equal(lateSync.isOperatorOnline, true);

    // 3. Organizer resumes -> biddingActive: true, biddingPaused: false
    const resumeEvtPromise = waitForEvent(spectator, 'biddingStateUpdate');
    const resumeRes = await fetch(`${baseUrl}/api/auction/toggle-bidding?tournamentId=${tournamentAId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${organizerAToken}` },
      body: JSON.stringify({ active: true })
    });
    assert.equal(resumeRes.status, 200);
    const resumeBody = await resumeRes.json();
    assert.equal(resumeBody.biddingActive, true);
    assert.equal(resumeBody.biddingPaused, false);
    const resumeEvt = await resumeEvtPromise;
    assert.equal(resumeEvt.biddingActive, true);
    assert.equal(resumeEvt.biddingPaused, false);
    assert.equal(isBiddingPaused(organizerAId), false);

    // 4. Operator disconnects -> clears biddingPaused and marks isOperatorOnline: false
    const offlineEvtPromise = waitForEvent(spectator, 'biddingStateUpdate');
    orgSocket.disconnect();
    const offlineEvt = await offlineEvtPromise;
    assert.equal(offlineEvt.isOperatorOnline, false);
    assert.equal(offlineEvt.biddingActive, false);
    assert.equal(offlineEvt.biddingPaused, false);
    assert.equal(isBiddingPaused(organizerAId), false);

    spectator.disconnect();
    lateSpectator.disconnect();
  });

  test('10. HTTP Public Hub returns biddingPaused cleanly after reload & socket setBiddingActive invalidates 3s cache', async () => {
    // Prime HTTP cache with initial active=false, paused=false state
    const primeRes = await fetch(`${baseUrl}/api/public/tournaments/${tournamentAId}/hub`);
    assert.equal(primeRes.status, 200);
    const primeBody = await primeRes.json();
    assert.equal(primeBody.data.auctionState.biddingPaused, false);

    const orgSocket = trackClient(ioClient(baseUrl, {
      auth: { token: organizerAToken, clientType: 'operator', tournamentId: String(tournamentAId) },
      transports: ['websocket'],
      reconnection: false
    }));
    await waitForConnect(orgSocket);

    // Start then Pause via socket events (simulating socket-driven state changes within 3s cache window)
    await new Promise((resolve) => orgSocket.emit('setBiddingActive', { active: true }, resolve));
    const hubActiveRes = await fetch(`${baseUrl}/api/public/tournaments/${tournamentAId}/hub`);
    assert.equal(hubActiveRes.status, 200);
    const hubActiveBody = await hubActiveRes.json();
    assert.equal(hubActiveBody.data.auctionState.biddingActive, true);
    assert.equal(hubActiveBody.data.auctionState.biddingPaused, false);
    assert.equal(hubActiveBody.data.auctionState.isOperatorOnline, true);

    await new Promise((resolve) => orgSocket.emit('setBiddingActive', { active: false }, resolve));
    const hubPausedRes = await fetch(`${baseUrl}/api/public/tournaments/${tournamentAId}/hub`);
    assert.equal(hubPausedRes.status, 200);
    const hubPausedBody = await hubPausedRes.json();
    assert.equal(hubPausedBody.data.auctionState.biddingActive, false);
    assert.equal(hubPausedBody.data.auctionState.biddingPaused, true);
    assert.equal(hubPausedBody.data.auctionState.isOperatorOnline, true);

    orgSocket.disconnect();
  });

  test('11. Concurrent tournaments under same organizer isolate pause/operator/room state & recover offline/reconnect without leakage', async () => {
    const siblingTournamentId = new mongoose.Types.ObjectId('660000000000000000001299');
    const siblingTeamId = new mongoose.Types.ObjectId('660000000000000000001399');
    const siblingTeamSessionId = new mongoose.Types.ObjectId('660000000000000000001599');
    const siblingPlayerId = new mongoose.Types.ObjectId('660000000000000000001499');

    mockState.tournaments.push({
      _id: siblingTournamentId,
      name: 'Sibling Same-Org Cup',
      logoUrl: '',
      tournamentPoster: '',
      venue: 'Chennai',
      teamBudget: 100000,
      minPlayersPerTeam: 3,
      organizer: organizerAId,
      isPublicLiveEnabled: true,
      liveScreenConfig: { displayMode: 'night', layout: 'classic', photoSize: 'medium', screenView: 'live', breakView: 'teams-dashboard', selectedSquadTeam: '', version: 1, updatedAtMs: 1 }
    });
    mockState.teams.push({
      _id: siblingTeamId,
      teamName: 'Sibling Warriors',
      shortName: 'SW',
      tournament: siblingTournamentId,
      organizer: organizerAId,
      logoUrl: '',
      totalPurse: 100000,
      remainingPurse: 100000,
      remoteAccessEnabled: true
    });
    mockState.players.push({
      _id: siblingPlayerId,
      name: 'Sibling Star',
      age: 24,
      city: 'Pune',
      role: 'Batsman',
      category: 'A',
      basePrice: 3000,
      organizer: organizerAId,
      tournament: siblingTournamentId,
      approvalStatus: 'Approved',
      isIcon: false,
      soldTo: null,
      soldPrice: 0,
      auctionStatus: 'ReadyForAuction'
    });
    mockState.extraTeamSessions = [
      { _id: siblingTeamSessionId, team: siblingTeamId, sessionRole: 'TeamOwner', expiresAt: new Date(Date.now() + 3600000), revokedAt: null }
    ];
    mockState.extraAuctionStates = new Map([
      [String(siblingTournamentId), {
        _id: new mongoose.Types.ObjectId('660000000000000000001699'),
        tournament: siblingTournamentId,
        organizer: organizerAId,
        activePlayer: siblingPlayerId,
        currentBid: 3000,
        highestBidder: null,
        isAwaitingTeam: false,
        status: 'bidding',
        version: 1
      }]
    ]);

    const siblingTeamToken = jwt.sign(
      { role: 'TeamOwner', teamId: String(siblingTeamId), organizerId: String(organizerAId), tournamentId: String(siblingTournamentId), sid: String(siblingTeamSessionId) },
      getJwtSecret(),
      { expiresIn: '1h' }
    );

    const opPrimary = trackClient(ioClient(baseUrl, {
      auth: { token: organizerAToken, clientType: 'operator', tournamentId: String(tournamentAId) },
      transports: ['websocket'],
      reconnection: false
    }));
    const ownerPrimary = trackClient(ioClient(baseUrl, {
      auth: { token: teamOwnerToken },
      transports: ['websocket'],
      reconnection: false
    }));
    const ownerSibling = trackClient(ioClient(baseUrl, {
      auth: { token: siblingTeamToken },
      transports: ['websocket'],
      reconnection: false
    }));
    const pubPrimary = trackClient(ioClient(`${baseUrl}/public`, {
      auth: { tournamentId: String(tournamentAId) },
      transports: ['websocket'],
      reconnection: false
    }));
    const pubSibling = trackClient(ioClient(`${baseUrl}/public`, {
      auth: { tournamentId: String(siblingTournamentId) },
      transports: ['websocket'],
      reconnection: false
    }));

    const pubPrimarySyncPromise = waitForEvent(pubPrimary, 'publicAuctionSync');
    const pubSiblingSyncPromise = waitForEvent(pubSibling, 'publicAuctionSync');
    await Promise.all([
      waitForConnect(opPrimary),
      waitForConnect(ownerPrimary),
      waitForConnect(ownerSibling),
      pubPrimarySyncPromise,
      pubSiblingSyncPromise
    ]);
    await waitMs(80);

    // Track any unintended events leaked to sibling tournament clients
    const siblingLeakedBidding = [];
    const siblingLeakedAudience = [];
    const pubSiblingLeakedBidding = [];
    ownerSibling.on('biddingStateUpdate', (d) => siblingLeakedBidding.push(d));
    ownerSibling.on('updateAudienceScreen', (d) => siblingLeakedAudience.push(d));
    pubSibling.on('biddingStateUpdate', (d) => pubSiblingLeakedBidding.push(d));

    // 1. Start bidding ONLY on primary tournament (same organizer!)
    const startOwnerPromise = waitForEvent(ownerPrimary, 'biddingStateUpdate');
    const startPubPromise = waitForEvent(pubPrimary, 'biddingStateUpdate');
    const startAck = await new Promise((resolve) => opPrimary.emit('setBiddingActive', { active: true }, resolve));
    assert.equal(startAck.biddingActive, true);
    const [ownerStartEvt, pubStartEvt] = await Promise.all([startOwnerPromise, startPubPromise]);
    assert.equal(ownerStartEvt.biddingActive, true);
    assert.equal(pubStartEvt.biddingActive, true);

    assert.equal(isBiddingActive(organizerAId, tournamentAId), true);
    assert.equal(isBiddingActive(organizerAId, siblingTournamentId), false);
    assert.equal(hasActiveOperators(organizerAId, tournamentAId), true);
    assert.equal(hasActiveOperators(organizerAId, siblingTournamentId), false);

    // Sibling team owner MUST still be blocked from remote bidding even though primary is active
    const siblingBidAck = await new Promise((resolve) => {
      ownerSibling.emit('requestRemoteBid', { playerId: String(siblingPlayerId) }, resolve);
    });
    assert.equal(siblingBidAck.success, false);
    assert.match(siblingBidAck.message, /paused/i);

    // 2. Connect operator on sibling tournament, pause primary -> must NOT affect sibling
    const opSibling = trackClient(ioClient(baseUrl, {
      auth: { token: organizerAToken, clientType: 'operator', tournamentId: String(siblingTournamentId) },
      transports: ['websocket'],
      reconnection: false
    }));
    await waitForConnect(opSibling);
    // Clear events from opSibling's own connect
    await waitMs(60);
    siblingLeakedBidding.length = 0;
    pubSiblingLeakedBidding.length = 0;

    const pausePubPromise = waitForEvent(pubPrimary, 'biddingStateUpdate');
    await new Promise((resolve) => opPrimary.emit('setBiddingActive', { active: false }, resolve));
    const pausePubEvt = await pausePubPromise;
    assert.equal(pausePubEvt.biddingPaused, true);
    assert.equal(isBiddingPaused(organizerAId, tournamentAId), true);
    assert.equal(isBiddingPaused(organizerAId, siblingTournamentId), false);
    assert.equal(siblingLeakedBidding.length, 0);
    assert.equal(pubSiblingLeakedBidding.length, 0);

    // 3. Operator disconnect on primary goes offline ONLY on primary while sibling operator stays online!
    const offlinePubPromise = waitForEvent(pubPrimary, 'biddingStateUpdate');
    opPrimary.disconnect();
    const offlinePubEvt = await offlinePubPromise;
    assert.equal(offlinePubEvt.isOperatorOnline, false);
    assert.equal(hasActiveOperators(organizerAId, tournamentAId), false);
    assert.equal(hasActiveOperators(organizerAId, siblingTournamentId), true);
    assert.equal(pubSiblingLeakedBidding.length, 0);

    // 4. Operator reconnects WITHOUT reloading pubPrimary -> pubPrimary recovers isOperatorOnline: true
    const onlinePubPromise = waitForEvent(pubPrimary, 'biddingStateUpdate');
    const opPrimaryReconnected = trackClient(ioClient(baseUrl, {
      auth: { token: organizerAToken, clientType: 'operator', tournamentId: String(tournamentAId) },
      transports: ['websocket'],
      reconnection: false
    }));
    await waitForConnect(opPrimaryReconnected);
    const recoveredOnlineEvt = await onlinePubPromise;
    assert.equal(recoveredOnlineEvt.isOperatorOnline, true);
    assert.equal(recoveredOnlineEvt.biddingActive, false);

    // 5. Pause primary then disconnect/reconnect Public Projector -> recovers paused state cleanly via publicAuctionSync & /hub
    await fetch(`${baseUrl}/api/auction/toggle-bidding?tournamentId=${tournamentAId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${organizerAToken}` },
      body: JSON.stringify({ active: true })
    });
    const rePausePubPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Timed out waiting for paused biddingStateUpdate')), 2500);
      const onState = (d) => {
        if (d?.biddingPaused === true) {
          clearTimeout(timer);
          pubPrimary.off('biddingStateUpdate', onState);
          resolve(d);
        }
      };
      pubPrimary.on('biddingStateUpdate', onState);
    });
    await fetch(`${baseUrl}/api/auction/toggle-bidding?tournamentId=${tournamentAId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${organizerAToken}` },
      body: JSON.stringify({ active: false })
    });
    await rePausePubPromise;

    pubPrimary.disconnect();
    const reconnectedPub = trackClient(ioClient(`${baseUrl}/public`, {
      auth: { tournamentId: String(tournamentAId) },
      transports: ['websocket'],
      reconnection: false
    }));
    const reconnectedSyncPromise = waitForEvent(reconnectedPub, 'publicAuctionSync');
    await waitForConnect(reconnectedPub);
    const reconnectedSync = await reconnectedSyncPromise;
    assert.equal(reconnectedSync.biddingPaused, true);
    assert.equal(reconnectedSync.isOperatorOnline, true);
    assert.equal(siblingLeakedAudience.length, 0);

    opPrimaryReconnected.disconnect();
    opSibling.disconnect();
    ownerPrimary.disconnect();
    ownerSibling.disconnect();
    pubSibling.disconnect();
    reconnectedPub.disconnect();
  });
});
