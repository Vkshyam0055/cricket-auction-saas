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
  playerStatus = 'bidding',
  isOperatorOnline = true
} = {}) => {
  const normalizedStatus = String(playerStatus || 'bidding').trim().toLowerCase();

  if (!currentPlayer || normalizedStatus === 'idle') {
    return {
      stagePhase: 'idle',
      normalizedStatus: 'idle',
      basePrice: 0,
      numericBid: 0,
      hasClaimedTeam: false,
      hasBidActivity: false,
      isIntroStage: false,
      isBiddingPausedMidBid: false,
      shouldShowLeadingTeam: false,
      shouldShowStandby: true,
      suppressResultOverlay: true
    };
  }

  const basePrice = Math.max(0, Number(currentPlayer.basePrice || 0) || 0);
  const numericBid = Math.max(0, Number(liveBid || 0) || 0);
  const hasAwaiting = Boolean(isAwaitingTeam);
  const trimmedTeam = String(liveTeam || '').trim();
  const hasClaimedTeam = Boolean(!hasAwaiting && trimmedTeam && normalizedStatus !== 'unsold');
  const hasBidActivity = Boolean(hasClaimedTeam || hasAwaiting || numericBid > basePrice);
  const isActiveFlag = Boolean(biddingActive);
  const operatorOfflineStandby = Boolean(
    !isOperatorOnline && (normalizedStatus !== 'bidding' || !hasBidActivity)
  );

  if (operatorOfflineStandby) {
    return {
      stagePhase: 'idle',
      normalizedStatus,
      basePrice,
      numericBid,
      hasClaimedTeam,
      hasBidActivity,
      isIntroStage: false,
      isBiddingPausedMidBid: false,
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
        headerPaddingClass: 'px-4 py-2',
        rowGapClass: 'gap-1.5',
        primaryTextClass: 'text-sm lg:text-base font-bold',
        secondaryTextClass: 'text-xs lg:text-sm font-medium',
        valueTextClass: 'text-sm lg:text-base font-black tabular-nums',
        headerTextClass: 'text-[11px] font-black uppercase tracking-wider',
        avatarSizeClass: 'w-8 h-8 lg:w-9 lg:h-9',
        badgeClass: 'px-2.5 py-0.5 text-xs font-bold leading-none'
      };
    }
    if (count <= 12) {
      return {
        tier: 'balanced',
        itemCount: count,
        rowPaddingClass: 'px-3.5 py-1',
        headerPaddingClass: 'px-3.5 py-1.5',
        rowGapClass: 'gap-1',
        primaryTextClass: 'text-xs lg:text-sm font-bold leading-tight',
        secondaryTextClass: 'text-[11px] lg:text-xs font-medium leading-tight',
        valueTextClass: 'text-xs lg:text-sm font-black tabular-nums leading-tight',
        headerTextClass: 'text-[10px] font-black uppercase tracking-wider',
        avatarSizeClass: 'w-6 h-6 lg:w-7 lg:h-7',
        badgeClass: 'px-2 py-0.5 text-[11px] font-bold leading-none'
      };
    }
    if (count <= 16) {
      return {
        tier: 'compact',
        itemCount: count,
        rowPaddingClass: 'px-3 py-0.5',
        headerPaddingClass: 'px-3 py-1',
        rowGapClass: 'gap-0.5',
        primaryTextClass: 'text-xs lg:text-sm font-bold leading-tight',
        secondaryTextClass: 'text-[11px] font-medium leading-tight',
        valueTextClass: 'text-xs lg:text-sm font-black tabular-nums leading-tight',
        headerTextClass: 'text-[10px] font-black uppercase tracking-wider',
        avatarSizeClass: 'w-5 h-5 lg:w-6 lg:h-6',
        badgeClass: 'px-1.5 py-0.5 text-[10px] font-bold leading-none'
      };
    }
    return {
      tier: 'dense',
      itemCount: count,
      rowPaddingClass: 'px-2.5 py-0',
      headerPaddingClass: 'px-2.5 py-1',
      rowGapClass: 'gap-0',
      primaryTextClass: 'text-[11px] font-bold leading-none',
      secondaryTextClass: 'text-[10px] font-medium leading-none',
      valueTextClass: 'text-[11px] font-black tabular-nums leading-none',
      headerTextClass: 'text-[9px] font-black uppercase tracking-wider',
      avatarSizeClass: 'w-4 h-4 lg:w-5 lg:h-5',
      badgeClass: 'px-1.5 py-0 text-[9px] font-bold leading-none'
    };
  }

  // Default: 'squad-list' unified single-section roster scaling
  if (count <= 8) {
    return {
      tier: 'comfortable',
      itemCount: count,
      gridColsClass: 'grid-cols-1 lg:grid-cols-2',
      rowPaddingClass: 'px-4 py-3',
      headerPaddingClass: 'px-4 py-2',
      rowGapClass: 'gap-2.5',
      primaryTextClass: 'text-base lg:text-lg font-black',
      secondaryTextClass: 'text-xs lg:text-sm font-semibold',
      valueTextClass: 'text-base lg:text-xl font-black tabular-nums',
      headerTextClass: 'text-xs font-black uppercase tracking-wider',
      avatarSizeClass: 'w-11 h-11 lg:w-12 lg:h-12',
      badgeClass: 'px-2 py-0.5 text-[10px] font-black'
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
      primaryTextClass: 'text-sm lg:text-base font-bold',
      secondaryTextClass: 'text-xs font-medium',
      valueTextClass: 'text-sm lg:text-base font-black tabular-nums',
      headerTextClass: 'text-[11px] font-black uppercase tracking-wider',
      avatarSizeClass: 'w-9 h-9 lg:w-10 lg:h-10',
      badgeClass: 'px-1.5 py-0.5 text-[10px] font-bold'
    };
  }
  if (count <= 18) {
    return {
      tier: 'compact',
      itemCount: count,
      gridColsClass: 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
      rowPaddingClass: 'px-3 py-2',
      headerPaddingClass: 'px-3 py-1.5',
      rowGapClass: 'gap-1.5',
      primaryTextClass: 'text-xs lg:text-sm font-bold leading-tight',
      secondaryTextClass: 'text-[11px] font-medium leading-tight',
      valueTextClass: 'text-xs lg:text-sm font-black tabular-nums leading-tight',
      headerTextClass: 'text-[10px] font-black uppercase tracking-wider',
      avatarSizeClass: 'w-8 h-8',
      badgeClass: 'px-1.5 py-0 text-[9px] font-bold'
    };
  }
  return {
    tier: 'dense',
    itemCount: count,
    gridColsClass: 'grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
    rowPaddingClass: 'px-2.5 py-1.5',
    headerPaddingClass: 'px-3 py-1.5',
    rowGapClass: 'gap-1.5',
    primaryTextClass: 'text-xs font-bold leading-tight',
    secondaryTextClass: 'text-[10px] font-medium leading-tight',
    valueTextClass: 'text-xs font-black tabular-nums leading-tight',
    headerTextClass: 'text-[10px] font-black uppercase tracking-wider',
    avatarSizeClass: 'w-7 h-7',
    badgeClass: 'px-1 py-0 text-[9px] font-bold'
  };
};
