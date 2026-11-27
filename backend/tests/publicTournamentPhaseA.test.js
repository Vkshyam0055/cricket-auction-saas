const { test, describe, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const Tournament = require('../models/Tournament');
const Team = require('../models/Team');
const Player = require('../models/Player');
const AuctionState = require('../models/AuctionState');
const UserSession = require('../models/UserSession');

const {
  sanitizePublicTournament,
  sanitizePublicTeam,
  sanitizePublicPlayer,
  sanitizePublicAuctionState,
  sanitizePublicAudiencePayload,
  buildPublicTeamLookup
} = require('../utils/publicSanitizer');
const {
  getPublicTournamentSnapshot,
  computePublicBreakSnapshot,
  invalidatePublicTournamentCache,
  clearAllPublicTournamentCaches
} = require('../services/publicTournamentService');
const { publicHubIpLimiter } = require('../utils/rateLimiter');
const { getJwtSecret } = require('../utils/sessionAuth');
const { setBiddingActive, registerOperatorSocket, clearBiddingState } = require('../utils/biddingState');

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test_jwt_secret_phase_a_public_live';
}

const mockQuery = (result) => ({
  select: () => mockQuery(result),
  session: () => mockQuery(result),
  lean: async () => result
});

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

const FORBIDDEN_SENTINELS = [
  '9876543210',
  '9111111111',
  'Father Secret',
  'UTR-SECRET-999',
  'aadhaar-secret.jpg',
  'secret_remote_user',
  '$2b$10$secrethash',
  'Owner Secret Name',
  'organizer@upi',
  'https://qr.secret/upi.png',
  'Pay 500 secret msg',
  'Pending Guy',
  'Rejected Guy'
];

const assertNoForbiddenKeys = (obj, path = 'root') => {
  if (obj === null || obj === undefined || typeof obj !== 'object') return;
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => assertNoForbiddenKeys(item, `${path}[${idx}]`));
    return;
  }
  for (const [key, val] of Object.entries(obj)) {
    assert.equal(FORBIDDEN_KEYS.has(key), false, `Forbidden private key "${key}" leaked at ${path}.${key}`);
    assertNoForbiddenKeys(val, `${path}.${key}`);
  }
};

describe('Phase A: Public Tournament Privacy, Service, Cache & API Suite', () => {
  const organizerId = new mongoose.Types.ObjectId('660000000000000000000101');
  const otherOrganizerId = new mongoose.Types.ObjectId('660000000000000000000102');
  const tournamentId = new mongoose.Types.ObjectId('660000000000000000000201');
  const siblingTournamentId = new mongoose.Types.ObjectId('660000000000000000000202');
  const team1Id = new mongoose.Types.ObjectId('660000000000000000000301');
  const team2Id = new mongoose.Types.ObjectId('660000000000000000000302');
  const playerSoldId = new mongoose.Types.ObjectId('660000000000000000000401');
  const playerActiveId = new mongoose.Types.ObjectId('660000000000000000000402');
  const playerPendingId = new mongoose.Types.ObjectId('660000000000000000000403');
  const playerRejectedId = new mongoose.Types.ObjectId('660000000000000000000404');
  const playerUnsoldId = new mongoose.Types.ObjectId('660000000000000000000405');
  const playerIconId = new mongoose.Types.ObjectId('660000000000000000000406');
  const sessionId = new mongoose.Types.ObjectId('660000000000000000000501');

  let mockState;
  let dbCalls;
  let capturedFilters;
  let originals;
  let server;
  let baseUrl;
  let organizerToken;

  const createDefaultMockData = () => {
    const tourney = {
      _id: tournamentId,
      name: 'Premier Cricket Auction',
      logoUrl: 'https://cdn.example/logo.png',
      tournamentPoster: 'https://cdn.example/poster.png',
      venue: 'Jaipur Stadium',
      teamBudget: 100000,
      minPlayersPerTeam: 4,
      bidButton1: 500,
      bidButton2: 1000,
      bidButton3: 5000,
      biddingButtonsCount: 3,
      autoIncrementSlabs: [{ fromPercentage: 0, toPercentage: 100, incrementPercentage: 5 }],
      isRegistrationOpen: true,
      isPublicLiveEnabled: true,
      customFields: [{ label: 'Aadhaar', type: 'file', required: true }],
      upiQrUrl: 'https://qr.secret/upi.png',
      upiId: 'organizer@upi',
      paymentMessage: 'Pay 500 secret msg',
      organizer: organizerId,
      liveScreenConfig: {
        displayMode: 'projector',
        layout: 'broadcast',
        photoSize: 'large',
        screenView: 'live',
        breakView: 'top-biddings',
        selectedSquadTeam: team1Id,
        version: 3,
        updatedAtMs: 1700000000000
      }
    };

    const teams = [
      {
        _id: team1Id,
        teamName: 'Royal Strikers',
        shortName: 'RS',
        ownerName: 'Owner Secret Name',
        mobile: '9111111111',
        tournament: tournamentId,
        organizer: organizerId,
        logoUrl: 'https://cdn.example/rs.png',
        totalPurse: 100000,
        remainingPurse: 70000,
        remoteAccessEnabled: true,
        remoteUsername: 'secret_remote_user',
        remotePasswordHash: '$2b$10$secrethash'
      },
      {
        _id: team2Id,
        teamName: 'Thunder Kings',
        shortName: 'TK',
        ownerName: 'Second Owner Secret',
        mobile: '9222222222',
        tournament: tournamentId,
        organizer: organizerId,
        logo: 'https://cdn.example/tk.png',
        totalPurse: 100000,
        remainingPurse: 90000,
        remoteAccessEnabled: false,
        remoteUsername: 'tk_secret',
        remotePasswordHash: '$2b$10$secrethash2'
      }
    ];

    const players = [
      {
        _id: playerSoldId,
        name: 'Virat Star',
        fatherName: 'Father Secret',
        age: 26,
        mobile: '9876543210',
        city: 'Jaipur',
        role: 'Batsman',
        category: 'Marquee',
        basePrice: 2000,
        photoUrl: 'https://cdn.example/p1.png',
        organizer: organizerId,
        tournament: tournamentId,
        approvalStatus: 'Approved',
        source: 'PublicRegistration',
        isIcon: false,
        soldTo: team1Id,
        soldPrice: 20000,
        auctionStatus: 'Sold',
        soldAt: new Date('2026-11-25T10:00:00.000Z'),
        customData: { UTR: 'UTR-SECRET-999', ID: 'aadhaar-secret.jpg' }
      },
      {
        _id: playerIconId,
        name: 'Icon Captain',
        fatherName: 'Father Secret',
        age: 29,
        mobile: '9876543210',
        city: 'Kota',
        role: 'All-Rounder',
        category: 'Icon',
        basePrice: 5000,
        photoUrl: 'https://cdn.example/picon.png',
        organizer: organizerId,
        tournament: tournamentId,
        approvalStatus: 'Approved',
        source: 'Organizer',
        isIcon: true,
        soldTo: 'Royal Strikers', // legacy teamName string ref
        soldPrice: 10000,
        auctionStatus: 'Icon',
        customData: {}
      },
      {
        _id: playerActiveId,
        name: 'Active Batter',
        fatherName: 'Father Secret',
        age: 23,
        mobile: '9876543210',
        city: 'Udaipur',
        role: 'Batsman',
        category: 'A',
        basePrice: 1000,
        photoUrl: 'https://cdn.example/p2.png',
        organizer: organizerId,
        tournament: tournamentId,
        approvalStatus: 'Approved',
        source: 'PublicRegistration',
        isIcon: false,
        soldTo: null,
        soldPrice: 0,
        auctionStatus: 'ReadyForAuction',
        customData: { UTR: 'UTR-SECRET-999' }
      },
      {
        _id: playerUnsoldId,
        name: 'Unsold Bowler',
        fatherName: 'Father Secret',
        age: 24,
        mobile: '9876543210',
        city: 'Ajmer',
        role: 'Bowler',
        category: 'B',
        basePrice: 1000,
        photoUrl: 'https://cdn.example/p3.png',
        organizer: organizerId,
        tournament: tournamentId,
        approvalStatus: 'Approved',
        source: 'PublicRegistration',
        isIcon: false,
        soldTo: null,
        soldPrice: 0,
        auctionStatus: 'Unsold',
        unsoldAt: new Date('2026-11-25T09:15:00.000Z'),
        customData: {}
      },
      {
        _id: playerPendingId,
        name: 'Pending Guy',
        fatherName: 'Father Secret',
        age: 21,
        mobile: '9876543210',
        city: 'Delhi',
        role: 'Bowler',
        category: 'B',
        basePrice: 1000,
        photoUrl: 'https://cdn.example/p4.png',
        organizer: organizerId,
        tournament: tournamentId,
        approvalStatus: 'Pending',
        source: 'PublicRegistration',
        isIcon: false,
        soldTo: null,
        soldPrice: 0,
        auctionStatus: 'Pending',
        customData: { UTR: 'UTR-SECRET-999' }
      },
      {
        _id: playerRejectedId,
        name: 'Rejected Guy',
        fatherName: 'Father Secret',
        age: 22,
        mobile: '9876543210',
        city: 'Mumbai',
        role: 'Keeper',
        category: 'C',
        basePrice: 1000,
        photoUrl: 'https://cdn.example/p5.png',
        organizer: organizerId,
        tournament: tournamentId,
        approvalStatus: 'Rejected',
        source: 'PublicRegistration',
        isIcon: false,
        soldTo: team2Id,
        soldPrice: 5000,
        auctionStatus: 'Sold',
        customData: { UTR: 'UTR-SECRET-999' }
      }
    ];

    const auctionState = {
      _id: new mongoose.Types.ObjectId('660000000000000000000601'),
      tournament: tournamentId,
      organizer: organizerId,
      activePlayer: playerActiveId,
      currentBid: 5000,
      highestBidder: team2Id,
      isAwaitingTeam: false,
      status: 'bidding',
      version: 7
    };

    return {
      tournaments: [tourney],
      teams,
      players,
      auctionState,
      tournamentCount: 1
    };
  };

  before(async () => {
    originals = {
      TournamentFindById: Tournament.findById,
      TournamentFindOne: Tournament.findOne,
      TournamentFindOneAndUpdate: Tournament.findOneAndUpdate,
      TournamentCountDocuments: Tournament.countDocuments,
      TeamFind: Team.find,
      PlayerFind: Player.find,
      PlayerAggregate: Player.aggregate,
      AuctionStateFindOne: AuctionState.findOne,
      UserSessionFindOne: UserSession.findOne
    };

    Tournament.findById = (id) => {
      dbCalls.tournamentFindById += 1;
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

    Tournament.findOneAndUpdate = async (filter, update) => {
      const idx = mockState.tournaments.findIndex((t) => {
        if (filter?._id && String(t._id) !== String(filter._id)) return false;
        if (filter?.organizer && String(t.organizer) !== String(filter.organizer)) return false;
        return true;
      });
      if (idx === -1) return null;
      const setData = update?.$set || update || {};
      mockState.tournaments[idx] = { ...mockState.tournaments[idx], ...setData };
      return { ...mockState.tournaments[idx] };
    };

    Tournament.countDocuments = async () => mockState.tournamentCount;

    Team.find = (filter) => {
      capturedFilters.teamFilters.push(filter);
      const rows = mockState.teams.filter((t) => matchesScopedFilter(t, filter));
      return mockQuery(rows.map((r) => ({ ...r })));
    };

    Player.find = (filter) => {
      capturedFilters.playerFilters.push(filter);
      const rows = mockState.players.filter((p) => matchesScopedFilter(p, filter));
      return mockQuery(rows.map((r) => ({ ...r })));
    };

    Player.aggregate = () => ({
      session: async () => {
        const counts = new Map();
        for (const p of mockState.players) {
          if (['Sold', 'Icon'].includes(p.auctionStatus) && p.soldTo) {
            const key = String(p.soldTo);
            counts.set(key, (counts.get(key) || 0) + 1);
          }
        }
        return Array.from(counts.entries()).map(([k, count]) => ({ _id: k, count }));
      }
    });

    AuctionState.findOne = () => {
      dbCalls.auctionStateFindOne += 1;
      return mockQuery(mockState.auctionState ? { ...mockState.auctionState } : null);
    };

    UserSession.findOne = (query) => {
      const ok = String(query?._id) === String(sessionId) && String(query?.user) === String(organizerId);
      return mockQuery(ok ? { _id: sessionId, user: organizerId, expiresAt: new Date(Date.now() + 600000), revokedAt: null } : null);
    };

    const app = express();
    app.use(express.json());
    app.use('/api/public/tournaments', require('../routes/publicTournament'));
    app.use('/api/tournament', require('../routes/tournament'));

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;

    organizerToken = jwt.sign(
      { id: String(organizerId), role: 'Organizer', sid: String(sessionId) },
      getJwtSecret(),
      { expiresIn: '1h' }
    );
  });

  after(async () => {
    clearAllPublicTournamentCaches();
    clearBiddingState();
    publicHubIpLimiter.resetAll();
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    Tournament.findById = originals.TournamentFindById;
    Tournament.findOne = originals.TournamentFindOne;
    Tournament.findOneAndUpdate = originals.TournamentFindOneAndUpdate;
    Tournament.countDocuments = originals.TournamentCountDocuments;
    Team.find = originals.TeamFind;
    Player.find = originals.PlayerFind;
    Player.aggregate = originals.PlayerAggregate;
    AuctionState.findOne = originals.AuctionStateFindOne;
    UserSession.findOne = originals.UserSessionFindOne;
  });

  beforeEach(() => {
    mockState = createDefaultMockData();
    dbCalls = { tournamentFindById: 0, auctionStateFindOne: 0 };
    capturedFilters = { teamFilters: [], playerFilters: [] };
    clearAllPublicTournamentCaches();
    clearBiddingState();
    publicHubIpLimiter.resetAll();
  });

  const matchesScopedFilter = (doc, filter) => {
    if (!filter || typeof filter !== 'object') return true;
    if (Array.isArray(filter.$and)) {
      return filter.$and.every((sub) => matchesScopedFilter(doc, sub));
    }
    if (Array.isArray(filter.$or)) {
      return filter.$or.some((sub) => matchesScopedFilter(doc, sub));
    }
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

  test('1. Tournament schema defines isPublicLiveEnabled defaulting to true', () => {
    const doc = new Tournament({ name: 'Schema Check League', organizer: organizerId });
    assert.equal(doc.isPublicLiveEnabled, true);
  });

  test('2. Pure sanitizer helpers enforce strict allowlist & block unapproved players', () => {
    const rawTournament = mockState.tournaments[0];
    const sTourney = sanitizePublicTournament(rawTournament);
    assert.deepEqual(Object.keys(sTourney).sort(), [
      '_id', 'isPublicLiveEnabled', 'liveScreenConfig', 'logoUrl',
      'minPlayersPerTeam', 'name', 'teamBudget', 'tournamentPoster', 'venue'
    ]);
    assertNoForbiddenKeys(sTourney, 'tournament');

    const teamLookup = buildPublicTeamLookup(mockState.teams);
    const sTeam = sanitizePublicTeam(mockState.teams[0], 2);
    assert.deepEqual(Object.keys(sTeam).sort(), [
      '_id', 'logoUrl', 'maxBid', 'remainingPurse', 'remainingRequiredPlayers',
      'shortName', 'squadCount', 'teamName', 'totalPurse'
    ]);
    assertNoForbiddenKeys(sTeam, 'team');

    // Approved player keeps age, soldAt, unsoldAt and strips private fields
    const sApproved = sanitizePublicPlayer(mockState.players[0], teamLookup);
    assert.equal(sApproved.age, 26);
    assert.equal(sApproved.soldTo.teamName, 'Royal Strikers');
    assert.equal(sApproved.soldAt, '2026-11-25T10:00:00.000Z');
    assert.equal(sApproved.unsoldAt, null);
    assert.deepEqual(Object.keys(sApproved).sort(), [
      '_id', 'age', 'auctionStatus', 'basePrice', 'category',
      'city', 'isIcon', 'name', 'photoUrl', 'role', 'soldAt', 'soldPrice', 'soldTo', 'unsoldAt'
    ]);
    assertNoForbiddenKeys(sApproved, 'approvedPlayer');

    // Sanitized Unsold player preserves unsoldAt, and legacy Unsold falls back cleanly to updatedAt without leaking updatedAt
    const sUnsold = sanitizePublicPlayer(mockState.players[3], teamLookup);
    assert.equal(sUnsold.unsoldAt, '2026-11-25T09:15:00.000Z');
    assert.equal(sUnsold.soldAt, null);

    const sLegacyUnsold = sanitizePublicPlayer({
      ...mockState.players[3],
      unsoldAt: null,
      updatedAt: new Date('2026-11-24T09:45:00.000Z')
    }, teamLookup);
    assert.equal(sLegacyUnsold.unsoldAt, '2026-11-24T09:45:00.000Z');
    assert.equal('updatedAt' in sLegacyUnsold, false);

    // Legacy Sold player without soldAt falls back cleanly to updatedAt ISO timestamp without leaking updatedAt
    const sLegacySold = sanitizePublicPlayer({
      ...mockState.players[0],
      soldAt: null,
      updatedAt: new Date('2026-11-24T08:30:00.000Z')
    }, teamLookup);
    assert.equal(sLegacySold.soldAt, '2026-11-24T08:30:00.000Z');
    assert.equal('updatedAt' in sLegacySold, false);

    // sanitizePublicAudiencePayload sets/preserves soldAt when status === 'sold' and unsoldAt when status === 'unsold'
    const soldAudience = sanitizePublicAudiencePayload({
      tournamentId,
      bidAmount: 20000,
      teamId: team1Id,
      teamName: 'Royal Strikers',
      player: mockState.players[0],
      status: 'sold',
      version: 10
    }, teamLookup);
    assert.equal(soldAudience.soldAt, '2026-11-25T10:00:00.000Z');
    assert.equal(soldAudience.player.soldAt, '2026-11-25T10:00:00.000Z');
    assertNoForbiddenKeys(soldAudience, 'soldAudience');

    const unsoldAudience = sanitizePublicAudiencePayload({
      tournamentId,
      bidAmount: 1000,
      player: mockState.players[3],
      status: 'unsold',
      version: 11
    }, teamLookup);
    assert.equal(unsoldAudience.unsoldAt, '2026-11-25T09:15:00.000Z');
    assert.equal(unsoldAudience.player.unsoldAt, '2026-11-25T09:15:00.000Z');
    assertNoForbiddenKeys(unsoldAudience, 'unsoldAudience');

    // Pending and Rejected players strictly return null
    assert.equal(sanitizePublicPlayer(mockState.players[4], teamLookup), null);
    assert.equal(sanitizePublicPlayer(mockState.players[5], teamLookup), null);

    // sanitizePublicAudiencePayload strips player/teamData secrets and rejects unapproved stage player
    const sanitizedEvent = sanitizePublicAudiencePayload({
      tournamentId,
      bidAmount: 6000,
      teamId: team1Id,
      teamName: 'Royal Strikers',
      teamData: mockState.teams[0],
      player: mockState.players[2],
      currentPlayer: mockState.players[2],
      status: 'bidding',
      version: 8,
      biddingActive: true
    }, teamLookup);
    assertNoForbiddenKeys(sanitizedEvent, 'audiencePayload');
    assert.equal(sanitizedEvent.player.age, 23);
    assert.equal(sanitizedEvent.teamData.teamName, 'Royal Strikers');

    const blockedPendingEvent = sanitizePublicAudiencePayload({
      tournamentId,
      bidAmount: 5000,
      teamId: team1Id,
      player: mockState.players[4], // Pending!
      status: 'bidding',
      version: 9
    }, teamLookup);
    assert.equal(blockedPendingEvent.status, 'idle');
    assert.equal(blockedPendingEvent.player, null);
    assert.equal(blockedPendingEvent.bidAmount, 0);
  });

  test('3. GET /api/public/tournaments/:id/hub returns strictly sanitized data, preserves age, and excludes Pending/Rejected', async () => {
    setBiddingActive(organizerId, true);

    const res = await fetch(`${baseUrl}/api/public/tournaments/${tournamentId}/hub`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    const body = await res.json();

    assert.equal(body.success, true);
    assert.equal(body.data.tournament.name, 'Premier Cricket Auction');
    assert.equal(body.data.tournament.isPublicLiveEnabled, true);
    assert.equal(body.data.auctionState.biddingActive, true);
    assert.equal(body.data.auctionState.isOperatorOnline, false);
    assert.equal(body.data.auctionState.activePlayer.name, 'Active Batter');
    assert.equal(body.data.auctionState.activePlayer.age, 23);
    assert.equal(body.data.auctionState.highestBidder.teamName, 'Thunder Kings');

    // Only 4 Approved players returned (Pending and Rejected excluded!)
    assert.equal(body.data.players.length, 4);
    assert.deepEqual(
      body.data.players.map((p) => p.name).sort(),
      ['Active Batter', 'Icon Captain', 'Unsold Bowler', 'Virat Star']
    );

    // Verify breakSnapshot computed server-side cleanly
    const { breakSnapshot } = body.data;
    assert.equal(breakSnapshot.soldPlayers.length, 2);
    assert.equal(breakSnapshot.summary.totalTeams, 2);
    assert.equal(breakSnapshot.summary.soldPlayers, 2);
    assert.equal(breakSnapshot.summary.unsoldPlayers, 1);
    assert.equal(breakSnapshot.summary.readyForAuction, 1);
    assert.equal(breakSnapshot.summary.totalSoldValue, 30000);
    assert.equal(breakSnapshot.summary.highestBid.name, 'Virat Star');
    assert.equal(breakSnapshot.summary.topSpendingTeam.teamName, 'Royal Strikers');
    assert.equal(breakSnapshot.squadsByTeam[String(team1Id)].length, 2);
    assert.equal(breakSnapshot.squadsByTeam['Royal Strikers'].length, 2);

    // Zero forbidden keys and zero secret sentinels anywhere in serialized JSON
    assertNoForbiddenKeys(body.data, 'hubResponse');
    const serialized = JSON.stringify(body.data);
    for (const sentinel of FORBIDDEN_SENTINELS) {
      assert.equal(serialized.includes(sentinel), false, `Secret sentinel "${sentinel}" leaked in public response!`);
    }
  });

  test('4. Unapproved activePlayer in AuctionState is suppressed to idle safely', async () => {
    mockState.auctionState.activePlayer = playerPendingId;
    const snapshot = await getPublicTournamentSnapshot(tournamentId);
    assert.equal(snapshot.auctionState.status, 'idle');
    assert.equal(snapshot.auctionState.activePlayer, null);
    assert.equal(snapshot.auctionState.highestBidder, null);
    assert.equal(snapshot.auctionState.currentBid, 0);
  });

  test('5. Free plan tournaments remain publicly accessible with zero plan blocking', async () => {
    // Notice mockState has no User/Plan check at all; verify response stays 200
    const res = await fetch(`${baseUrl}/api/public/tournaments/${tournamentId}/hub`);
    assert.equal(res.status, 200);
  });

  test('6. isPublicLiveEnabled toggle controls public access and invalidates cache immediately', async () => {
    // Prime cache
    const res1 = await fetch(`${baseUrl}/api/public/tournaments/${tournamentId}/hub`);
    assert.equal(res1.status, 200);
    assert.equal(dbCalls.tournamentFindById, 1);

    // Toggle OFF as authenticated organizer
    const toggleOff = await fetch(`${baseUrl}/api/tournament/public-live-status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${organizerToken}`
      },
      body: JSON.stringify({ isPublicLiveEnabled: false })
    });
    assert.equal(toggleOff.status, 200);
    const offBody = await toggleOff.json();
    assert.equal(offBody.success, true);
    assert.equal(offBody.data.isPublicLiveEnabled, false);

    // Public hub must IMMEDIATELY return 403 without stale cache hit and with zero data
    const resBlocked = await fetch(`${baseUrl}/api/public/tournaments/${tournamentId}/hub`);
    assert.equal(resBlocked.status, 403);
    const blockedBody = await resBlocked.json();
    assert.equal(blockedBody.success, false);
    assert.equal(blockedBody.code, 'PUBLIC_LIVE_DISABLED');
    assert.equal(blockedBody.data, undefined);

    // Validation check: non-boolean rejected with 400
    const badToggle = await fetch(`${baseUrl}/api/tournament/public-live-status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${organizerToken}`
      },
      body: JSON.stringify({ isPublicLiveEnabled: 'yes' })
    });
    assert.equal(badToggle.status, 400);

    // Toggle back ON
    const toggleOn = await fetch(`${baseUrl}/api/tournament/public-live-status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${organizerToken}`
      },
      body: JSON.stringify({ isPublicLiveEnabled: true })
    });
    assert.equal(toggleOn.status, 200);

    const resRestored = await fetch(`${baseUrl}/api/public/tournaments/${tournamentId}/hub`);
    assert.equal(resRestored.status, 200);
  });

  test('7. Multi-tenant isolation and legacy single-tournament scope parity', async () => {
    // Legacy record (tournament: null) belonging to organizer + foreign record belonging to otherOrganizer
    mockState.players.push(
      {
        _id: new mongoose.Types.ObjectId('660000000000000000000499'),
        name: 'Legacy Approved Player',
        age: 28,
        mobile: '9876543210',
        city: 'Bikaner',
        role: 'Batsman',
        basePrice: 1000,
        organizer: organizerId,
        tournament: null,
        approvalStatus: 'Approved',
        auctionStatus: 'ReadyForAuction'
      },
      {
        _id: new mongoose.Types.ObjectId('660000000000000000000498'),
        name: 'Foreign Organizer Player',
        age: 30,
        mobile: '9876543210',
        city: 'Pune',
        role: 'Bowler',
        basePrice: 1000,
        organizer: otherOrganizerId,
        tournament: null,
        approvalStatus: 'Approved',
        auctionStatus: 'ReadyForAuction'
      },
      {
        _id: new mongoose.Types.ObjectId('660000000000000000000497'),
        name: 'Sibling Tournament Player',
        age: 27,
        mobile: '9876543210',
        city: 'Surat',
        role: 'Bowler',
        basePrice: 1000,
        organizer: organizerId,
        tournament: siblingTournamentId,
        approvalStatus: 'Approved',
        auctionStatus: 'ReadyForAuction'
      }
    );

    // When organizer has 1 tournament: legacy null player included, foreign & sibling excluded
    mockState.tournamentCount = 1;
    const singleSnap = await getPublicTournamentSnapshot(tournamentId);
    const singleNames = singleSnap.players.map((p) => p.name);
    assert.equal(singleNames.includes('Legacy Approved Player'), true);
    assert.equal(singleNames.includes('Foreign Organizer Player'), false);
    assert.equal(singleNames.includes('Sibling Tournament Player'), false);

    // When organizer has >1 tournaments: strict tournament match excludes legacy null too
    invalidatePublicTournamentCache(tournamentId);
    mockState.tournamentCount = 2;
    const multiSnap = await getPublicTournamentSnapshot(tournamentId);
    const multiNames = multiSnap.players.map((p) => p.name);
    assert.equal(multiNames.includes('Legacy Approved Player'), false);
    assert.equal(multiNames.includes('Sibling Tournament Player'), false);
    assert.equal(multiNames.includes('Foreign Organizer Player'), false);
  });

  test('8. 3-second snapshot cache deduplicates reads and respects invalidatePublicTournamentCache', async () => {
    const [a, b] = await Promise.all([
      getPublicTournamentSnapshot(tournamentId),
      getPublicTournamentSnapshot(tournamentId)
    ]);
    assert.equal(dbCalls.tournamentFindById, 1, 'Concurrent cold requests must coalesce into 1 DB read');
    assert.equal(a.serverTimestamp, b.serverTimestamp);

    const c = await getPublicTournamentSnapshot(tournamentId);
    assert.equal(dbCalls.tournamentFindById, 1, 'Cached hit within 3s must not re-query DB');
    assert.equal(c.serverTimestamp, a.serverTimestamp);

    invalidatePublicTournamentCache(tournamentId);
    await getPublicTournamentSnapshot(tournamentId);
    assert.equal(dbCalls.tournamentFindById, 2, 'Cache invalidation must trigger fresh DB read');
  });

  test('9. Invalid ObjectId (400), missing tournament (404), and public rate limit (429) return clean JSON errors', async () => {
    const invalidRes = await fetch(`${baseUrl}/api/public/tournaments/not-an-object-id/hub`);
    assert.equal(invalidRes.status, 400);
    const invalidBody = await invalidRes.json();
    assert.equal(invalidBody.success, false);
    assert.equal(invalidBody.code, 'INVALID_TOURNAMENT_ID');

    const missingId = new mongoose.Types.ObjectId('660000000000000000000999');
    const missingRes = await fetch(`${baseUrl}/api/public/tournaments/${missingId}/hub`);
    assert.equal(missingRes.status, 404);
    const missingBody = await missingRes.json();
    assert.equal(missingBody.success, false);
    assert.equal(missingBody.code, 'TOURNAMENT_NOT_FOUND');

    // Simulate exhausting publicHubIpLimiter directly for deterministic 429 verification
    for (let i = 0; i < 120; i++) {
      publicHubIpLimiter.isRateLimited('pub_hub_ip_10.20.30.40');
    }
    const limitedRes = await fetch(`${baseUrl}/api/public/tournaments/${tournamentId}/hub`, {
      headers: { 'x-forwarded-for': '10.20.30.40' }
    });
    assert.equal(limitedRes.status, 429);
    const limitedBody = await limitedRes.json();
    assert.equal(limitedBody.success, false);
    assert.equal(limitedBody.code, 'RATE_LIMITED');
  });

  test('10. computePublicBreakSnapshot sorts Top 10 bids descending and excludes unapproved players', () => {
    const teams = [{ _id: team1Id, teamName: 'Royal Strikers', shortName: 'RS', totalPurse: 100000, remainingPurse: 50000 }];
    const players = Array.from({ length: 12 }, (_, idx) => ({
      _id: `p_${idx}`,
      name: `Player ${idx}`,
      age: 20 + idx,
      approvalStatus: idx === 11 ? 'Pending' : 'Approved',
      auctionStatus: 'Sold',
      soldTo: team1Id,
      soldPrice: (idx + 1) * 1000,
      mobile: '9999999999',
      customData: { secret: 'hide' }
    }));

    const snap = computePublicBreakSnapshot({ teams, players });
    assert.equal(snap.soldPlayers.length, 11);
    assert.equal(snap.topBiddings.length, 10);
    assert.equal(snap.topBiddings[0].soldPrice, 11000);
    assert.equal(snap.topBiddings[0].name, 'Player 10');
    assertNoForbiddenKeys(snap, 'breakSnapshot');
  });

  test('11. Public hub response includes biddingPaused hydration and isolates per-tournament pause/operator state under same organizer', async () => {
    mockState.tournaments.push({
      _id: siblingTournamentId,
      name: 'Sibling Premier League',
      logoUrl: '',
      tournamentPoster: '',
      venue: 'Mumbai',
      teamBudget: 100000,
      minPlayersPerTeam: 2,
      organizer: organizerId,
      isPublicLiveEnabled: true,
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
    });
    mockState.tournamentCount = 2;

    registerOperatorSocket(organizerId, 'op_sock_primary', tournamentId);
    setBiddingActive(organizerId, false, { paused: true, tournamentId });
    invalidatePublicTournamentCache(tournamentId);
    invalidatePublicTournamentCache(siblingTournamentId);

    const [primaryRes, siblingRes] = await Promise.all([
      fetch(`${baseUrl}/api/public/tournaments/${tournamentId}/hub`),
      fetch(`${baseUrl}/api/public/tournaments/${siblingTournamentId}/hub`)
    ]);
    assert.equal(primaryRes.status, 200);
    assert.equal(siblingRes.status, 200);

    const primaryBody = await primaryRes.json();
    const siblingBody = await siblingRes.json();

    assert.equal(primaryBody.data.auctionState.biddingActive, false);
    assert.equal(primaryBody.data.auctionState.biddingPaused, true);
    assert.equal(primaryBody.data.auctionState.isOperatorOnline, true);

    assert.equal(siblingBody.data.auctionState.biddingActive, false);
    assert.equal(siblingBody.data.auctionState.biddingPaused, false);
    assert.equal(siblingBody.data.auctionState.isOperatorOnline, false);
  });
});
