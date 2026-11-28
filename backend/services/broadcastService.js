const crypto = require('crypto');
const mongoose = require('mongoose');
const Tournament = require('../models/Tournament');
const User = require('../models/User');
const { getEffectivePlanPolicy, resolveEffectivePlan } = require('../utils/planPolicy');
const {
  getPublicTournamentSnapshot,
  buildPublicSnapshotFromDb
} = require('./publicTournamentService');
const {
  sanitizeBroadcastConfig,
  sanitizeBroadcastSponsors,
  verifyStreamToken,
  computeBroadcastPoolStats,
  computeBroadcastTeamRows
} = require('../utils/broadcastStats');

const broadcastError = (code, statusCode, message) => {
  const err = new Error(code);
  err.code = code;
  err.statusCode = statusCode;
  err.publicMessage = message;
  return err;
};

const generateStreamToken = () => crypto.randomBytes(24).toString('hex');

const checkOrganizerLiveStreamingAccess = async (organizerId) => {
  if (!organizerId) return true;
  const organizer = await User.findById(organizerId).select('plan role').lean();
  if (!organizer) return true;
  if (organizer.role === 'SuperAdmin') return true;
  const effectivePlan = resolveEffectivePlan(organizer);
  const policy = await getEffectivePlanPolicy(effectivePlan);
  return Boolean(policy.canLiveStreaming);
};

const assertUserCanLiveStreaming = async (reqUser) => {
  if (reqUser?.role === 'SuperAdmin' && !reqUser?.isImpersonated) {
    return true;
  }
  const userId = reqUser?.id || reqUser?._id;
  if (!userId) {
    throw broadcastError('UNAUTHORIZED', 401, 'Authentication required.');
  }
  const user = await User.findById(userId).select('plan role').lean();
  const effectivePlan = resolveEffectivePlan(user || { plan: reqUser?.plan || 'Free' });
  const policy = await getEffectivePlanPolicy(effectivePlan);
  if (!policy.canLiveStreaming) {
    throw broadcastError(
      'PLAN_FEATURE_DISABLED',
      403,
      'Live Streaming Studio is not enabled on your current plan.'
    );
  }
  return true;
};

const ensureBroadcastStreamToken = async (tournamentId) => {
  if (!tournamentId || !mongoose.Types.ObjectId.isValid(tournamentId)) {
    throw broadcastError('INVALID_TOURNAMENT_ID', 400, 'Invalid tournament ID.');
  }

  const existing = await Tournament.findById(tournamentId)
    .select('+broadcastStreamToken _id')
    .lean();

  if (!existing) {
    throw broadcastError('TOURNAMENT_NOT_FOUND', 404, 'Tournament not found.');
  }

  if (existing.broadcastStreamToken && String(existing.broadcastStreamToken).trim()) {
    return String(existing.broadcastStreamToken).trim();
  }

  const nextToken = generateStreamToken();
  const updated = await Tournament.findOneAndUpdate(
    {
      _id: tournamentId,
      $or: [
        { broadcastStreamToken: null },
        { broadcastStreamToken: '' },
        { broadcastStreamToken: { $exists: false } }
      ]
    },
    { $set: { broadcastStreamToken: nextToken } },
    { returnDocument: 'after' }
  )
    .select('+broadcastStreamToken _id')
    .lean();

  if (updated?.broadcastStreamToken && String(updated.broadcastStreamToken).trim()) {
    return String(updated.broadcastStreamToken).trim();
  }

  const concurrent = await Tournament.findById(tournamentId)
    .select('+broadcastStreamToken _id')
    .lean();

  return String(concurrent?.broadcastStreamToken || nextToken).trim();
};

const validateBroadcastAccess = async (tournamentId, providedToken) => {
  if (!tournamentId || !mongoose.Types.ObjectId.isValid(tournamentId)) {
    throw broadcastError('INVALID_TOURNAMENT_ID', 400, 'Invalid broadcast tournament ID.');
  }

  const tournamentDoc = await Tournament.findById(tournamentId)
    .select('+broadcastStreamToken _id organizer isBroadcastEnabled broadcastConfig sponsors')
    .lean();

  if (!tournamentDoc) {
    throw broadcastError('TOURNAMENT_NOT_FOUND', 404, 'Tournament not found.');
  }

  if (tournamentDoc.isBroadcastEnabled === false) {
    throw broadcastError('BROADCAST_DISABLED', 403, 'Live Streaming overlay is currently paused by the organizer.');
  }

  const planAllowed = await checkOrganizerLiveStreamingAccess(tournamentDoc.organizer);
  if (!planAllowed) {
    throw broadcastError('PLAN_FEATURE_DISABLED', 403, 'Live Streaming overlay is disabled for this plan.');
  }

  if (!verifyStreamToken(tournamentDoc.broadcastStreamToken, providedToken)) {
    throw broadcastError('INVALID_STREAM_TOKEN', 403, 'Invalid or revoked broadcast stream token.');
  }

  return tournamentDoc;
};

const loadSanitizedSnapshotForBroadcast = async (tournamentId) => {
  try {
    return await getPublicTournamentSnapshot(tournamentId);
  } catch (err) {
    if (err && err.code === 'PUBLIC_LIVE_DISABLED') {
      return buildPublicSnapshotFromDb(tournamentId, { ignorePublicDisabled: true });
    }
    throw err;
  }
};

const getBroadcastSnapshot = async (tournamentId, providedToken) => {
  const tournamentDoc = await validateBroadcastAccess(tournamentId, providedToken);
  const baseSnapshot = await loadSanitizedSnapshotForBroadcast(tournamentId);

  const broadcastConfig = sanitizeBroadcastConfig(tournamentDoc.broadcastConfig);
  const sponsors = sanitizeBroadcastSponsors(tournamentDoc.sponsors, { activeOnly: true });
  const broadcastStats = computeBroadcastPoolStats({
    players: baseSnapshot.players,
    teams: baseSnapshot.teams,
    breakSnapshot: baseSnapshot.breakSnapshot
  });
  const broadcastTeams = computeBroadcastTeamRows({
    teams: baseSnapshot.teams,
    breakSnapshot: baseSnapshot.breakSnapshot
  });

  return {
    tournament: baseSnapshot.tournament,
    auctionState: baseSnapshot.auctionState,
    teams: baseSnapshot.teams,
    players: baseSnapshot.players,
    breakSnapshot: baseSnapshot.breakSnapshot,
    broadcastConfig,
    sponsors,
    broadcastStats,
    broadcastTeams,
    serverTimestamp: Date.now()
  };
};

module.exports = {
  broadcastError,
  generateStreamToken,
  assertUserCanLiveStreaming,
  ensureBroadcastStreamToken,
  validateBroadcastAccess,
  loadSanitizedSnapshotForBroadcast,
  getBroadcastSnapshot
};
