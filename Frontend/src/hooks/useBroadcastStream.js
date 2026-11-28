import { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { publicApiRequest, getSocketBaseUrl } from '../utils/apiClient';
import {
  EMPTY_BREAK_SNAPSHOT,
  isValidTournamentId,
  deriveAuctionSnapshotState,
  normalizeBreakSnapshot
} from '../utils/publicAuctionStreamState';
import {
  DEFAULT_BROADCAST_CONFIG,
  normalizeBroadcastConfig,
  shouldApplyBroadcastConfigVersion,
  mapBroadcastStreamError,
  computeBroadcastPoolStats,
  computeBroadcastTeamRows,
  applyBroadcastAudienceEvent,
  applyBroadcastBiddingEvent
} from '../components/broadcast/broadcastViewModel';

const TERMINAL_CODES = new Set([
  'INVALID_TOURNAMENT_ID',
  'TOURNAMENT_NOT_FOUND',
  'BROADCAST_DISABLED',
  'INVALID_STREAM_TOKEN',
  'PLAN_FEATURE_DISABLED'
]);

const EMPTY_STATS = { total: 0, iconRetained: 0, sold: 0, unsold: 0, available: 0, toPurchase: 0 };

const createInitialState = () => ({
  loadedKey: '',
  isFetching: false,
  errorCode: null,
  errorMessage: '',
  tournament: null,
  teams: [],
  players: [],
  currentPlayer: null,
  liveBid: 0,
  liveTeam: '',
  liveTeamData: null,
  playerStatus: 'bidding',
  isAwaitingTeam: false,
  biddingActive: false,
  biddingPaused: false,
  isOperatorOnline: false,
  broadcastConfig: { ...DEFAULT_BROADCAST_CONFIG },
  sponsors: [],
  broadcastStats: { ...EMPTY_STATS },
  broadcastTeams: [],
  breakSnapshot: { ...EMPTY_BREAK_SNAPSHOT }
});

export function useBroadcastStream(tournamentId, streamToken) {
  const normalizedId = String(tournamentId || '').trim();
  const normalizedToken = String(streamToken || '').trim();
  const validParams = isValidTournamentId(normalizedId) && Boolean(normalizedToken);
  const streamKey = `${normalizedId}:${normalizedToken}`;

  const [state, setState] = useState(createInitialState);
  const [connectionStatus, setConnectionStatus] = useState('connecting');

  const lastAuctionVersionRef = useRef(0);
  const lastConfigVersionRef = useRef(0);
  const catalogRefreshTimerRef = useRef(null);
  const isMountedRef = useRef(true);
  const hasConnectedOnceRef = useRef(false);
  const hasHydratedRef = useRef(false);
  const initialFetchFailedRef = useRef(false);
  const isFetchingRef = useRef(false);
  const pendingConnectRefreshRef = useRef(false);

  const clearCatalogTimer = useCallback(() => {
    if (catalogRefreshTimerRef.current) {
      clearTimeout(catalogRefreshTimerRef.current);
      catalogRefreshTimerRef.current = null;
    }
  }, []);

  const applyBroadcastSnapshot = useCallback((snapshot, targetKey) => {
    if (!snapshot || !isMountedRef.current) return;

    hasHydratedRef.current = true;
    initialFetchFailedRef.current = false;
    pendingConnectRefreshRef.current = false;

    const incomingAuctionVer = Number(snapshot.auctionState?.version || 0);
    const shouldUpdateAuction =
      incomingAuctionVer === 0 || incomingAuctionVer >= lastAuctionVersionRef.current;
    if (incomingAuctionVer > 0 && incomingAuctionVer >= lastAuctionVersionRef.current) {
      lastAuctionVersionRef.current = incomingAuctionVer;
    }

    const incomingCfg = snapshot.broadcastConfig;
    const incomingCfgVer = Number(incomingCfg?.version || 0);
    const shouldUpdateConfig =
      Boolean(incomingCfg) &&
      shouldApplyBroadcastConfigVersion(incomingCfgVer, lastConfigVersionRef.current);
    if (shouldUpdateConfig) {
      lastConfigVersionRef.current = incomingCfgVer;
    }

    const nextBreak = normalizeBreakSnapshot(snapshot.breakSnapshot);
    const nextAuction = shouldUpdateAuction ? deriveAuctionSnapshotState(snapshot.auctionState) : null;
    const nextConfig = shouldUpdateConfig ? normalizeBroadcastConfig(incomingCfg) : null;

    setState((prev) => {
      const isSameStream = prev.loadedKey === targetKey;
      const nextTeams = Array.isArray(snapshot.teams) ? snapshot.teams : (isSameStream ? prev.teams : []);
      const nextPlayers = Array.isArray(snapshot.players) ? snapshot.players : (isSameStream ? prev.players : []);
      const resolvedAuction = nextAuction || (isSameStream ? {} : deriveAuctionSnapshotState(null));

      return {
        ...prev,
        loadedKey: targetKey,
        isFetching: false,
        errorCode: null,
        errorMessage: '',
        tournament: snapshot.tournament || (isSameStream ? prev.tournament : null),
        teams: nextTeams,
        players: nextPlayers,
        breakSnapshot: nextBreak,
        ...resolvedAuction,
        broadcastConfig: nextConfig || (isSameStream ? prev.broadcastConfig : { ...DEFAULT_BROADCAST_CONFIG }),
        sponsors: Array.isArray(snapshot.sponsors) ? snapshot.sponsors : (isSameStream ? prev.sponsors : []),
        broadcastStats: snapshot.broadcastStats || computeBroadcastPoolStats({ players: nextPlayers, teams: nextTeams, breakSnapshot: nextBreak }),
        broadcastTeams: Array.isArray(snapshot.broadcastTeams)
          ? snapshot.broadcastTeams
          : computeBroadcastTeamRows({ teams: nextTeams, breakSnapshot: nextBreak })
      };
    });
  }, []);

  const fetchSnapshot = useCallback(async ({ silent = false } = {}) => {
    if (!validParams) return;
    isFetchingRef.current = true;
    let shouldRetryAfterConnect = false;

    if (!silent) {
      setState((prev) => ({
        ...prev,
        isFetching: true,
        errorCode: prev.loadedKey === streamKey ? prev.errorCode : null,
        errorMessage: prev.loadedKey === streamKey ? prev.errorMessage : ''
      }));
    }

    try {
      const res = await publicApiRequest({
        method: 'get',
        path: `/api/public/broadcast/${encodeURIComponent(normalizedId)}/snapshot`,
        params: { token: normalizedToken }
      });
      const snapshot = res?.data?.data;
      if (!isMountedRef.current || !snapshot) return;
      applyBroadcastSnapshot(snapshot, streamKey);
    } catch (error) {
      if (!isMountedRef.current) return;
      if (!hasHydratedRef.current) {
        initialFetchFailedRef.current = true;
      }
      if (pendingConnectRefreshRef.current) {
        pendingConnectRefreshRef.current = false;
        shouldRetryAfterConnect = true;
      }
      const mapped = mapBroadcastStreamError(error);
      setState((prev) => {
        const hasLoadedData = prev.loadedKey === streamKey && Boolean(prev.tournament);
        if (hasLoadedData && !TERMINAL_CODES.has(mapped.code)) {
          return { ...prev, isFetching: false };
        }
        return { ...prev, loadedKey: streamKey, isFetching: false, errorCode: mapped.code, errorMessage: mapped.message };
      });
    } finally {
      isFetchingRef.current = false;
    }

    if (shouldRetryAfterConnect && isMountedRef.current) {
      fetchSnapshot({ silent: true });
    }
  }, [validParams, streamKey, normalizedId, normalizedToken, applyBroadcastSnapshot]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    clearCatalogTimer();
    lastAuctionVersionRef.current = 0;
    lastConfigVersionRef.current = 0;
    hasConnectedOnceRef.current = false;
    hasHydratedRef.current = false;
    initialFetchFailedRef.current = false;
    isFetchingRef.current = false;
    pendingConnectRefreshRef.current = false;
    if (!validParams) return undefined;

    const socket = io(`${getSocketBaseUrl()}/broadcast`, {
      auth: { tournamentId: normalizedId, token: normalizedToken },
      reconnection: true,
      reconnectionDelay: 1200,
      reconnectionDelayMax: 8000
    });

    const initialTimer = setTimeout(() => fetchSnapshot({ silent: false }), 0);

    socket.on('connect', () => {
      if (!isMountedRef.current) return;
      const wasConnectedOnce = hasConnectedOnceRef.current;
      hasConnectedOnceRef.current = true;
      setConnectionStatus('connected');

      if (isFetchingRef.current && !hasHydratedRef.current) {
        pendingConnectRefreshRef.current = true;
      } else if (wasConnectedOnce || initialFetchFailedRef.current || !hasHydratedRef.current) {
        fetchSnapshot({ silent: true });
      }
    });

    socket.on('disconnect', () => {
      if (!isMountedRef.current) return;
      setConnectionStatus((prev) => (prev === 'blocked' ? 'blocked' : 'reconnecting'));
    });

    socket.on('connect_error', (err) => {
      if (!isMountedRef.current) return;
      const errCode = String(err?.message || '').trim();
      if (TERMINAL_CODES.has(errCode)) {
        const mapped = mapBroadcastStreamError(err);
        setConnectionStatus('blocked');
        setState((prev) => ({ ...prev, loadedKey: streamKey, isFetching: false, errorCode: mapped.code, errorMessage: mapped.message }));
      } else {
        setConnectionStatus('reconnecting');
      }
    });

    const handleConfig = (cfg) => {
      if (!cfg || !isMountedRef.current) return;
      const ver = Number(cfg.version || 0);
      if (!shouldApplyBroadcastConfigVersion(ver, lastConfigVersionRef.current)) return;
      lastConfigVersionRef.current = ver;
      setState((prev) => ({ ...prev, broadcastConfig: normalizeBroadcastConfig(cfg) }));
    };

    const handleSponsors = (sponsors) => {
      if (Array.isArray(sponsors) && isMountedRef.current) {
        setState((prev) => ({ ...prev, sponsors }));
      }
    };

    const handleBreakSnapshot = (snapshot) => {
      if (!snapshot || !isMountedRef.current) return;
      const normalized = normalizeBreakSnapshot(snapshot);
      setState((prev) => {
        const nextTeams = normalized.teams.length > 0 ? normalized.teams : prev.teams;
        return {
          ...prev,
          teams: nextTeams,
          breakSnapshot: normalized,
          broadcastStats: computeBroadcastPoolStats({ players: prev.players, teams: nextTeams, breakSnapshot: normalized }),
          broadcastTeams: computeBroadcastTeamRows({ teams: nextTeams, breakSnapshot: normalized })
        };
      });
    };

    socket.on('broadcastConfigSync', handleConfig);
    socket.on('broadcastConfigUpdate', handleConfig);
    socket.on('broadcastSponsorsSync', handleSponsors);
    socket.on('broadcastSponsorsUpdate', handleSponsors);
    socket.on('breakDataSnapshotSync', handleBreakSnapshot);
    socket.on('breakDataSnapshotUpdate', handleBreakSnapshot);

    socket.on('broadcastStatsSync', (payload) => {
      if (!payload || !isMountedRef.current) return;
      setState((prev) => ({
        ...prev,
        ...(payload.broadcastStats ? { broadcastStats: payload.broadcastStats } : {}),
        ...(Array.isArray(payload.broadcastTeams) ? { broadcastTeams: payload.broadcastTeams } : {})
      }));
    });

    socket.on('publicAuctionSync', (auctionState) => {
      if (!auctionState || !isMountedRef.current) return;
      const ver = Number(auctionState.version || 0);
      if (ver > 0 && ver < lastAuctionVersionRef.current) return;
      if (ver > 0) lastAuctionVersionRef.current = ver;
      setState((prev) => ({ ...prev, ...deriveAuctionSnapshotState(auctionState) }));
    });

    socket.on('updateAudienceScreen', (data) => {
      if (!data || !isMountedRef.current) return;
      if (data.tournamentId && String(data.tournamentId) !== normalizedId) return;
      const ver = Number(data.version);
      if (Number.isFinite(ver) && ver > 0) {
        if (ver <= lastAuctionVersionRef.current) return;
        lastAuctionVersionRef.current = ver;
      }
      setState((prev) => applyBroadcastAudienceEvent(prev, data));
    });

    socket.on('biddingStateUpdate', (data) => {
      if (!data || !isMountedRef.current) return;
      if (data.tournamentId && String(data.tournamentId) !== normalizedId) return;
      setState((prev) => applyBroadcastBiddingEvent(prev, data));
    });

    socket.on('publicCatalogRefresh', () => {
      if (!isMountedRef.current) return;
      clearCatalogTimer();
      catalogRefreshTimerRef.current = setTimeout(() => fetchSnapshot({ silent: true }), 150 + Math.floor(Math.random() * 450));
    });

    socket.on('broadcastAccessUpdated', (data) => {
      if (!data || !isMountedRef.current) return;
      if (data.tournamentId && String(data.tournamentId) !== normalizedId) return;
      const reason = String(data.reason || '');
      if (data.isBroadcastEnabled === false || reason === 'TOKEN_REVOKED' || reason === 'PLAN_FEATURE_DISABLED') {
        clearCatalogTimer();
        setConnectionStatus('blocked');
        const code = reason === 'TOKEN_REVOKED'
          ? 'INVALID_STREAM_TOKEN'
          : (reason === 'PLAN_FEATURE_DISABLED' ? 'PLAN_FEATURE_DISABLED' : 'BROADCAST_DISABLED');
        const mapped = mapBroadcastStreamError({ message: code });
        setState((prev) => ({ ...prev, loadedKey: streamKey, isFetching: false, errorCode: mapped.code, errorMessage: mapped.message }));
      }
    });

    return () => {
      clearTimeout(initialTimer);
      clearCatalogTimer();
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [validParams, streamKey, normalizedId, normalizedToken, fetchSnapshot, clearCatalogTimer]);

  if (!validParams) {
    const code = !isValidTournamentId(normalizedId) ? 'INVALID_TOURNAMENT_ID' : 'INVALID_STREAM_TOKEN';
    const mapped = mapBroadcastStreamError({ message: code });
    return {
      ...createInitialState(),
      loading: false,
      errorCode: mapped.code,
      errorMessage: mapped.message,
      connectionStatus: 'blocked'
    };
  }

  const awaitingInitial = state.loadedKey !== streamKey;
  return {
    loading: awaitingInitial || (state.isFetching && !state.tournament && !state.errorCode),
    errorCode: awaitingInitial ? null : state.errorCode,
    errorMessage: awaitingInitial ? '' : state.errorMessage,
    connectionStatus,
    tournament: awaitingInitial ? null : state.tournament,
    teams: awaitingInitial ? [] : state.teams,
    players: awaitingInitial ? [] : state.players,
    currentPlayer: awaitingInitial ? null : state.currentPlayer,
    liveBid: awaitingInitial ? 0 : state.liveBid,
    liveTeam: awaitingInitial ? '' : state.liveTeam,
    liveTeamData: awaitingInitial ? null : state.liveTeamData,
    playerStatus: awaitingInitial ? 'bidding' : state.playerStatus,
    isAwaitingTeam: awaitingInitial ? false : state.isAwaitingTeam,
    biddingActive: awaitingInitial ? false : state.biddingActive,
    biddingPaused: awaitingInitial ? false : state.biddingPaused,
    isOperatorOnline: awaitingInitial ? false : state.isOperatorOnline,
    broadcastConfig: awaitingInitial ? { ...DEFAULT_BROADCAST_CONFIG } : state.broadcastConfig,
    sponsors: awaitingInitial ? [] : state.sponsors,
    broadcastStats: awaitingInitial ? { ...EMPTY_STATS } : state.broadcastStats,
    broadcastTeams: awaitingInitial ? [] : state.broadcastTeams,
    breakSnapshot: awaitingInitial ? { ...EMPTY_BREAK_SNAPSHOT } : state.breakSnapshot
  };
}
