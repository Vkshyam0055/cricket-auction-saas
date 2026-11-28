const mongoose = require('mongoose');
const Tournament = require('../models/Tournament');
const Team = require('../models/Team');
const Player = require('../models/Player');
const AuctionState = require('../models/AuctionState');
const { getAuctionStateForOrganizer, decorateTeamsWithMaxBid } = require('../utils/maxBid');
const { buildTournamentScopeFilter, mergeWithTournamentScope } = require('../utils/tournamentScope');
const { isBiddingActive, isBiddingPaused, hasActiveOperators } = require('../utils/biddingState');
const {
  sanitizePublicTournament,
  sanitizePublicTeam,
  sanitizePublicPlayer,
  sanitizePublicAuctionState,
  buildPublicTeamLookup
} = require('../utils/publicSanitizer');

const PUBLIC_CACHE_TTL_MS = 3000;
const publicSnapshotCache = new Map();
const inFlightSnapshots = new Map();
const cacheGenerations = new Map();

const publicTournamentError = (code, statusCode, message) => {
  const err = new Error(code);
  err.code = code;
  err.statusCode = statusCode;
  err.publicMessage = message;
  return err;
};

const getGeneration = (key) => cacheGenerations.get(key) || 0;

const invalidatePublicTournamentCache = (tournamentId) => {
  if (!tournamentId) return;
  const key = String(tournamentId);
  publicSnapshotCache.delete(key);
  inFlightSnapshots.delete(key);
  cacheGenerations.set(key, getGeneration(key) + 1);
};

const clearAllPublicTournamentCaches = () => {
  publicSnapshotCache.clear();
  inFlightSnapshots.clear();
  cacheGenerations.clear();
};

const computePublicBreakSnapshot = ({ teams = [], players = [] }) => {
  const teamLookup = buildPublicTeamLookup(teams);
  const sanitizedTeams = teams.map((team) => sanitizePublicTeam(team)).filter(Boolean);
  const sanitizedPlayers = players.map((player) => sanitizePublicPlayer(player, teamLookup)).filter(Boolean);

  const soldPlayers = sanitizedPlayers.filter((player) =>
    ['sold', 'icon'].includes(String(player.auctionStatus || '').toLowerCase())
  );

  const squadsByTeam = {};
  for (const player of soldPlayers) {
    const teamRef = player.soldTo;
    const keys = [
      teamRef?._id ? String(teamRef._id) : null,
      teamRef?.teamName || null
    ].filter(Boolean);

    for (const key of new Set(keys)) {
      if (!squadsByTeam[key]) squadsByTeam[key] = [];
      squadsByTeam[key].push(player);
    }
  }

  const unsoldCount = sanitizedPlayers.filter((player) =>
    ['unsold', 'passed'].includes(String(player.auctionStatus || '').toLowerCase())
  ).length;
  const readyCount = sanitizedPlayers.filter((player) =>
    ['readyforauction', 'ready'].includes(String(player.auctionStatus || '').toLowerCase())
  ).length;

  const topBiddings = [...soldPlayers]
    .sort((a, b) => Number(b.soldPrice || 0) - Number(a.soldPrice || 0))
    .slice(0, 10);

  const totalSoldValue = soldPlayers.reduce((sum, player) => sum + Number(player.soldPrice || 0), 0);
  const totalLeaguePurse = sanitizedTeams.reduce((sum, team) => sum + Number(team.totalPurse || 0), 0);
  const totalRemainingPurse = sanitizedTeams.reduce((sum, team) => sum + Number(team.remainingPurse || 0), 0);
  const avgPlayerPrice = soldPlayers.length > 0 ? Math.round(totalSoldValue / soldPlayers.length) : 0;
  const highestBid = topBiddings.length > 0 ? topBiddings[0] : null;

  const spendingByTeam = sanitizedTeams.map((team) => {
    const teamSold = squadsByTeam[String(team._id)] || squadsByTeam[team.teamName] || [];
    const spent = teamSold.reduce((sum, p) => sum + Number(p.soldPrice || 0), 0);
    return {
      _id: team._id,
      teamName: team.teamName,
      shortName: team.shortName,
      logoUrl: team.logoUrl || '',
      spent,
      playersCount: teamSold.length
    };
  });
  spendingByTeam.sort((a, b) => b.spent - a.spent);
  const topSpendingTeam = spendingByTeam.length > 0 && spendingByTeam[0].spent > 0 ? spendingByTeam[0] : null;

  const enrichedTeams = sanitizedTeams.map((team) => {
    const squad = squadsByTeam[String(team._id)] || squadsByTeam[team.teamName] || [];
    return sanitizePublicTeam(team, squad.length);
  });

  return {
    teams: enrichedTeams,
    soldPlayers,
    squadsByTeam,
    summary: {
      totalTeams: enrichedTeams.length,
      soldPlayers: soldPlayers.length,
      unsoldPlayers: unsoldCount,
      readyForAuction: readyCount,
      totalSoldValue,
      totalLeaguePurse,
      totalRemainingPurse,
      avgPlayerPrice,
      highestBid,
      topSpendingTeam
    },
    topBiddings
  };
};

const buildPublicSnapshotFromDb = async (tournamentId, options = {}) => {
  const ignorePublicDisabled = Boolean(options?.ignorePublicDisabled);
  if (!tournamentId || !mongoose.Types.ObjectId.isValid(tournamentId)) {
    throw publicTournamentError('INVALID_TOURNAMENT_ID', 400, 'Invalid tournament ID.');
  }

  const tournamentDoc = await Tournament.findById(tournamentId)
    .select('_id name logoUrl tournamentPoster venue teamBudget minPlayersPerTeam liveScreenConfig isPublicLiveEnabled organizer')
    .lean();

  if (!tournamentDoc) {
    throw publicTournamentError('TOURNAMENT_NOT_FOUND', 404, 'Tournament not found.');
  }

  if (!ignorePublicDisabled && tournamentDoc.isPublicLiveEnabled === false) {
    throw publicTournamentError('PUBLIC_LIVE_DISABLED', 403, 'Public live view is currently disabled by the organizer.');
  }

  const organizerId = tournamentDoc.organizer;
  const tournamentCount = await Tournament.countDocuments({ organizer: organizerId });
  const includeLegacy = tournamentCount === 1;
  const scopeFilter = buildTournamentScopeFilter(tournamentDoc._id, includeLegacy);
  const tournamentScope = { tournamentId: tournamentDoc._id, includeLegacy, filter: scopeFilter };

  const [rawTeams, rawPlayers, rawAuctionState, organizerAuctionState] = await Promise.all([
    Team.find(mergeWithTournamentScope({ organizer: organizerId }, tournamentScope))
      .select('_id teamName shortName logoUrl logo totalPurse remainingPurse')
      .lean(),
    Player.find(mergeWithTournamentScope({ organizer: organizerId, approvalStatus: 'Approved' }, tournamentScope))
      .select('_id name age photoUrl city role category basePrice approvalStatus auctionStatus isIcon soldPrice soldTo soldAt unsoldAt updatedAt')
      .lean(),
    AuctionState.findOne({ organizer: organizerId, tournament: tournamentDoc._id })
      .select('status activePlayer currentBid highestBidder isAwaitingTeam version')
      .lean(),
    getAuctionStateForOrganizer({ organizerId, tournamentScope })
  ]);

  const teamLookup = buildPublicTeamLookup(rawTeams || []);
  const sanitizedPlayers = (rawPlayers || [])
    .map((player) => sanitizePublicPlayer(player, teamLookup))
    .filter(Boolean);

  const activePlayerId = rawAuctionState?.activePlayer
    ? String(rawAuctionState.activePlayer._id || rawAuctionState.activePlayer)
    : null;
  const activeSanitizedPlayer = activePlayerId
    ? (sanitizedPlayers.find((p) => String(p._id) === activePlayerId) || null)
    : null;

  const activeBasePrice = (rawAuctionState?.status === 'bidding' && activeSanitizedPlayer?.basePrice > 0)
    ? Number(activeSanitizedPlayer.basePrice)
    : undefined;

  const decoratedTeams = decorateTeamsWithMaxBid({
    teams: rawTeams || [],
    auctionState: organizerAuctionState,
    currentBasePrice: activeBasePrice
  });

  const squadCountsByTeamId = new Map();
  for (const p of sanitizedPlayers) {
    if (['sold', 'icon'].includes(String(p.auctionStatus || '').toLowerCase()) && p.soldTo?._id) {
      const idStr = String(p.soldTo._id);
      squadCountsByTeamId.set(idStr, (squadCountsByTeamId.get(idStr) || 0) + 1);
    }
  }

  const sanitizedTeams = decoratedTeams
    .map((team) => sanitizePublicTeam(team, squadCountsByTeamId.get(String(team._id)) || 0))
    .filter(Boolean);

  const highestBidderId = rawAuctionState?.highestBidder
    ? String(rawAuctionState.highestBidder._id || rawAuctionState.highestBidder)
    : null;
  const highestBidderTeam = highestBidderId
    ? (sanitizedTeams.find((t) => String(t._id) === highestBidderId) || teamLookup.byId.get(highestBidderId) || null)
    : null;

  const biddingActive = isBiddingActive(organizerId, tournamentDoc._id);
  const biddingPaused = isBiddingPaused(organizerId, tournamentDoc._id);
  const isOperatorOnline = hasActiveOperators(organizerId, tournamentDoc._id);
  const auctionStateWithPause = rawAuctionState
    ? { ...rawAuctionState, biddingPaused }
    : { status: 'idle', biddingPaused };
  const sanitizedAuctionState = sanitizePublicAuctionState(
    auctionStateWithPause,
    activeSanitizedPlayer,
    highestBidderTeam,
    biddingActive,
    isOperatorOnline
  );
  const sanitizedTournament = sanitizePublicTournament(tournamentDoc);
  const breakSnapshot = computePublicBreakSnapshot({
    tournament: sanitizedTournament,
    teams: sanitizedTeams,
    players: sanitizedPlayers
  });

  return {
    tournament: sanitizedTournament,
    auctionState: sanitizedAuctionState,
    teams: sanitizedTeams,
    players: sanitizedPlayers,
    breakSnapshot,
    serverTimestamp: Date.now()
  };
};

const getPublicTournamentSnapshot = async (tournamentId, options = {}) => {
  const bypassCache = Boolean(options?.bypassCache);
  const key = String(tournamentId || '');

  if (!bypassCache && key) {
    const cached = publicSnapshotCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.snapshot;
    }

    const existingPromise = inFlightSnapshots.get(key);
    if (existingPromise) {
      return existingPromise;
    }
  }

  const startGeneration = getGeneration(key);
  const loadPromise = buildPublicSnapshotFromDb(tournamentId)
    .then((snapshot) => {
      if (key && getGeneration(key) === startGeneration) {
        publicSnapshotCache.set(key, {
          snapshot,
          expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS
        });
      }
      return snapshot;
    })
    .finally(() => {
      if (key && inFlightSnapshots.get(key) === loadPromise) {
        inFlightSnapshots.delete(key);
      }
    });

  if (key && !bypassCache) {
    inFlightSnapshots.set(key, loadPromise);
  }

  return loadPromise;
};

module.exports = {
  PUBLIC_CACHE_TTL_MS,
  publicTournamentError,
  buildPublicSnapshotFromDb,
  getPublicTournamentSnapshot,
  computePublicBreakSnapshot,
  invalidatePublicTournamentCache,
  clearAllPublicTournamentCaches
};
