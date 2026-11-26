export const formatRupees = (value) => {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return '₹0';
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
};

export const formatCompactCurrency = (value) => {
  const num = Number(value || 0);
  if (!Number.isFinite(num) || num <= 0) return '₹0';
  if (num >= 10000000) {
    const cr = num / 10000000;
    return `₹${cr % 1 === 0 ? cr.toFixed(0) : cr.toFixed(2)} Cr`;
  }
  if (num >= 100000) {
    const lakhs = num / 100000;
    return `₹${lakhs % 1 === 0 ? lakhs.toFixed(0) : lakhs.toFixed(2)} L`;
  }
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
};

export const getInitials = (label = '', fallback = 'T') => {
  const words = String(label || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return fallback;
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
};

export const getPlayerStatusCategory = (player) => {
  const status = String(player?.auctionStatus || '').trim().toLowerCase();
  if (status === 'sold' || status === 'icon') return 'sold';
  if (status === 'unsold' || status === 'passed') return 'unsold';
  return 'upcoming';
};

export const getPlayerStatusCounts = (players = []) => {
  const counts = { all: 0, upcoming: 0, sold: 0, unsold: 0 };
  for (const player of Array.isArray(players) ? players : []) {
    if (!player) continue;
    counts.all += 1;
    counts[getPlayerStatusCategory(player)] += 1;
  }
  return counts;
};

export const extractUniqueRoles = (players = []) => {
  const seen = new Map();
  for (const player of Array.isArray(players) ? players : []) {
    const role = String(player?.role || '').trim();
    if (!role) continue;
    const key = role.toLowerCase();
    if (!seen.has(key)) seen.set(key, role);
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
};

export const filterPublicPlayers = (
  players = [],
  { searchQuery = '', statusFilter = 'all', roleFilter = 'all' } = {}
) => {
  const q = String(searchQuery || '').trim().toLowerCase();
  const normalizedStatus = String(statusFilter || 'all').toLowerCase();
  const normalizedRole = String(roleFilter || 'all').trim().toLowerCase();

  return (Array.isArray(players) ? players : []).filter((player) => {
    if (!player) return false;
    if (normalizedStatus !== 'all' && getPlayerStatusCategory(player) !== normalizedStatus) {
      return false;
    }
    if (normalizedRole !== 'all') {
      const playerRole = String(player.role || '').trim().toLowerCase();
      if (playerRole !== normalizedRole) return false;
    }
    if (q) {
      const haystacks = [player.name, player.city, player.role, player.category];
      const matches = haystacks.some((val) => String(val || '').toLowerCase().includes(q));
      if (!matches) return false;
    }
    return true;
  });
};

export const deriveTournamentPhase = ({
  currentPlayer = null,
  playerStatus = 'bidding',
  liveBid = 0,
  liveTeam = '',
  liveTeamData = null,
  biddingActive = false,
  isOperatorOnline = false,
  hasLiveActivityInSession = false,
  screenView = 'live',
  summary = null,
  players = []
} = {}) => {
  const counts = getPlayerStatusCounts(players);
  const soldCount = summary?.soldPlayers !== undefined ? Number(summary.soldPlayers || 0) : counts.sold;
  const unsoldCount = summary?.unsoldPlayers !== undefined ? Number(summary.unsoldPlayers || 0) : counts.unsold;
  const readyCount = summary?.readyForAuction !== undefined ? Number(summary.readyForAuction || 0) : counts.upcoming;
  const totalApproved = Array.isArray(players) && players.length > 0
    ? players.length
    : (soldCount + unsoldCount + readyCount);

  const normalizedStatus = String(playerStatus || 'bidding').toLowerCase();
  const activeStagePlayer = Boolean(
    currentPlayer &&
    ['bidding', 'sold', 'unsold'].includes(normalizedStatus)
  );
  const hasActiveStageBid = activeStagePlayer && normalizedStatus === 'bidding' && (
    Number(liveBid || 0) > Number(currentPlayer?.basePrice || 0) ||
    Boolean(liveTeam || liveTeamData)
  );
  const isSessionLive = Boolean(
    biddingActive ||
    isOperatorOnline ||
    hasLiveActivityInSession ||
    hasActiveStageBid
  );

  if (screenView === 'break' && isSessionLive) return 'break';
  if (activeStagePlayer && isSessionLive) return 'live';
  if (totalApproved > 0 && readyCount === 0 && (soldCount > 0 || unsoldCount > 0)) return 'completed';
  if (soldCount > 0 || unsoldCount > 0) return 'paused';
  return 'pre-auction';
};

export const getPhaseMeta = (phase) => {
  switch (phase) {
    case 'live':
      return {
        label: 'LIVE',
        description: 'Live Auction In Progress',
        badgeClass: 'bg-[#E11D48]/15 text-[#FB7185] border-[#E11D48]/40',
        showPulseDot: true
      };
    case 'break':
      return {
        label: 'BREAK',
        description: 'Auction Intermission Break',
        badgeClass: 'bg-[#D99B26]/15 text-[#FBBF24] border-[#D99B26]/40',
        showPulseDot: false
      };
    case 'paused':
      return {
        label: 'PAUSED',
        description: 'Auction Currently Paused',
        badgeClass: 'bg-[#253041]/80 text-[#CBD5E1] border-[#334155]',
        showPulseDot: false
      };
    case 'completed':
      return {
        label: 'COMPLETED',
        description: 'Auction Completed',
        badgeClass: 'bg-[#10B981]/15 text-[#34D399] border-[#10B981]/40',
        showPulseDot: false
      };
    case 'pre-auction':
    default:
      return {
        label: 'UPCOMING',
        description: 'Auction Starting Soon',
        badgeClass: 'bg-[#253041]/70 text-[#CBD5E1] border-[#334155]',
        showPulseDot: false
      };
  }
};

export const getTeamSquadPlayers = (team, squadsByTeam = {}, players = []) => {
  if (!team) return [];
  const teamId = team._id ? String(team._id) : '';
  const teamNameLower = String(team.teamName || '').trim().toLowerCase();

  let list = [];
  if (teamId && Array.isArray(squadsByTeam[teamId])) {
    list = squadsByTeam[teamId];
  } else if (team.teamName && Array.isArray(squadsByTeam[team.teamName])) {
    list = squadsByTeam[team.teamName];
  } else {
    list = (Array.isArray(players) ? players : []).filter((player) => {
      if (getPlayerStatusCategory(player) !== 'sold') return false;
      const soldTeamId = player?.soldTo?._id ? String(player.soldTo._id) : '';
      const soldTeamName = String(player?.soldTo?.teamName || '').trim().toLowerCase();
      return (teamId && soldTeamId === teamId) || (teamNameLower && soldTeamName === teamNameLower);
    });
  }

  return [...list].sort((a, b) => {
    const aIcon = Boolean(a?.isIcon || String(a?.auctionStatus || '').toLowerCase() === 'icon');
    const bIcon = Boolean(b?.isIcon || String(b?.auctionStatus || '').toLowerCase() === 'icon');
    if (aIcon !== bIcon) return aIcon ? -1 : 1;
    return Number(b?.soldPrice || 0) - Number(a?.soldPrice || 0);
  });
};

export const getTopBids = (players = [], topBiddings = [], limit = 10) => {
  const source = Array.isArray(topBiddings) && topBiddings.length > 0
    ? topBiddings
    : (Array.isArray(players) ? players : []).filter((p) => getPlayerStatusCategory(p) === 'sold');

  return [...source]
    .sort((a, b) => Number(b?.soldPrice || 0) - Number(a?.soldPrice || 0))
    .slice(0, limit);
};

export const getRecentlySoldPlayers = (players = [], limit = 5) => {
  const soldCandidates = [];
  const list = Array.isArray(players) ? players : [];

  for (let index = 0; index < list.length; index += 1) {
    const player = list[index];
    if (!player) continue;
    const status = String(player.auctionStatus || '').trim().toLowerCase();
    if (status !== 'sold' || Boolean(player.isIcon)) continue;

    const rawTime = player.soldAt ? Date.parse(player.soldAt) : NaN;
    const hasValidTime = Number.isFinite(rawTime);
    soldCandidates.push({
      player,
      index,
      hasValidTime,
      soldTime: hasValidTime ? rawTime : 0
    });
  }

  soldCandidates.sort((a, b) => {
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

  return soldCandidates.slice(0, limit).map((item) => item.player);
};

export const getRecentlyBidPlayers = (players = [], limit = 5) => {
  const decidedCandidates = [];
  const list = Array.isArray(players) ? players : [];

  for (let index = 0; index < list.length; index += 1) {
    const player = list[index];
    if (!player) continue;
    const status = String(player.auctionStatus || '').trim().toLowerCase();
    const isFinalizedNonIcon = (status === 'sold' && !player.isIcon) || status === 'unsold';
    if (!isFinalizedNonIcon) continue;

    const rawTimestamp = status === 'sold' ? player.soldAt : player.unsoldAt;
    const parsedTime = rawTimestamp ? Date.parse(rawTimestamp) : NaN;
    const hasValidTime = Number.isFinite(parsedTime);
    decidedCandidates.push({
      player,
      index,
      hasValidTime,
      decisionTime: hasValidTime ? parsedTime : 0
    });
  }

  decidedCandidates.sort((a, b) => {
    if (a.hasValidTime !== b.hasValidTime) {
      return a.hasValidTime ? -1 : 1;
    }
    if (a.hasValidTime && a.decisionTime !== b.decisionTime) {
      return b.decisionTime - a.decisionTime;
    }
    if (b.index !== a.index) {
      return b.index - a.index;
    }
    return String(b.player?._id || '').localeCompare(String(a.player?._id || ''));
  });

  return decidedCandidates.slice(0, limit).map((item) => item.player);
};
