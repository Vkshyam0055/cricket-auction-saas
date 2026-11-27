import { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { publicApiRequest, getSocketBaseUrl } from '../utils/apiClient';
import {
  DEFAULT_SCREEN_CONFIG,
  EMPTY_BREAK_SNAPSHOT,
  isValidTournamentId,
  normalizeScreenConfig,
  shouldApplyConfigVersion,
  deriveAuctionSnapshotState,
  deriveAudienceUpdateState,
  applySoldPlayerUpdate,
  applyUnsoldPlayerUpdate,
  normalizeBreakSnapshot,
  mapPublicStreamError
} from '../utils/publicAuctionStreamState';

const createEmptyDataState = () => ({
  loadedTournamentId: '',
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
  hasLiveActivityInSession: false,
  screenConfig: { ...DEFAULT_SCREEN_CONFIG },
  breakSnapshot: { ...EMPTY_BREAK_SNAPSHOT },
  lastUpdatedAt: null
});

export function usePublicAuctionStream(tournamentId) {
  const normalizedId = String(tournamentId || '').trim();
  const validId = isValidTournamentId(normalizedId);

  const [streamState, setStreamState] = useState(createEmptyDataState);
  const [connectionStatus, setConnectionStatus] = useState('connecting');

  const lastAuctionVersionRef = useRef(0);
  const lastConfigVersionRef = useRef(0);
  const catalogRefreshTimerRef = useRef(null);
  const isMountedRef = useRef(true);
  const activeSocketRef = useRef(null);
  const hasConnectedOnceRef = useRef(false);

  const clearCatalogTimer = useCallback(() => {
    if (catalogRefreshTimerRef.current) {
      clearTimeout(catalogRefreshTimerRef.current);
      catalogRefreshTimerRef.current = null;
    }
  }, []);

  const applyHubSnapshot = useCallback((snapshot, targetId) => {
    if (!snapshot || !isMountedRef.current) return;

    const incomingAuctionVer = Number(snapshot.auctionState?.version || 0);
    const shouldUpdateAuction =
      incomingAuctionVer === 0 || incomingAuctionVer >= lastAuctionVersionRef.current;

    if (incomingAuctionVer > 0 && incomingAuctionVer >= lastAuctionVersionRef.current) {
      lastAuctionVersionRef.current = incomingAuctionVer;
    }

    const incomingConfig = snapshot.tournament?.liveScreenConfig;
    const incomingConfigVer = Number(incomingConfig?.version || 0);
    const shouldUpdateConfig =
      Boolean(incomingConfig) && shouldApplyConfigVersion(incomingConfigVer, lastConfigVersionRef.current);

    if (shouldUpdateConfig) {
      lastConfigVersionRef.current = incomingConfigVer;
    }

    const nextBreak = normalizeBreakSnapshot(snapshot.breakSnapshot);
    const nextAuction = shouldUpdateAuction ? deriveAuctionSnapshotState(snapshot.auctionState) : null;
    const nextConfig = shouldUpdateConfig ? normalizeScreenConfig(incomingConfig) : null;

    const hasExplicitPaused = snapshot.auctionState?.biddingPaused !== undefined;

    setStreamState((prev) => {
      const isSameTournament = prev.loadedTournamentId === targetId;
      let resolvedAuction = nextAuction || (isSameTournament ? {} : deriveAuctionSnapshotState(null));
      if (nextAuction && !hasExplicitPaused) {
        const prevPid = prev.currentPlayer?._id || prev.currentPlayer?.id;
        const nextPid = nextAuction.currentPlayer?._id || nextAuction.currentPlayer?.id;
        const shouldPreservePaused = Boolean(
          prev.biddingPaused &&
          !nextAuction.biddingActive &&
          nextAuction.isOperatorOnline &&
          nextAuction.playerStatus === 'bidding' &&
          prevPid &&
          nextPid &&
          String(prevPid) === String(nextPid)
        );
        if (shouldPreservePaused) {
          resolvedAuction = { ...nextAuction, biddingPaused: true };
        }
      }
      return {
        ...prev,
        loadedTournamentId: targetId,
        isFetching: false,
        errorCode: null,
        errorMessage: '',
        tournament: snapshot.tournament || (isSameTournament ? prev.tournament : null),
        teams: Array.isArray(snapshot.teams) ? snapshot.teams : (isSameTournament ? prev.teams : []),
        players: Array.isArray(snapshot.players) ? snapshot.players : (isSameTournament ? prev.players : []),
        breakSnapshot: nextBreak,
        ...resolvedAuction,
        screenConfig: nextConfig || (isSameTournament ? prev.screenConfig : { ...DEFAULT_SCREEN_CONFIG }),
        lastUpdatedAt: snapshot.serverTimestamp || Date.now()
      };
    });
  }, []);

  const fetchHubSnapshot = useCallback(async ({ silent = false } = {}) => {
    if (!validId) return;

    if (!silent) {
      setStreamState((prev) => ({
        ...prev,
        isFetching: true,
        errorCode: prev.loadedTournamentId === normalizedId ? prev.errorCode : null,
        errorMessage: prev.loadedTournamentId === normalizedId ? prev.errorMessage : ''
      }));
    }

    try {
      const res = await publicApiRequest(`/api/public/tournaments/${encodeURIComponent(normalizedId)}/hub`);
      const snapshot = res?.data?.data;
      if (!isMountedRef.current || !snapshot) return;
      applyHubSnapshot(snapshot, normalizedId);
    } catch (error) {
      if (!isMountedRef.current) return;
      const mapped = mapPublicStreamError(error);
      setStreamState((prev) => {
        const hasSameData = prev.loadedTournamentId === normalizedId && Boolean(prev.tournament);
        const isTerminal = ['INVALID_TOURNAMENT_ID', 'TOURNAMENT_NOT_FOUND', 'PUBLIC_LIVE_DISABLED'].includes(mapped.code);
        if (hasSameData && !isTerminal) {
          return { ...prev, isFetching: false };
        }
        return {
          ...prev,
          loadedTournamentId: normalizedId,
          isFetching: false,
          errorCode: mapped.code,
          errorMessage: mapped.message
        };
      });
    }
  }, [validId, normalizedId, applyHubSnapshot]);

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

    if (!validId) {
      return undefined;
    }

    const socket = io(`${getSocketBaseUrl()}/public`, {
      auth: { tournamentId: normalizedId },
      reconnection: true,
      reconnectionDelay: 1200,
      reconnectionDelayMax: 8000
    });
    activeSocketRef.current = socket;

    const initialFetchTimer = setTimeout(() => {
      fetchHubSnapshot({ silent: false });
    }, 0);

    socket.on('connect', () => {
      if (!isMountedRef.current) return;
      setConnectionStatus('connected');
      if (hasConnectedOnceRef.current) {
        fetchHubSnapshot({ silent: true });
      }
      hasConnectedOnceRef.current = true;
    });

    socket.on('disconnect', () => {
      if (!isMountedRef.current) return;
      setConnectionStatus((prev) => (prev === 'blocked' ? 'blocked' : 'reconnecting'));
    });

    socket.on('connect_error', (err) => {
      if (!isMountedRef.current) return;
      const errCode = String(err?.message || '').trim();
      if (['INVALID_TOURNAMENT_ID', 'TOURNAMENT_NOT_FOUND', 'PUBLIC_LIVE_DISABLED'].includes(errCode)) {
        const mapped = mapPublicStreamError(err);
        setConnectionStatus('blocked');
        setStreamState((prev) => ({
          ...prev,
          loadedTournamentId: normalizedId,
          isFetching: false,
          errorCode: mapped.code,
          errorMessage: mapped.message
        }));
      } else {
        setConnectionStatus('reconnecting');
      }
    });

    const handleScreenConfig = (config) => {
      if (!config || !isMountedRef.current) return;
      const incomingVersion = Number(config.version || 0);
      if (!shouldApplyConfigVersion(incomingVersion, lastConfigVersionRef.current)) return;
      lastConfigVersionRef.current = incomingVersion;
      setStreamState((prev) => ({
        ...prev,
        screenConfig: normalizeScreenConfig(config),
        lastUpdatedAt: Date.now()
      }));
    };

    socket.on('liveScreenConfigSync', handleScreenConfig);
    socket.on('liveScreenConfigUpdate', handleScreenConfig);

    socket.on('publicAuctionSync', (auctionState) => {
      if (!auctionState || !isMountedRef.current) return;
      const incomingVersion = Number(auctionState.version || 0);
      if (incomingVersion > 0 && incomingVersion < lastAuctionVersionRef.current) return;
      if (incomingVersion > 0) lastAuctionVersionRef.current = incomingVersion;

      const derived = deriveAuctionSnapshotState(auctionState);
      setStreamState((prev) => ({
        ...prev,
        ...derived,
        lastUpdatedAt: Date.now()
      }));
    });

    socket.on('updateAudienceScreen', (data) => {
      if (!data || !isMountedRef.current) return;
      if (data.tournamentId && String(data.tournamentId) !== normalizedId) return;

      const incomingVersion = Number(data.version);
      if (Number.isFinite(incomingVersion) && incomingVersion > 0) {
        if (incomingVersion <= lastAuctionVersionRef.current) return;
        lastAuctionVersionRef.current = incomingVersion;
      }

      const nextStatus = data.status || data.playerStatus || 'bidding';
      setStreamState((prev) => ({
        ...prev,
        ...deriveAudienceUpdateState(data, prev.currentPlayer),
        players: nextStatus === 'sold'
          ? applySoldPlayerUpdate(prev.players, data)
          : (nextStatus === 'unsold' ? applyUnsoldPlayerUpdate(prev.players, data) : prev.players),
        biddingActive: data.biddingActive !== undefined ? Boolean(data.biddingActive) : prev.biddingActive,
        biddingPaused: data.biddingPaused !== undefined
          ? Boolean(data.biddingPaused)
          : (data.biddingActive === true || ['sold', 'unsold', 'idle'].includes(nextStatus)
            ? false
            : prev.biddingPaused),
        hasLiveActivityInSession: nextStatus !== 'idle' ? true : prev.hasLiveActivityInSession,
        lastUpdatedAt: Date.now()
      }));
    });

    const handleBreakSnapshot = (snapshot) => {
      if (!snapshot || !isMountedRef.current) return;
      const normalized = normalizeBreakSnapshot(snapshot);
      setStreamState((prev) => ({
        ...prev,
        teams: normalized.teams.length > 0 ? normalized.teams : prev.teams,
        breakSnapshot: normalized,
        lastUpdatedAt: Date.now()
      }));
    };

    socket.on('breakDataSnapshotSync', handleBreakSnapshot);
    socket.on('breakDataSnapshotUpdate', handleBreakSnapshot);

    socket.on('biddingStateUpdate', (data) => {
      if (!data || !isMountedRef.current) return;
      if (data.tournamentId && String(data.tournamentId) !== normalizedId) return;
      setStreamState((prev) => {
        const nextBiddingActive = typeof data.biddingActive === 'boolean' ? data.biddingActive : prev.biddingActive;
        const nextOperatorOnline = typeof data.isOperatorOnline === 'boolean' ? data.isOperatorOnline : prev.isOperatorOnline;
        let nextBiddingPaused = prev.biddingPaused;
        if (typeof data.biddingPaused === 'boolean') {
          nextBiddingPaused = data.biddingPaused;
        } else if (nextOperatorOnline === false || nextBiddingActive) {
          nextBiddingPaused = false;
        } else if (prev.biddingActive && !nextBiddingActive && nextOperatorOnline) {
          nextBiddingPaused = true;
        }
        const nextHasActivity =
          data.isOperatorOnline === false && !nextBiddingActive
            ? false
            : prev.hasLiveActivityInSession;
        return {
          ...prev,
          biddingActive: nextBiddingActive,
          biddingPaused: nextBiddingPaused,
          isOperatorOnline: nextOperatorOnline,
          hasLiveActivityInSession: nextHasActivity
        };
      });
    });

    socket.on('publicCatalogRefresh', () => {
      if (!isMountedRef.current) return;
      clearCatalogTimer();
      const jitterMs = 150 + Math.floor(Math.random() * 450);
      catalogRefreshTimerRef.current = setTimeout(() => {
        fetchHubSnapshot({ silent: true });
      }, jitterMs);
    });

    socket.on('publicAccessUpdated', (data) => {
      if (!data || !isMountedRef.current) return;
      if (data.tournamentId && String(data.tournamentId) !== normalizedId) return;
      if (data.isPublicLiveEnabled === false) {
        clearCatalogTimer();
        setConnectionStatus('blocked');
        setStreamState((prev) => ({
          ...prev,
          loadedTournamentId: normalizedId,
          isFetching: false,
          errorCode: 'PUBLIC_LIVE_DISABLED',
          errorMessage: 'Public live viewing is disabled by the tournament organizer.'
        }));
      } else {
        setConnectionStatus('connecting');
        fetchHubSnapshot({ silent: false });
      }
    });

    return () => {
      clearTimeout(initialFetchTimer);
      clearCatalogTimer();
      socket.removeAllListeners();
      socket.disconnect();
      if (activeSocketRef.current === socket) {
        activeSocketRef.current = null;
      }
    };
  }, [validId, normalizedId, fetchHubSnapshot, clearCatalogTimer]);

  if (!validId) {
    return {
      loading: false,
      errorCode: 'INVALID_TOURNAMENT_ID',
      errorMessage: 'Invalid tournament link.',
      connectionStatus: 'blocked',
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
      hasLiveActivityInSession: false,
      screenConfig: { ...DEFAULT_SCREEN_CONFIG },
      breakSnapshot: { ...EMPTY_BREAK_SNAPSHOT },
      lastUpdatedAt: null,
      refresh: () => {}
    };
  }

  const awaitingInitialTournament = streamState.loadedTournamentId !== normalizedId;

  return {
    loading: awaitingInitialTournament || (streamState.isFetching && !streamState.tournament && !streamState.errorCode),
    errorCode: awaitingInitialTournament ? null : streamState.errorCode,
    errorMessage: awaitingInitialTournament ? '' : streamState.errorMessage,
    connectionStatus,
    tournament: awaitingInitialTournament ? null : streamState.tournament,
    teams: awaitingInitialTournament ? [] : streamState.teams,
    players: awaitingInitialTournament ? [] : streamState.players,
    currentPlayer: awaitingInitialTournament ? null : streamState.currentPlayer,
    liveBid: awaitingInitialTournament ? 0 : streamState.liveBid,
    liveTeam: awaitingInitialTournament ? '' : streamState.liveTeam,
    liveTeamData: awaitingInitialTournament ? null : streamState.liveTeamData,
    playerStatus: awaitingInitialTournament ? 'bidding' : streamState.playerStatus,
    isAwaitingTeam: awaitingInitialTournament ? false : streamState.isAwaitingTeam,
    biddingActive: awaitingInitialTournament ? false : streamState.biddingActive,
    biddingPaused: awaitingInitialTournament ? false : streamState.biddingPaused,
    isOperatorOnline: awaitingInitialTournament ? false : streamState.isOperatorOnline,
    hasLiveActivityInSession: awaitingInitialTournament ? false : streamState.hasLiveActivityInSession,
    screenConfig: awaitingInitialTournament ? { ...DEFAULT_SCREEN_CONFIG } : streamState.screenConfig,
    breakSnapshot: awaitingInitialTournament ? { ...EMPTY_BREAK_SNAPSHOT } : streamState.breakSnapshot,
    lastUpdatedAt: awaitingInitialTournament ? null : streamState.lastUpdatedAt,
    refresh: () => fetchHubSnapshot({ silent: false })
  };
}
