const SANITIZED_PUBLIC_PLAYER = Symbol('SANITIZED_PUBLIC_PLAYER');

const DEFAULT_LIVE_SCREEN_CONFIG = {
  displayMode: 'night',
  layout: 'classic',
  photoSize: 'medium',
  screenView: 'live',
  breakView: 'teams-dashboard',
  selectedSquadTeam: '',
  version: 0,
  updatedAtMs: 0
};

const safeString = (value, fallback = '') => {
  if (value === undefined || value === null) return fallback;
  return String(value);
};

const safeNumber = (value, fallback = 0) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
};

const sanitizeLiveScreenConfig = (rawConfig) => {
  const cfg = rawConfig && typeof rawConfig === 'object' ? rawConfig : {};
  return {
    displayMode: ['day', 'night', 'projector'].includes(cfg.displayMode) ? cfg.displayMode : DEFAULT_LIVE_SCREEN_CONFIG.displayMode,
    layout: ['classic', 'split', 'spotlight', 'broadcast'].includes(cfg.layout) ? cfg.layout : DEFAULT_LIVE_SCREEN_CONFIG.layout,
    photoSize: ['small', 'medium', 'large'].includes(cfg.photoSize) ? cfg.photoSize : DEFAULT_LIVE_SCREEN_CONFIG.photoSize,
    screenView: cfg.screenView === 'break' ? 'break' : 'live',
    breakView: ['teams-dashboard', 'squad-list', 'tournament-summary', 'top-biddings'].includes(cfg.breakView)
      ? cfg.breakView
      : DEFAULT_LIVE_SCREEN_CONFIG.breakView,
    selectedSquadTeam: cfg.selectedSquadTeam !== undefined && cfg.selectedSquadTeam !== null
      ? String(cfg.selectedSquadTeam._id || cfg.selectedSquadTeam)
      : '',
    version: safeNumber(cfg.version, 0),
    updatedAtMs: safeNumber(cfg.updatedAtMs, 0)
  };
};

const sanitizePublicTournament = (tournamentDoc) => {
  if (!tournamentDoc || typeof tournamentDoc !== 'object') return null;
  return {
    _id: tournamentDoc._id,
    name: safeString(tournamentDoc.name, ''),
    logoUrl: safeString(tournamentDoc.logoUrl, ''),
    tournamentPoster: safeString(tournamentDoc.tournamentPoster, ''),
    venue: safeString(tournamentDoc.venue, ''),
    teamBudget: safeNumber(tournamentDoc.teamBudget, 50000000),
    minPlayersPerTeam: safeNumber(tournamentDoc.minPlayersPerTeam, 15),
    liveScreenConfig: sanitizeLiveScreenConfig(tournamentDoc.liveScreenConfig),
    isPublicLiveEnabled: tournamentDoc.isPublicLiveEnabled !== false
  };
};

const sanitizePublicTeamRef = (teamDoc) => {
  if (!teamDoc || typeof teamDoc !== 'object') return null;
  return {
    _id: teamDoc._id,
    teamName: safeString(teamDoc.teamName, ''),
    shortName: safeString(teamDoc.shortName, ''),
    logoUrl: safeString(teamDoc.logoUrl || teamDoc.logo, '')
  };
};

const buildPublicTeamLookup = (teams = []) => {
  const byId = new Map();
  const byName = new Map();
  for (const team of teams) {
    const ref = sanitizePublicTeamRef(team);
    if (!ref) continue;
    if (ref._id) byId.set(String(ref._id), ref);
    if (ref.teamName) byName.set(ref.teamName.trim().toLowerCase(), ref);
  }
  return { byId, byName };
};

const resolveTeamRefFromLookup = (teamRef, teamLookupMap) => {
  if (!teamRef || teamRef === 'Unsold') return null;

  const isPlainTeamObj = typeof teamRef === 'object' && teamRef !== null && (teamRef.teamName !== undefined || teamRef._id !== undefined);
  const candidateKey = isPlainTeamObj
    ? (teamRef._id !== undefined && teamRef._id !== null ? String(teamRef._id) : '')
    : String(teamRef).trim();
  const candidateName = isPlainTeamObj && teamRef.teamName
    ? String(teamRef.teamName).trim().toLowerCase()
    : (!isPlainTeamObj ? String(teamRef).trim().toLowerCase() : '');

  if (teamLookupMap instanceof Map) {
    const hit = (candidateKey && teamLookupMap.get(candidateKey)) || (candidateName && teamLookupMap.get(candidateName)) || null;
    if (hit) return sanitizePublicTeamRef(hit);
  } else if (teamLookupMap && (teamLookupMap.byId || teamLookupMap.byName)) {
    const hit = (candidateKey && teamLookupMap.byId?.get(candidateKey)) || (candidateName && teamLookupMap.byName?.get(candidateName)) || null;
    if (hit) return hit;
  }

  if (isPlainTeamObj && teamRef.teamName) {
    return sanitizePublicTeamRef(teamRef);
  }
  return null;
};

const sanitizePublicTeam = (teamDoc, squadCountOverride = undefined) => {
  if (!teamDoc || typeof teamDoc !== 'object') return null;
  const remainingPurse = safeNumber(teamDoc.remainingPurse, 0);
  return {
    _id: teamDoc._id,
    teamName: safeString(teamDoc.teamName, ''),
    shortName: safeString(teamDoc.shortName, ''),
    logoUrl: safeString(teamDoc.logoUrl || teamDoc.logo, ''),
    totalPurse: safeNumber(teamDoc.totalPurse, 0),
    remainingPurse,
    maxBid: safeNumber(teamDoc.maxBid !== undefined ? teamDoc.maxBid : remainingPurse, remainingPurse),
    remainingRequiredPlayers: safeNumber(teamDoc.remainingRequiredPlayers, 0),
    squadCount: safeNumber(squadCountOverride !== undefined ? squadCountOverride : teamDoc.squadCount, 0)
  };
};

const markSanitizedPlayer = (dto) => {
  Object.defineProperty(dto, SANITIZED_PUBLIC_PLAYER, {
    value: true,
    enumerable: false,
    configurable: false
  });
  return dto;
};

const safeIsoTimestamp = (value) => {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
};

const sanitizePublicPlayer = (playerDoc, teamLookupMap = null) => {
  if (!playerDoc || typeof playerDoc !== 'object') return null;
  const isAlreadySanitized = Boolean(playerDoc[SANITIZED_PUBLIC_PLAYER]);
  if (!isAlreadySanitized && String(playerDoc.approvalStatus || '').trim() !== 'Approved') {
    return null;
  }

  const rawAge = playerDoc.age;
  const parsedAge = (rawAge !== undefined && rawAge !== null && rawAge !== '' && Number.isFinite(Number(rawAge)))
    ? Number(rawAge)
    : null;
  const auctionStatus = safeString(playerDoc.auctionStatus, 'ReadyForAuction');
  const rawSoldAt = playerDoc.soldAt
    ? playerDoc.soldAt
    : (!isAlreadySanitized && auctionStatus === 'Sold' && playerDoc.updatedAt ? playerDoc.updatedAt : null);
  const rawUnsoldAt = playerDoc.unsoldAt
    ? playerDoc.unsoldAt
    : (!isAlreadySanitized && auctionStatus === 'Unsold' && playerDoc.updatedAt ? playerDoc.updatedAt : null);

  return markSanitizedPlayer({
    _id: playerDoc._id,
    name: safeString(playerDoc.name, ''),
    age: parsedAge,
    photoUrl: safeString(playerDoc.photoUrl, ''),
    city: safeString(playerDoc.city, ''),
    role: safeString(playerDoc.role, ''),
    category: safeString(playerDoc.category, ''),
    basePrice: safeNumber(playerDoc.basePrice, 0),
    auctionStatus,
    isIcon: Boolean(playerDoc.isIcon),
    soldPrice: safeNumber(playerDoc.soldPrice, 0),
    soldTo: resolveTeamRefFromLookup(playerDoc.soldTo, teamLookupMap),
    soldAt: safeIsoTimestamp(rawSoldAt),
    unsoldAt: safeIsoTimestamp(rawUnsoldAt)
  });
};

const sanitizePublicAuctionState = (
  stateDoc,
  sanitizedPlayer = null,
  sanitizedTeam = null,
  biddingActiveFallback = false,
  isOperatorOnlineFallback = false
) => {
  const biddingActive = Boolean(stateDoc?.biddingActive !== undefined ? stateDoc.biddingActive : biddingActiveFallback);
  const isOperatorOnline = Boolean(
    stateDoc?.isOperatorOnline !== undefined ? stateDoc.isOperatorOnline : isOperatorOnlineFallback
  );
  const biddingPausedField =
    stateDoc?.biddingPaused !== undefined ? { biddingPaused: Boolean(stateDoc.biddingPaused) } : {};
  if (!stateDoc || typeof stateDoc !== 'object' || stateDoc.status === 'idle' || !sanitizedPlayer) {
    return {
      status: 'idle',
      currentBid: 0,
      isAwaitingTeam: false,
      version: safeNumber(stateDoc?.version, 0),
      activePlayer: null,
      highestBidder: null,
      biddingActive,
      ...biddingPausedField,
      isOperatorOnline
    };
  }

  const status = safeString(stateDoc.status, 'bidding');
  const currentBid = safeNumber(stateDoc.currentBid, 0);
  const basePrice = safeNumber(sanitizedPlayer?.basePrice, 0);
  const isAwaitingTeam = status === 'bidding'
    ? Boolean(stateDoc.isAwaitingTeam || (!sanitizedTeam && currentBid > basePrice))
    : false;
  const showTeam = Boolean(sanitizedTeam && !isAwaitingTeam && status !== 'unsold' && status !== 'idle');

  return {
    status,
    currentBid,
    isAwaitingTeam,
    version: safeNumber(stateDoc.version, 0),
    activePlayer: sanitizedPlayer,
    highestBidder: showTeam ? sanitizePublicTeamRef(sanitizedTeam) : null,
    biddingActive,
    ...biddingPausedField,
    isOperatorOnline
  };
};

const sanitizePublicAudiencePayload = (rawPayload = {}, teamLookupMap = null) => {
  const payload = rawPayload && typeof rawPayload === 'object' ? rawPayload : {};
  const rawPlayer = payload.player !== undefined ? payload.player : payload.currentPlayer;
  const sanitizedPlayer = rawPlayer ? sanitizePublicPlayer(rawPlayer, teamLookupMap) : null;

  const rawStatus = safeString(payload.status || payload.playerStatus, 'bidding');
  const effectiveIdle = rawStatus === 'idle' || (rawPlayer != null && !sanitizedPlayer);
  const status = effectiveIdle ? 'idle' : rawStatus;

  const bidAmount = status === 'idle'
    ? 0
    : safeNumber(payload.bidAmount !== undefined ? payload.bidAmount : payload.currentBid, 0);
  const basePrice = safeNumber(sanitizedPlayer?.basePrice, 0);

  const rawTeamRef =
    payload.teamId ||
    payload.biddingTeamId ||
    payload.teamData?._id ||
    payload.teamName ||
    payload.biddingTeamName ||
    payload.teamData?.teamName;
  const lookupTeam = resolveTeamRefFromLookup(rawTeamRef, teamLookupMap);
  const embeddedTeam = payload.teamData && typeof payload.teamData === 'object' ? payload.teamData : null;
  const teamIdVal = lookupTeam?._id || payload.teamId || payload.biddingTeamId || embeddedTeam?._id || '';
  const teamNameVal = lookupTeam?.teamName || payload.teamName || payload.biddingTeamName || embeddedTeam?.teamName || '';
  const shortNameVal = lookupTeam?.shortName || payload.shortName || embeddedTeam?.shortName || '';
  const logoUrlVal = lookupTeam?.logoUrl || payload.logoUrl || embeddedTeam?.logoUrl || embeddedTeam?.logo || '';

  const hasTeam = Boolean(teamIdVal || teamNameVal);
  const isAwaitingTeam = status === 'bidding'
    ? (payload.isAwaitingTeam !== undefined
      ? Boolean(payload.isAwaitingTeam)
      : Boolean(!hasTeam && bidAmount > basePrice))
    : false;
  const showTeam = Boolean(hasTeam && !isAwaitingTeam && status !== 'unsold' && status !== 'idle');
  const sanitizedTeamData = showTeam
    ? sanitizePublicTeamRef(lookupTeam || embeddedTeam || {
      _id: teamIdVal,
      teamName: teamNameVal,
      shortName: shortNameVal,
      logoUrl: logoUrlVal
    })
    : null;

  const effectiveSoldAt = status === 'sold'
    ? (sanitizedPlayer?.soldAt || safeIsoTimestamp(payload.soldAt) || new Date().toISOString())
    : null;
  const effectiveUnsoldAt = status === 'unsold'
    ? (sanitizedPlayer?.unsoldAt || safeIsoTimestamp(payload.unsoldAt) || new Date().toISOString())
    : null;
  const needsTimestampPatch = Boolean(
    sanitizedPlayer &&
    ((status === 'sold' && !sanitizedPlayer.soldAt) || (status === 'unsold' && !sanitizedPlayer.unsoldAt))
  );
  const finalSanitizedPlayer = needsTimestampPatch
    ? markSanitizedPlayer({
        ...sanitizedPlayer,
        ...(effectiveSoldAt ? { soldAt: effectiveSoldAt } : {}),
        ...(effectiveUnsoldAt ? { unsoldAt: effectiveUnsoldAt } : {})
      })
    : sanitizedPlayer;

  return {
    ...(payload.tournamentId ? { tournamentId: String(payload.tournamentId) } : {}),
    bidAmount,
    currentBid: bidAmount,
    teamId: showTeam ? teamIdVal : '',
    biddingTeamId: showTeam ? teamIdVal : '',
    teamName: showTeam ? safeString(teamNameVal, '') : '',
    biddingTeamName: showTeam ? safeString(teamNameVal, '') : '',
    shortName: showTeam ? safeString(shortNameVal, '') : '',
    logoUrl: showTeam ? safeString(logoUrlVal, '') : '',
    ...(payload.teamData !== undefined ? { teamData: sanitizedTeamData } : {}),
    player: status === 'idle' ? null : finalSanitizedPlayer,
    currentPlayer: status === 'idle' ? null : finalSanitizedPlayer,
    status,
    playerStatus: status,
    ...(status === 'sold' && effectiveSoldAt ? { soldAt: effectiveSoldAt } : {}),
    ...(status === 'unsold' && effectiveUnsoldAt ? { unsoldAt: effectiveUnsoldAt } : {}),
    ...(payload.version !== undefined && payload.version !== null ? { version: safeNumber(payload.version, 0) } : {}),
    isAwaitingTeam,
    biddingActive: Boolean(payload.biddingActive),
    ...(payload.biddingPaused !== undefined ? { biddingPaused: Boolean(payload.biddingPaused) } : {})
  };
};

module.exports = {
  DEFAULT_LIVE_SCREEN_CONFIG,
  sanitizeLiveScreenConfig,
  sanitizePublicTournament,
  sanitizePublicTeamRef,
  sanitizePublicTeam,
  sanitizePublicPlayer,
  sanitizePublicAuctionState,
  sanitizePublicAudiencePayload,
  buildPublicTeamLookup
};
