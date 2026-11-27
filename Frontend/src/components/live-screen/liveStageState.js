const IGNORED_CATEGORY_VALUES = new Set(['', 'uncategorized', 'none', 'n/a', 'na', '-']);

export const isPlaceholderPhotoUrl = (url) => {
  const normalized = String(url || '').trim().toLowerCase();
  if (!normalized) return true;
  return normalized.includes('via.placeholder.com');
};

export const getInitialsLabel = (label = '', fallback = 'PL') => {
  const words = String(label || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return fallback;
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
};

export const normalizeDisplayCategory = (category) => {
  const raw = String(category || '').trim();
  if (!raw) return '';
  if (IGNORED_CATEGORY_VALUES.has(raw.toLowerCase())) return '';
  return raw;
};

export const formatPlayerAge = (age) => {
  if (age === null || age === undefined || age === '') return null;
  const numeric = Number(age);
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  const rounded = Math.round(numeric);
  return {
    numeric: rounded,
    label: `${rounded} yrs`,
    shortLabel: `${rounded}y`
  };
};

export const isIconPlayer = (player) => {
  if (!player) return false;
  return Boolean(
    player.isIcon ||
    String(player.auctionStatus || '').trim().toLowerCase() === 'icon'
  );
};

export const isSoldLikePlayer = (player) => {
  if (!player) return false;
  const status = String(player.auctionStatus || '').trim().toLowerCase();
  return status === 'sold' || status === 'icon' || Boolean(player.isIcon);
};

export const getPlayerDisplayMeta = (player) => {
  const name = String(player?.name || 'Unknown Player').trim() || 'Unknown Player';
  const role = String(player?.role || '').trim() || 'Player';
  const city = String(player?.city || '').trim();
  const category = normalizeDisplayCategory(player?.category);
  const age = formatPlayerAge(player?.age);
  const isIcon = isIconPlayer(player);
  const basePrice = Math.max(0, Number(player?.basePrice || 0) || 0);
  const rawPhotoUrl = String(player?.photoUrl || '').trim();
  const photoUrl = isPlaceholderPhotoUrl(rawPhotoUrl) ? '' : rawPhotoUrl;

  return {
    name,
    role,
    city,
    category,
    age,
    isIcon,
    basePrice,
    photoUrl,
    initials: getInitialsLabel(name, 'PL')
  };
};

export const deriveLiveStageState = ({
  currentPlayer = null,
  liveBid = 0,
  liveTeam = '',
  isAwaitingTeam = false,
  biddingActive = false,
  biddingPaused = false,
  playerStatus = 'bidding',
  isOperatorOnline = true
} = {}) => {
  const normalizedStatus = String(playerStatus || 'bidding').trim().toLowerCase();
  const hasPlayer = Boolean(currentPlayer && normalizedStatus !== 'idle');
  const basePrice = hasPlayer ? Math.max(0, Number(currentPlayer.basePrice || 0) || 0) : 0;
  const numericBid = hasPlayer ? Math.max(0, Number(liveBid || 0) || 0) : 0;
  const hasAwaiting = hasPlayer && Boolean(isAwaitingTeam);
  const trimmedTeam = hasPlayer ? String(liveTeam || '').trim() : '';
  const hasClaimedTeam = Boolean(hasPlayer && !hasAwaiting && trimmedTeam && normalizedStatus !== 'unsold');
  const hasBidActivity = Boolean(hasPlayer && (hasClaimedTeam || hasAwaiting || numericBid > basePrice));

  if (!isOperatorOnline) {
    return {
      stagePhase: 'idle',
      normalizedStatus: hasPlayer ? normalizedStatus : 'idle',
      basePrice,
      numericBid,
      hasClaimedTeam,
      hasBidActivity,
      isIntroStage: false,
      isBiddingPausedMidBid: false,
      isOrganizerPausedPreBid: false,
      isOperatorOffline: true,
      standbyReason: 'offline',
      shouldShowLeadingTeam: false,
      shouldShowStandby: true,
      suppressResultOverlay: true
    };
  }

  if (!hasPlayer) {
    return {
      stagePhase: 'idle',
      normalizedStatus: 'idle',
      basePrice: 0,
      numericBid: 0,
      hasClaimedTeam: false,
      hasBidActivity: false,
      isIntroStage: false,
      isBiddingPausedMidBid: false,
      isOrganizerPausedPreBid: false,
      isOperatorOffline: false,
      standbyReason: 'idle',
      shouldShowLeadingTeam: false,
      shouldShowStandby: true,
      suppressResultOverlay: true
    };
  }

  const isActiveFlag = Boolean(biddingActive);
  const isExplicitPause = Boolean(biddingPaused);

  const isOrganizerPausedPreBid = Boolean(
    normalizedStatus === 'bidding' &&
    !isActiveFlag &&
    !hasBidActivity &&
    isExplicitPause
  );

  if (isOrganizerPausedPreBid) {
    return {
      stagePhase: 'paused-standby',
      normalizedStatus,
      basePrice,
      numericBid,
      hasClaimedTeam,
      hasBidActivity,
      isIntroStage: false,
      isBiddingPausedMidBid: false,
      isOrganizerPausedPreBid: true,
      isOperatorOffline: false,
      standbyReason: 'paused',
      shouldShowLeadingTeam: false,
      shouldShowStandby: true,
      suppressResultOverlay: true
    };
  }

  const isIntroStage = Boolean(
    normalizedStatus === 'bidding' &&
    !isActiveFlag &&
    !hasBidActivity
  );

  const isBiddingPausedMidBid = Boolean(
    normalizedStatus === 'bidding' &&
    !isActiveFlag &&
    hasBidActivity
  );

  const shouldShowLeadingTeam = Boolean(
    !hasAwaiting &&
    normalizedStatus !== 'unsold' &&
    trimmedTeam
  );

  let stagePhase = 'active-bidding';
  if (normalizedStatus === 'sold') {
    stagePhase = 'sold';
  } else if (normalizedStatus === 'unsold') {
    stagePhase = 'unsold';
  } else if (isIntroStage) {
    stagePhase = 'intro';
  } else if (isBiddingPausedMidBid) {
    stagePhase = 'paused-mid-bid';
  }

  return {
    stagePhase,
    normalizedStatus,
    basePrice,
    numericBid,
    hasClaimedTeam,
    hasBidActivity,
    isIntroStage,
    isBiddingPausedMidBid,
    isOrganizerPausedPreBid: false,
    isOperatorOffline: false,
    standbyReason: null,
    shouldShowLeadingTeam,
    shouldShowStandby: false,
    suppressResultOverlay: false
  };
};

export const resolveLeadingTeamDisplay = ({
  shouldShowLeadingTeam = false,
  activeBidderTeam = null,
  activeBidderFullName = '',
  activeBidderShortName = '',
  activeBidderLogo = '',
  liveTeam = '',
  breakSnapshot = null,
  tournament = null
} = {}) => {
  if (!shouldShowLeadingTeam) {
    return null;
  }

  const fullName = String(activeBidderFullName || activeBidderTeam?.teamName || liveTeam || '').trim();
  const shortName = String(activeBidderShortName || activeBidderTeam?.shortName || '').trim();
  const logoUrl = String(activeBidderLogo || activeBidderTeam?.logoUrl || activeBidderTeam?.logo || '').trim();
  const remainingPurse = activeBidderTeam?.remainingPurse !== undefined && activeBidderTeam?.remainingPurse !== null
    ? Number(activeBidderTeam.remainingPurse)
    : null;

  const teamIdStr = activeBidderTeam?._id ? String(activeBidderTeam._id) : '';
  const squadsByTeam = breakSnapshot?.squadsByTeam || {};
  const snapshotSquad = (teamIdStr && squadsByTeam[teamIdStr]) || (fullName && squadsByTeam[fullName]) || null;
  const squadCount = Array.isArray(snapshotSquad)
    ? snapshotSquad.length
    : (activeBidderTeam?.squadCount !== undefined && activeBidderTeam?.squadCount !== null
      ? Number(activeBidderTeam.squadCount)
      : null);
  const minSquad = Number(tournament?.minPlayersPerTeam || 15);

  if (!fullName && !shortName && !logoUrl) {
    return null;
  }

  return {
    fullName: fullName || shortName,
    shortName,
    logoUrl,
    remainingPurse: Number.isFinite(remainingPurse) ? remainingPurse : null,
    squadCount: Number.isFinite(squadCount) ? squadCount : null,
    minSquad: Number.isFinite(minSquad) && minSquad > 0 ? minSquad : 15
  };
};

/**
 * Exclude pre-assigned Icon players from auction bidding leaderboards / highest-bid views.
 */
export const getAuctionedSoldPlayers = (players = []) => {
  const list = Array.isArray(players) ? players : [];
  return list.filter((player) => {
    if (!player || isIconPlayer(player)) return false;
    return String(player.auctionStatus || '').trim().toLowerCase() === 'sold';
  });
};

export const sortSoldChronological = (players = []) => {
  const list = Array.isArray(players) ? players : [];
  const indexed = list.map((player, index) => {
    const parsedTime = player?.soldAt ? Date.parse(player.soldAt) : NaN;
    const hasValidTime = Number.isFinite(parsedTime);
    return {
      player,
      index,
      hasValidTime,
      soldTime: hasValidTime ? parsedTime : 0
    };
  });

  indexed.sort((a, b) => {
    if (a.hasValidTime !== b.hasValidTime) {
      return a.hasValidTime ? -1 : 1;
    }
    if (a.hasValidTime && a.soldTime !== b.soldTime) {
      return b.soldTime - a.soldTime;
    }
    if (b.index !== a.index) {
      return b.index - a.index;
    }
    return String(b.player?._id || '').localeCompare(String(a.player?._id || ''));
  });

  return indexed.map((entry) => entry.player);
};

export const getTopAuctionBiddings = (players = [], limit = 10) => {
  const auctioned = getAuctionedSoldPlayers(players);
  return [...auctioned]
    .sort((a, b) => Number(b?.soldPrice || 0) - Number(a?.soldPrice || 0))
    .slice(0, Math.max(0, Number(limit) || 10));
};

export const getHighestAuctionBid = (players = []) =>
  getTopAuctionBiddings(players, 1)[0] || null;

export const getAuctionedAveragePrice = ({ soldPlayers = [], players = [], summary = {} } = {}) => {
  const soldList = Array.isArray(soldPlayers) ? soldPlayers : [];
  const allPlayers = Array.isArray(players) ? players : [];
  const hasRawPlayers = soldList.length > 0 || allPlayers.length > 0;

  if (hasRawPlayers) {
    const rawSource = soldList.length > 0 ? soldList : allPlayers;
    const auctionedPlayers = getAuctionedSoldPlayers(rawSource);
    if (auctionedPlayers.length === 0) {
      return 0;
    }
    const total = auctionedPlayers.reduce((sum, p) => sum + (Number(p?.soldPrice || 0) || 0), 0);
    return Math.round(total / auctionedPlayers.length);
  }

  return Math.max(0, Math.round(Number(summary?.avgPlayerPrice || 0) || 0));
};

export const getAccurateSoldCount = ({ summary = null, soldPlayers = [], players = [] } = {}) => {
  const summaryCount = summary?.soldPlayers;
  if (summaryCount !== undefined && summaryCount !== null && Number.isFinite(Number(summaryCount))) {
    return Math.max(0, Math.round(Number(summaryCount)));
  }
  if (Array.isArray(soldPlayers) && soldPlayers.length > 0) {
    return soldPlayers.length;
  }
  if (Array.isArray(players) && players.length > 0) {
    return players.filter(isSoldLikePlayer).length;
  }
  return 0;
};

export const getAccurateAuctionedSoldCount = ({ soldPlayers = [], players = [] } = {}) => {
  if (Array.isArray(soldPlayers) && soldPlayers.length > 0) {
    return getAuctionedSoldPlayers(soldPlayers).length;
  }
  if (Array.isArray(players) && players.length > 0) {
    return getAuctionedSoldPlayers(players).length;
  }
  return 0;
};

/**
 * Single-section auto-density calculator for Break Views (Teams Dashboard & Squad List).
 * Ensures all items remain in ONE unified table/list that scales cleanly on 16:9 screens.
 */
export const computeSingleSectionDensity = (itemCount = 0, viewType = 'squad-list') => {
  const count = Math.max(0, Number(itemCount) || 0);

  if (viewType === 'teams-dashboard') {
    if (count <= 8) {
      return {
        tier: 'comfortable',
        itemCount: count,
        rowPaddingClass: 'px-4 py-2',
        headerPaddingClass: 'px-4 py-2.5',
        rowGapClass: 'gap-1.5',
        primaryTextClass: 'text-base lg:text-lg 2xl:text-xl font-black',
        secondaryTextClass: 'text-sm lg:text-base font-semibold',
        valueTextClass: 'text-base lg:text-lg 2xl:text-xl font-black tabular-nums',
        headerTextClass: 'text-xs lg:text-sm font-black uppercase tracking-wider',
        avatarSizeClass: 'w-8 h-8 lg:w-9 lg:h-9 2xl:w-10 2xl:h-10',
        badgeClass: 'px-3 py-1 text-xs lg:text-sm font-extrabold leading-none'
      };
    }
    if (count <= 12) {
      return {
        tier: 'balanced',
        itemCount: count,
        rowPaddingClass: 'px-3.5 py-1',
        headerPaddingClass: 'px-3.5 py-1.5',
        rowGapClass: 'gap-1',
        primaryTextClass: 'text-sm lg:text-base 2xl:text-lg font-extrabold leading-tight',
        secondaryTextClass: 'text-xs lg:text-sm font-semibold leading-tight',
        valueTextClass: 'text-sm lg:text-base 2xl:text-lg font-black tabular-nums leading-tight',
        headerTextClass: 'text-xs font-black uppercase tracking-wider',
        avatarSizeClass: 'w-7 h-7 2xl:w-8 2xl:h-8',
        badgeClass: 'px-2.5 py-0.5 text-xs font-bold leading-none'
      };
    }
    if (count <= 16) {
      return {
        tier: 'compact',
        itemCount: count,
        rowPaddingClass: 'px-3 py-0.5',
        headerPaddingClass: 'px-3 py-1.5',
        rowGapClass: 'gap-0.5',
        primaryTextClass: 'text-sm 2xl:text-base font-extrabold leading-tight',
        secondaryTextClass: 'text-xs 2xl:text-sm font-semibold leading-tight',
        valueTextClass: 'text-sm 2xl:text-base font-black tabular-nums leading-tight',
        headerTextClass: 'text-[11px] xl:text-xs font-black uppercase tracking-wider',
        avatarSizeClass: 'w-6 h-6 2xl:w-7 2xl:h-7',
        badgeClass: 'px-2 py-0.5 text-[11px] 2xl:text-xs font-bold leading-none'
      };
    }
    return {
      tier: 'dense',
      itemCount: count,
      rowPaddingClass: 'px-2.5 py-0',
      headerPaddingClass: 'px-2.5 py-1',
      rowGapClass: 'gap-0',
      primaryTextClass: 'text-xs 2xl:text-sm font-extrabold leading-tight',
      secondaryTextClass: 'text-[11px] 2xl:text-xs font-semibold leading-tight',
      valueTextClass: 'text-xs 2xl:text-sm font-black tabular-nums leading-tight',
      headerTextClass: 'text-[11px] font-black uppercase tracking-wider',
      avatarSizeClass: 'w-5 h-5 2xl:w-6 2xl:h-6',
      badgeClass: 'px-2 py-0 text-[11px] font-bold leading-none'
    };
  }

  // Default: 'squad-list' unified single-section roster scaling
  if (count <= 8) {
    return {
      tier: 'comfortable',
      itemCount: count,
      gridColsClass: 'grid-cols-1 md:grid-cols-2',
      rowPaddingClass: 'px-4 py-3',
      headerPaddingClass: 'px-4 py-2.5',
      rowGapClass: 'gap-2.5',
      primaryTextClass: 'text-base lg:text-lg 2xl:text-xl font-black leading-tight',
      secondaryTextClass: 'text-xs lg:text-sm 2xl:text-base font-semibold',
      valueTextClass: 'text-base lg:text-xl 2xl:text-2xl font-black tabular-nums',
      headerTextClass: 'text-xs lg:text-sm font-black uppercase tracking-wider',
      avatarSizeClass: 'w-11 h-11 lg:w-12 lg:h-12',
      badgeClass: 'px-2 py-0.5 text-[11px] font-black'
    };
  }
  if (count <= 13) {
    return {
      tier: 'balanced',
      itemCount: count,
      gridColsClass: 'grid-cols-2 lg:grid-cols-3',
      rowPaddingClass: 'px-3.5 py-2.5',
      headerPaddingClass: 'px-3.5 py-2',
      rowGapClass: 'gap-2',
      primaryTextClass: 'text-sm lg:text-base 2xl:text-lg font-extrabold leading-tight',
      secondaryTextClass: 'text-xs 2xl:text-sm font-semibold',
      valueTextClass: 'text-sm lg:text-base 2xl:text-lg font-black tabular-nums',
      headerTextClass: 'text-xs font-black uppercase tracking-wider',
      avatarSizeClass: 'w-9 h-9 lg:w-10 lg:h-10',
      badgeClass: 'px-2 py-0.5 text-[10px] font-bold'
    };
  }
  if (count <= 18) {
    return {
      tier: 'compact',
      itemCount: count,
      gridColsClass: 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
      rowPaddingClass: 'px-3 py-2',
      headerPaddingClass: 'px-3 py-2',
      rowGapClass: 'gap-1.5',
      primaryTextClass: 'text-sm 2xl:text-base font-extrabold leading-tight',
      secondaryTextClass: 'text-xs font-semibold leading-tight',
      valueTextClass: 'text-sm 2xl:text-base font-black tabular-nums leading-tight',
      headerTextClass: 'text-xs font-black uppercase tracking-wider',
      avatarSizeClass: 'w-8 h-8 2xl:w-9 2xl:h-9',
      badgeClass: 'px-1.5 py-0.5 text-[10px] font-bold'
    };
  }
  return {
    tier: 'dense',
    itemCount: count,
    gridColsClass: 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
    rowPaddingClass: 'px-2.5 py-1.5',
    headerPaddingClass: 'px-3.5 py-2',
    rowGapClass: 'gap-1.5',
    primaryTextClass: 'text-xs 2xl:text-sm font-extrabold leading-snug',
    secondaryTextClass: 'text-[11px] 2xl:text-xs font-semibold leading-tight',
    valueTextClass: 'text-xs 2xl:text-sm font-black tabular-nums leading-tight',
    headerTextClass: 'text-xs font-black uppercase tracking-wider',
    avatarSizeClass: 'w-7 h-7 2xl:w-9 2xl:h-9',
    badgeClass: 'px-1.5 py-0.5 text-[10px] font-black leading-none'
  };
};

/**
 * Adaptive typography tiers for ultra-long player or team names across Stage 1,
 * Stage 2, Verdict overlay, and Leading Team panels so 30-45 character names
 * remain readable without clipping or ellipsis truncation.
 */
export const getAdaptiveNameSizeClass = (name = '', variant = 'stage', options = {}) => {
  const len = String(name || '').trim().length;

  if (variant === 'split') {
    if (len > 28) return 'text-xl sm:text-2xl lg:text-[1.85rem] xl:text-[2.1rem] 2xl:text-[2.75rem]';
    if (len > 20) return 'text-xl sm:text-2xl lg:text-3xl xl:text-[2.35rem] 2xl:text-[3.1rem]';
    return 'text-2xl sm:text-3xl lg:text-4xl xl:text-[2.65rem] 2xl:text-[3.5rem]';
  }

  if (variant === 'spotlight') {
    if (len > 28) return 'text-base sm:text-lg lg:text-[1.4rem] xl:text-[1.6rem] 2xl:text-[2.15rem]';
    if (len > 20) return 'text-lg sm:text-xl lg:text-[1.65rem] xl:text-[1.85rem] 2xl:text-[2.4rem]';
    return 'text-xl sm:text-2xl lg:text-[2rem] 2xl:text-[2.65rem]';
  }

  if (variant === 'verdict') {
    if (len > 28) return 'text-2xl sm:text-3xl lg:text-4xl xl:text-[2.85rem]';
    if (len > 20) return 'text-2xl sm:text-3xl lg:text-[2.65rem] xl:text-5xl';
    return 'text-3xl sm:text-4xl lg:text-5xl xl:text-6xl';
  }

  if (variant === 'leadingTeam') {
    const compact = Boolean(options?.compact);
    if (len > 24) {
      return compact
        ? 'text-xs sm:text-sm lg:text-[15px] xl:text-base 2xl:text-xl'
        : 'text-base sm:text-lg lg:text-xl 2xl:text-2xl';
    }
    return compact
      ? 'text-sm sm:text-base lg:text-lg xl:text-xl 2xl:text-2xl'
      : 'text-lg sm:text-xl lg:text-2xl 2xl:text-3xl';
  }

  // 'stage' (Classic, Broadcast, Player Intro)
  if (len > 30) return 'text-2xl sm:text-3xl lg:text-[2.65rem] xl:text-[3.1rem] 2xl:text-[4rem]';
  if (len > 20) return 'text-3xl sm:text-4xl lg:text-5xl xl:text-[3.6rem] 2xl:text-[4.5rem]';
  return 'text-4xl sm:text-5xl lg:text-6xl xl:text-[4.25rem] 2xl:text-[5.25rem]';
};

/**
 * Adaptive typography tiers for Crore+ / 9-digit rupee strings so huge hammer
 * or live auction bids never overflow narrow viewports or verdict panels.
 */
export const getAdaptiveBidSizeClass = (value = 0, variant = 'classic') => {
  const numeric = Number(value || 0);
  const isNineDigits = numeric >= 100000000;
  const isEightDigits = numeric >= 10000000;

  if (variant === 'split') {
    if (isNineDigits) return 'text-3xl sm:text-4xl lg:text-[2.85rem] xl:text-[3.85rem] 2xl:text-[5rem]';
    if (isEightDigits) return 'text-4xl sm:text-5xl lg:text-[3.35rem] xl:text-[4.25rem] 2xl:text-[5.6rem]';
    return 'text-5xl sm:text-6xl xl:text-[4.75rem] 2xl:text-[6.25rem]';
  }

  if (variant === 'spotlight') {
    if (isNineDigits) return 'text-2xl sm:text-[1.65rem] lg:text-[2rem] xl:text-[2.35rem] 2xl:text-[3rem]';
    if (isEightDigits) return 'text-2xl sm:text-3xl lg:text-[2.2rem] xl:text-[2.5rem] 2xl:text-[3.2rem]';
    return 'text-3xl lg:text-[2.5rem] 2xl:text-[3.35rem]';
  }

  if (variant === 'broadcast') {
    if (isNineDigits) return 'text-3xl sm:text-4xl lg:text-[2.55rem] xl:text-[3.1rem] 2xl:text-[3.85rem]';
    if (isEightDigits) return 'text-3xl sm:text-4xl lg:text-[2.85rem] xl:text-[3.3rem] 2xl:text-[4.1rem]';
    return 'text-4xl sm:text-5xl xl:text-[3.5rem] 2xl:text-[4.25rem]';
  }

  if (variant === 'verdict') {
    if (isNineDigits) return 'text-2xl sm:text-3xl lg:text-[2.35rem] xl:text-[2.85rem]';
    if (isEightDigits) return 'text-3xl sm:text-4xl lg:text-[2.85rem] xl:text-5xl';
    return 'text-4xl sm:text-5xl lg:text-6xl';
  }

  // 'classic'
  if (isNineDigits) return 'text-4xl sm:text-5xl lg:text-[3.25rem] xl:text-[3.85rem] 2xl:text-[4.75rem]';
  if (isEightDigits) return 'text-4xl sm:text-5xl lg:text-[3.6rem] xl:text-[4.15rem] 2xl:text-[5.15rem]';
  return 'text-5xl sm:text-6xl xl:text-[4.5rem] 2xl:text-[5.5rem]';
};
