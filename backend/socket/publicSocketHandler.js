const mongoose = require('mongoose');
const Tournament = require('../models/Tournament');
const { getPublicTournamentSnapshot, buildPublicSnapshotFromDb } = require('../services/publicTournamentService');
const { isBiddingPaused } = require('../utils/biddingState');
const {
  sanitizeLiveScreenConfig,
  sanitizePublicAudiencePayload,
  buildPublicTeamLookup
} = require('../utils/publicSanitizer');
const {
  computeBroadcastPoolStats,
  computeBroadcastTeamRows
} = require('../utils/broadcastStats');
const {
  getActiveBroadcastRoomSize,
  forwardToBroadcastRoom
} = require('./broadcastSocketHandler');

const PUBLIC_NAMESPACE = '/public';
const CATALOG_REFRESH_DEBOUNCE_MS = 250;

const pendingCatalogTimers = new Map();
const pendingCatalogReasons = new Map();

const getPublicTournamentRoom = (tournamentId) => `public:tournament:${String(tournamentId)}`;

const getPublicNamespace = (io) => {
  if (!io || typeof io.of !== 'function') return null;
  return io.of(PUBLIC_NAMESPACE);
};

const getActivePublicRoomSize = (io, tournamentId) => {
  const publicIo = getPublicNamespace(io);
  if (!publicIo || !tournamentId) return 0;
  const room = getPublicTournamentRoom(tournamentId);
  const socketsInRoom = publicIo.adapter?.rooms?.get(room);
  return socketsInRoom ? socketsInRoom.size : 0;
};

const clearPublicBroadcastTimers = () => {
  for (const timer of pendingCatalogTimers.values()) {
    clearTimeout(timer);
  }
  pendingCatalogTimers.clear();
  pendingCatalogReasons.clear();
};

const initPublicSockets = (io) => {
  const publicIo = getPublicNamespace(io);
  if (!publicIo) return null;

  publicIo.use(async (socket, next) => {
    try {
      const tournamentId = String(
        socket.handshake.auth?.tournamentId ||
        socket.handshake.query?.tournamentId ||
        ''
      ).trim();

      if (!tournamentId || !mongoose.Types.ObjectId.isValid(tournamentId)) {
        return next(new Error('INVALID_TOURNAMENT_ID'));
      }

      const tournament = await Tournament.findById(tournamentId)
        .select('_id isPublicLiveEnabled organizer')
        .lean();

      if (!tournament) {
        return next(new Error('TOURNAMENT_NOT_FOUND'));
      }

      if (tournament.isPublicLiveEnabled === false) {
        return next(new Error('PUBLIC_LIVE_DISABLED'));
      }

      socket.tournamentId = String(tournament._id);
      socket.organizerId = tournament.organizer ? String(tournament.organizer) : null;
      socket.role = 'PublicSpectator';
      return next();
    } catch (error) {
      return next(new Error('PUBLIC_CONNECTION_ERROR'));
    }
  });

  publicIo.on('connection', async (socket) => {
    const room = getPublicTournamentRoom(socket.tournamentId);
    socket.join(room);

    // Prevent unhandled error crashes if a client sends disallowed packets
    socket.on('error', () => {});

    // Strict Read-Only Packet Guard: block ALL spectator-initiated events
    socket.use((packet, next) => {
      const args = Array.isArray(packet) ? packet : [];
      const maybeAck = args.length > 1 ? args[args.length - 1] : null;
      if (typeof maybeAck === 'function') {
        try {
          maybeAck({
            success: false,
            code: 'READ_ONLY_PUBLIC_SOCKET',
            message: 'Public spectator connections are read-only.'
          });
        } catch {
          // ignore callback failure
        }
      }

      socket.emit('publicSocketError', {
        code: 'READ_ONLY_PUBLIC_SOCKET',
        message: 'Public spectator connections are read-only.'
      });
      return next(new Error('READ_ONLY_PUBLIC_SOCKET'));
    });

    try {
      const snapshot = await getPublicTournamentSnapshot(socket.tournamentId);
      if (!socket.connected) return;

      socket.emit('liveScreenConfigSync', snapshot.tournament?.liveScreenConfig || sanitizeLiveScreenConfig(null));
      socket.emit('publicAuctionSync', {
        ...snapshot.auctionState,
        biddingPaused: socket.organizerId ? isBiddingPaused(socket.organizerId, socket.tournamentId) : false
      });
      socket.emit('breakDataSnapshotSync', snapshot.breakSnapshot);
    } catch (error) {
      if (error && (error.code === 'PUBLIC_LIVE_DISABLED' || error.code === 'TOURNAMENT_NOT_FOUND')) {
        socket.emit('publicAccessUpdated', {
          tournamentId: socket.tournamentId,
          isPublicLiveEnabled: false
        });
        socket.disconnect(true);
      } else {
        console.warn('[publicSocket] Initial hydration warning:', error?.message || error);
      }
    }
  });

  return publicIo;
};

const emitPublicAudienceUpdate = (io, tournamentId, rawPayload = {}, teamLookupMap = null) => {
  try {
    const publicIo = getPublicNamespace(io);
    if (!publicIo || !tournamentId) return;

    let resolvedLookup = teamLookupMap;
    if (!resolvedLookup && rawPayload && (rawPayload.teamId || rawPayload.biddingTeamId || rawPayload.teamName || rawPayload.biddingTeamName)) {
      resolvedLookup = buildPublicTeamLookup([{
        _id: rawPayload.teamId || rawPayload.biddingTeamId || '',
        teamName: rawPayload.teamName || rawPayload.biddingTeamName || '',
        shortName: rawPayload.shortName || '',
        logoUrl: rawPayload.logoUrl || ''
      }]);
    }

    const sanitizedPayload = sanitizePublicAudiencePayload(
      { ...rawPayload, tournamentId: String(tournamentId) },
      resolvedLookup
    );

    publicIo.to(getPublicTournamentRoom(tournamentId)).emit('updateAudienceScreen', sanitizedPayload);
    forwardToBroadcastRoom(io, tournamentId, 'updateAudienceScreen', sanitizedPayload);
  } catch (error) {
    console.warn('[publicSocket] emitPublicAudienceUpdate failed:', error?.message || error);
  }
};

const emitPublicScreenConfig = (io, tournamentId, config = {}) => {
  try {
    const publicIo = getPublicNamespace(io);
    if (!publicIo || !tournamentId) return;

    const sanitizedConfig = sanitizeLiveScreenConfig(config);
    publicIo.to(getPublicTournamentRoom(tournamentId)).emit('liveScreenConfigUpdate', sanitizedConfig);
  } catch (error) {
    console.warn('[publicSocket] emitPublicScreenConfig failed:', error?.message || error);
  }
};

const emitPublicBiddingState = (io, tournamentId, { biddingActive, biddingPaused, isOperatorOnline } = {}) => {
  try {
    const publicIo = getPublicNamespace(io);
    if (!publicIo || !tournamentId) return;

    const payload = {
      biddingActive: Boolean(biddingActive),
      tournamentId: String(tournamentId)
    };
    if (typeof biddingPaused === 'boolean') {
      payload.biddingPaused = biddingPaused;
    }
    if (typeof isOperatorOnline === 'boolean') {
      payload.isOperatorOnline = isOperatorOnline;
    }

    publicIo.to(getPublicTournamentRoom(tournamentId)).emit('biddingStateUpdate', payload);
    forwardToBroadcastRoom(io, tournamentId, 'biddingStateUpdate', payload);
  } catch (error) {
    console.warn('[publicSocket] emitPublicBiddingState failed:', error?.message || error);
  }
};

const emitPublicBreakSnapshot = async (io, tournamentId) => {
  try {
    const publicIo = getPublicNamespace(io);
    if (!publicIo || !tournamentId) return;

    const hasPublicListeners = getActivePublicRoomSize(io, tournamentId) > 0;
    const hasBroadcastListeners = getActiveBroadcastRoomSize(io, tournamentId) > 0;
    if (!hasPublicListeners && !hasBroadcastListeners) return;

    let snapshot = null;
    let publicDisabled = false;
    try {
      snapshot = await getPublicTournamentSnapshot(tournamentId, { bypassCache: true });
    } catch (err) {
      if (err && err.code === 'PUBLIC_LIVE_DISABLED' && hasBroadcastListeners) {
        publicDisabled = true;
        snapshot = await buildPublicSnapshotFromDb(tournamentId, { ignorePublicDisabled: true });
      } else {
        throw err;
      }
    }
    if (!snapshot?.breakSnapshot) return;

    if (hasPublicListeners && !publicDisabled) {
      publicIo.to(getPublicTournamentRoom(tournamentId)).emit('breakDataSnapshotUpdate', snapshot.breakSnapshot);
    }

    if (hasBroadcastListeners) {
      forwardToBroadcastRoom(io, tournamentId, 'breakDataSnapshotUpdate', snapshot.breakSnapshot);
      forwardToBroadcastRoom(io, tournamentId, 'broadcastStatsSync', {
        broadcastStats: computeBroadcastPoolStats({
          players: snapshot.players,
          teams: snapshot.teams,
          breakSnapshot: snapshot.breakSnapshot
        }),
        broadcastTeams: computeBroadcastTeamRows({
          teams: snapshot.teams,
          breakSnapshot: snapshot.breakSnapshot
        })
      });
    }
  } catch (error) {
    if (error && ['PUBLIC_LIVE_DISABLED', 'TOURNAMENT_NOT_FOUND', 'INVALID_TOURNAMENT_ID'].includes(error.code)) {
      return;
    }
    console.warn('[publicSocket] emitPublicBreakSnapshot failed:', error?.message || error);
  }
};

const emitPublicCatalogRefresh = (io, tournamentId, reason = 'updated') => {
  try {
    const publicIo = getPublicNamespace(io);
    if (!publicIo || !tournamentId) return;
    const hasPublicListeners = getActivePublicRoomSize(io, tournamentId) > 0;
    const hasBroadcastListeners = getActiveBroadcastRoomSize(io, tournamentId) > 0;
    if (!hasPublicListeners && !hasBroadcastListeners) return;

    const key = String(tournamentId);
    pendingCatalogReasons.set(key, reason);

    if (pendingCatalogTimers.has(key)) {
      return;
    }

    const timer = setTimeout(() => {
      pendingCatalogTimers.delete(key);
      const latestReason = pendingCatalogReasons.get(key) || 'updated';
      pendingCatalogReasons.delete(key);

      const payload = {
        tournamentId: key,
        reason: latestReason,
        serverTimestamp: Date.now()
      };
      if (getActivePublicRoomSize(io, key) > 0) {
        publicIo.to(getPublicTournamentRoom(key)).emit('publicCatalogRefresh', payload);
      }
      if (getActiveBroadcastRoomSize(io, key) > 0) {
        forwardToBroadcastRoom(io, key, 'publicCatalogRefresh', payload);
      }
    }, CATALOG_REFRESH_DEBOUNCE_MS);

    if (typeof timer.unref === 'function') {
      timer.unref();
    }
    pendingCatalogTimers.set(key, timer);
  } catch (error) {
    console.warn('[publicSocket] emitPublicCatalogRefresh failed:', error?.message || error);
  }
};

const emitPublicAccessUpdated = async (io, tournamentId, isPublicLiveEnabled) => {
  try {
    const publicIo = getPublicNamespace(io);
    if (!publicIo || !tournamentId) return;

    const key = String(tournamentId);
    const room = getPublicTournamentRoom(key);
    const enabled = Boolean(isPublicLiveEnabled);

    publicIo.to(room).emit('publicAccessUpdated', {
      tournamentId: key,
      isPublicLiveEnabled: enabled
    });

    if (!enabled) {
      const existingTimer = pendingCatalogTimers.get(key);
      if (existingTimer) {
        clearTimeout(existingTimer);
        pendingCatalogTimers.delete(key);
        pendingCatalogReasons.delete(key);
      }

      const activeSockets = await publicIo.in(room).fetchSockets();
      for (const clientSocket of activeSockets) {
        clientSocket.disconnect(true);
      }
    }
  } catch (error) {
    console.warn('[publicSocket] emitPublicAccessUpdated failed:', error?.message || error);
  }
};

module.exports = {
  PUBLIC_NAMESPACE,
  getPublicTournamentRoom,
  clearPublicBroadcastTimers,
  initPublicSockets,
  emitPublicAudienceUpdate,
  emitPublicScreenConfig,
  emitPublicBiddingState,
  emitPublicBreakSnapshot,
  emitPublicCatalogRefresh,
  emitPublicAccessUpdated
};
