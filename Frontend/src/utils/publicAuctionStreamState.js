export const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

export const DEFAULT_SCREEN_CONFIG = {
  displayMode: 'night',
  layout: 'classic',
  photoSize: 'medium',
  screenView: 'live',
  breakView: 'teams-dashboard',
  selectedSquadTeam: '',
  version: 0
};

export const EMPTY_SUMMARY = {
  totalTeams: 0,
  soldPlayers: 0,
  unsoldPlayers: 0,
  readyForAuction: 0,
  totalSoldValue: 0,
  totalLeaguePurse: 0,
  totalRemainingPurse: 0,
  avgPlayerPrice: 0,
  highestBid: null,
  topSpendingTeam: null
};

export const EMPTY_BREAK_SNAPSHOT = {
  teams: [],
  soldPlayers: [],
  squadsByTeam: {},
  summary: EMPTY_SUMMARY,
  topBiddings: []
};

export const isValidTournamentId = (tournamentId) =>
  OBJECT_ID_PATTERN.test(String(tournamentId || '').trim());

export const normalizeSelectedSquadTeam = (value) => {
  if (!value) return '';
  if (typeof value === 'object') return String(value._id || '');
  return String(value);
};

export const normalizeScreenConfig = (config) => ({
  displayMode: config?.displayMode || 'night',
  layout: config?.layout || 'classic',
  photoSize: config?.photoSize || 'medium',
  screenView: config?.screenView === 'break' ? 'break' : 'live',
  breakView: config?.breakView || 'teams-dashboard',
  selectedSquadTeam: normalizeSelectedSquadTeam(config?.selectedSquadTeam),
  version: Number(config?.version || 0)
});

export const shouldApplyConfigVersion = (incomingVersion, lastVersion) => {
  const nextVer = Number(incomingVersion || 0);
  const currentVer = Number(lastVersion || 0);
  return nextVer >= currentVer;
};

export const deriveAuctionSnapshotState = (data) => {
  if (!data || data.status === 'idle' || !data.activePlayer) {
    return {
      currentPlayer: null,
      liveBid: 0,
      liveTeam: '',
      liveTeamData: null,
      isAwaitingTeam: false,
      playerStatus: 'bidding',
      biddingActive: Boolean(data?.biddingActive)
    };
  }

  const nextBid = Number(data.currentBid || 0);
  const basePrice = Number(data.activePlayer?.basePrice || 0);
  const isAwaiting = data.isAwaitingTeam !== undefined
    ? Boolean(data.isAwaitingTeam)
    : Boolean(!data.highestBidder && nextBid > basePrice);
  const nextStatus = data.status || 'bidding';
  const hasWinner = Boolean(data.highestBidder && !isAwaiting && nextStatus !== 'unsold');

  return {
    currentPlayer: data.activePlayer,
    liveBid: nextBid,
    liveTeam: hasWinner ? (data.highestBidder.teamName || '') : '',
    liveTeamData: hasWinner
      ? {
          _id: data.highestBidder._id,
          teamName: data.highestBidder.teamName,
          shortName: data.highestBidder.shortName,
          logoUrl: data.highestBidder.logoUrl || data.highestBidder.logo || ''
        }
      : null,
    isAwaitingTeam: isAwaiting,
    playerStatus: nextStatus,
    biddingActive: Boolean(data.biddingActive)
  };
};

export const deriveAudienceUpdateState = (data, prevPlayer = null) => {
  const nextStatus = data?.status || data?.playerStatus || 'bidding';
  if (nextStatus === 'idle') {
    return {
      currentPlayer: null,
      liveBid: 0,
      liveTeam: '',
      liveTeamData: null,
      isAwaitingTeam: false,
      playerStatus: 'bidding'
    };
  }

  const nextBidVal = Number(
    data?.bidAmount !== undefined ? data.bidAmount : data?.currentBid || 0
  );
  const nextPlayer = data?.player !== undefined
    ? data.player
    : (data?.currentPlayer !== undefined ? data.currentPlayer : prevPlayer);
  const activeBasePrice = Number(
    data?.player?.basePrice || data?.currentPlayer?.basePrice || prevPlayer?.basePrice || 0
  );
  const resolvedTeamId = data?.teamId || data?.biddingTeamId || '';
  const resolvedTeamName = data?.teamName || data?.biddingTeamName || '';
  const hasTeam = Boolean(resolvedTeamId || resolvedTeamName);
  const isAwaiting = data?.isAwaitingTeam !== undefined
    ? Boolean(data.isAwaitingTeam)
    : Boolean(!hasTeam && nextBidVal > activeBasePrice);
  const showBidder = Boolean(hasTeam && !isAwaiting && nextStatus !== 'unsold');

  return {
    currentPlayer: nextPlayer,
    liveBid: nextBidVal,
    liveTeam: showBidder ? resolvedTeamName : '',
    liveTeamData: showBidder && (resolvedTeamId || data?.logoUrl || resolvedTeamName)
      ? {
          _id: resolvedTeamId,
          teamName: resolvedTeamName,
          shortName: data?.shortName || '',
          logoUrl: data?.logoUrl || ''
        }
      : null,
    isAwaitingTeam: isAwaiting,
    playerStatus: nextStatus
  };
};

export const normalizeBreakSnapshot = (snapshot) => ({
  teams: Array.isArray(snapshot?.teams) ? snapshot.teams : [],
  soldPlayers: Array.isArray(snapshot?.soldPlayers) ? snapshot.soldPlayers : [],
  squadsByTeam: snapshot?.squadsByTeam || {},
  summary: snapshot?.summary || EMPTY_SUMMARY,
  topBiddings: Array.isArray(snapshot?.topBiddings) ? snapshot.topBiddings : []
});

export const mapPublicStreamError = (error) => {
  const status = error?.response?.status;
  const backendCode = String(error?.response?.data?.code || error?.message || '').trim();
  const backendMsg = error?.response?.data?.message;

  if (status === 400 || backendCode === 'INVALID_TOURNAMENT_ID') {
    return {
      code: 'INVALID_TOURNAMENT_ID',
      message: backendMsg || 'Invalid tournament link.'
    };
  }
  if (status === 403 || backendCode === 'PUBLIC_LIVE_DISABLED') {
    return {
      code: 'PUBLIC_LIVE_DISABLED',
      message: backendMsg || 'Public live viewing is disabled by the tournament organizer.'
    };
  }
  if (status === 404 || backendCode === 'TOURNAMENT_NOT_FOUND') {
    return {
      code: 'TOURNAMENT_NOT_FOUND',
      message: backendMsg || 'Tournament not found.'
    };
  }
  if (status === 429 || backendCode === 'RATE_LIMITED') {
    return {
      code: 'RATE_LIMITED',
      message: backendMsg || 'Too many requests right now. Please retry in a few seconds.'
    };
  }
  return {
    code: 'NETWORK_ERROR',
    message: backendMsg || 'Unable to load the live tournament stream. Please check your connection and retry.'
  };
};
