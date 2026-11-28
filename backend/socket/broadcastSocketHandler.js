const {
  validateBroadcastAccess,
  getBroadcastSnapshot
} = require('../services/broadcastService');
const { isBiddingPaused } = require('../utils/biddingState');
const {
  sanitizeBroadcastConfig,
  sanitizeBroadcastSponsors
} = require('../utils/broadcastStats');

const BROADCAST_NAMESPACE = '/broadcast';

const getBroadcastTournamentRoom = (tournamentId) => `broadcast:tournament:${String(tournamentId)}`;

const getBroadcastNamespace = (io) => {
  if (!io || typeof io.of !== 'function') return null;
  return io.of(BROADCAST_NAMESPACE);
};

const getActiveBroadcastRoomSize = (io, tournamentId) => {
  const broadcastIo = getBroadcastNamespace(io);
  if (!broadcastIo || !tournamentId) return 0;
  const room = getBroadcastTournamentRoom(tournamentId);
  const socketsInRoom = broadcastIo.adapter?.rooms?.get(room);
  return socketsInRoom ? socketsInRoom.size : 0;
};

const forwardToBroadcastRoom = (io, tournamentId, event, payload) => {
  try {
    const broadcastIo = getBroadcastNamespace(io);
    if (!broadcastIo || !tournamentId) return;
    broadcastIo.to(getBroadcastTournamentRoom(tournamentId)).emit(event, payload);
  } catch (error) {
    console.warn(`[broadcastSocket] forward "${event}" failed:`, error?.message || error);
  }
};

const initBroadcastSockets = (io) => {
  const broadcastIo = getBroadcastNamespace(io);
  if (!broadcastIo) return null;

  broadcastIo.use(async (socket, next) => {
    try {
      const tournamentId = String(
        socket.handshake.auth?.tournamentId ||
        socket.handshake.query?.tournamentId ||
        ''
      ).trim();
      const token = String(
        socket.handshake.auth?.token ||
        socket.handshake.query?.token ||
        ''
      ).trim();

      const tournamentDoc = await validateBroadcastAccess(tournamentId, token);
      socket.tournamentId = String(tournamentDoc._id);
      socket.organizerId = tournamentDoc.organizer ? String(tournamentDoc.organizer) : null;
      socket.streamToken = token;
      socket.role = 'BroadcastViewer';
      return next();
    } catch (error) {
      return next(new Error(error?.code || 'BROADCAST_CONNECTION_ERROR'));
    }
  });

  broadcastIo.on('connection', async (socket) => {
    const room = getBroadcastTournamentRoom(socket.tournamentId);
    socket.join(room);

    socket.on('error', () => {});

    // Strict Read-Only Packet Guard: block ALL client-initiated events
    socket.use((packet, next) => {
      const args = Array.isArray(packet) ? packet : [];
      const maybeAck = args.length > 1 ? args[args.length - 1] : null;
      if (typeof maybeAck === 'function') {
        try {
          maybeAck({
            success: false,
            code: 'READ_ONLY_BROADCAST_SOCKET',
            message: 'Broadcast overlay connections are strictly read-only.'
          });
        } catch {
          // ignore ack error
        }
      }

      socket.emit('broadcastSocketError', {
        code: 'READ_ONLY_BROADCAST_SOCKET',
        message: 'Broadcast overlay connections are strictly read-only.'
      });
      return next(new Error('READ_ONLY_BROADCAST_SOCKET'));
    });

    try {
      const snapshot = await getBroadcastSnapshot(socket.tournamentId, socket.streamToken);
      if (!socket.connected) return;

      socket.emit('broadcastConfigSync', snapshot.broadcastConfig || sanitizeBroadcastConfig(null));
      socket.emit('broadcastSponsorsSync', snapshot.sponsors || sanitizeBroadcastSponsors([]));
      socket.emit('publicAuctionSync', {
        ...snapshot.auctionState,
        biddingPaused: socket.organizerId ? isBiddingPaused(socket.organizerId, socket.tournamentId) : false
      });
      socket.emit('breakDataSnapshotSync', snapshot.breakSnapshot);
      socket.emit('broadcastStatsSync', {
        broadcastStats: snapshot.broadcastStats,
        broadcastTeams: snapshot.broadcastTeams
      });
    } catch (error) {
      const terminalCodes = [
        'BROADCAST_DISABLED',
        'INVALID_STREAM_TOKEN',
        'PLAN_FEATURE_DISABLED',
        'TOURNAMENT_NOT_FOUND'
      ];
      if (error && terminalCodes.includes(error.code)) {
        socket.emit('broadcastAccessUpdated', {
          tournamentId: socket.tournamentId,
          isBroadcastEnabled: false,
          reason: error.code
        });
        socket.disconnect(true);
      } else {
        console.warn('[broadcastSocket] Initial hydration warning:', error?.message || error);
      }
    }
  });

  return broadcastIo;
};

const emitBroadcastConfigUpdate = (io, tournamentId, config = {}) => {
  forwardToBroadcastRoom(io, tournamentId, 'broadcastConfigUpdate', sanitizeBroadcastConfig(config));
};

const emitBroadcastSponsorsUpdate = (io, tournamentId, sponsors = []) => {
  const activeSponsors = sanitizeBroadcastSponsors(sponsors, { activeOnly: true });
  forwardToBroadcastRoom(io, tournamentId, 'broadcastSponsorsUpdate', activeSponsors);
};

const emitBroadcastAccessUpdated = async (io, tournamentId, { enabled = false, reason = '' } = {}) => {
  try {
    const broadcastIo = getBroadcastNamespace(io);
    if (!broadcastIo || !tournamentId) return;

    const key = String(tournamentId);
    const room = getBroadcastTournamentRoom(key);
    const shouldDisconnect = !enabled || reason === 'TOKEN_REVOKED' || reason === 'PLAN_FEATURE_DISABLED';

    broadcastIo.to(room).emit('broadcastAccessUpdated', {
      tournamentId: key,
      isBroadcastEnabled: Boolean(enabled),
      reason: reason || (enabled ? 'BROADCAST_ENABLED' : 'BROADCAST_DISABLED')
    });

    if (shouldDisconnect) {
      const activeSockets = await broadcastIo.in(room).fetchSockets();
      for (const clientSocket of activeSockets) {
        clientSocket.disconnect(true);
      }
    }
  } catch (error) {
    console.warn('[broadcastSocket] emitBroadcastAccessUpdated failed:', error?.message || error);
  }
};

module.exports = {
  BROADCAST_NAMESPACE,
  getBroadcastTournamentRoom,
  getBroadcastNamespace,
  getActiveBroadcastRoomSize,
  forwardToBroadcastRoom,
  initBroadcastSockets,
  emitBroadcastConfigUpdate,
  emitBroadcastSponsorsUpdate,
  emitBroadcastAccessUpdated
};
