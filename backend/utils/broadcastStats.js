const crypto = require('crypto');

const ALLOWED_BROADCAST_THEMES = ['stage-classic'];
const ALLOWED_BROADCAST_SCENES = ['live', 'team-budget', 'summary', 'break', 'clean-camera'];

const DEFAULT_BROADCAST_CONFIG = {
  themeId: 'stage-classic',
  activeScene: 'live',
  showTicker: true,
  showSponsors: true,
  showLowerThird: true,
  showPoolStats: true,
  sponsorRotationSec: 8,
  version: 0,
  updatedAtMs: 0
};

const safeString = (value, fallback = '') => {
  if (value === undefined || value === null) return fallback;
  return String(value).trim();
};

const safeNumber = (value, fallback = 0) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
};

const isSafeHttpUrl = (value) => {
  const raw = safeString(value, '');
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const sanitizeBroadcastConfig = (rawConfig) => {
  const cfg = rawConfig && typeof rawConfig === 'object' ? rawConfig : {};
  const rawRotation = safeNumber(cfg.sponsorRotationSec, DEFAULT_BROADCAST_CONFIG.sponsorRotationSec);
  const clampedRotation = Math.min(60, Math.max(3, Math.round(rawRotation)));

  return {
    themeId: ALLOWED_BROADCAST_THEMES.includes(cfg.themeId) ? cfg.themeId : DEFAULT_BROADCAST_CONFIG.themeId,
    activeScene: ALLOWED_BROADCAST_SCENES.includes(cfg.activeScene) ? cfg.activeScene : DEFAULT_BROADCAST_CONFIG.activeScene,
    showTicker: cfg.showTicker !== undefined ? Boolean(cfg.showTicker) : DEFAULT_BROADCAST_CONFIG.showTicker,
    showSponsors: cfg.showSponsors !== undefined ? Boolean(cfg.showSponsors) : DEFAULT_BROADCAST_CONFIG.showSponsors,
    showLowerThird: cfg.showLowerThird !== undefined ? Boolean(cfg.showLowerThird) : DEFAULT_BROADCAST_CONFIG.showLowerThird,
    showPoolStats: cfg.showPoolStats !== undefined ? Boolean(cfg.showPoolStats) : DEFAULT_BROADCAST_CONFIG.showPoolStats,
    sponsorRotationSec: clampedRotation,
    version: Math.max(0, safeNumber(cfg.version, 0)),
    updatedAtMs: Math.max(0, safeNumber(cfg.updatedAtMs, 0))
  };
};

const sanitizeBroadcastSponsors = (rawSponsors = [], { activeOnly = false } = {}) => {
  if (!Array.isArray(rawSponsors)) return [];

  const sanitized = [];
  for (let i = 0; i < rawSponsors.length; i += 1) {
    const item = rawSponsors[i];
    if (!item || typeof item !== 'object') continue;
    const isActive = item.isActive !== false;
    if (activeOnly && !isActive) continue;

    const logoUrl = safeString(item.logoUrl, '');
    const name = safeString(item.name, '');
    if (!name || !isSafeHttpUrl(logoUrl)) continue;

    sanitized.push({
      _id: item._id ? String(item._id) : `sponsor_${i}`,
      name: name.slice(0, 80),
      logoUrl,
      label: safeString(item.label, '').slice(0, 60),
      isActive,
      order: safeNumber(item.order, i)
    });
  }

  return sanitized.sort((a, b) => a.order - b.order);
};

const verifyStreamToken = (storedToken, providedToken) => {
  if (typeof storedToken !== 'string' || typeof providedToken !== 'string') return false;
  const a = storedToken.trim();
  const b = providedToken.trim();
  if (!a || !b) return false;

  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

const isIconPlayerRecord = (player) => {
  if (!player) return false;
  return Boolean(player.isIcon || String(player.auctionStatus || '').trim().toLowerCase() === 'icon');
};

/**
 * Computes broadcast pool totals strictly from the sanitized public snapshot:
 * total, iconRetained, sold (auctioned only), unsold, available, toPurchase.
 */
const computeBroadcastPoolStats = ({ players = [], teams = [], breakSnapshot = null } = {}) => {
  const playerList = Array.isArray(players) ? players : [];
  const teamList = Array.isArray(teams) ? teams : [];

  let iconRetained = 0;
  let sold = 0;
  let unsold = 0;
  let available = 0;

  if (playerList.length > 0) {
    for (const p of playerList) {
      if (!p) continue;
      const status = String(p.auctionStatus || '').trim().toLowerCase();
      if (isIconPlayerRecord(p)) {
        iconRetained += 1;
      } else if (status === 'sold') {
        sold += 1;
      } else if (status === 'unsold' || status === 'passed') {
        unsold += 1;
      } else if (status === 'readyforauction' || status === 'ready') {
        available += 1;
      }
    }
  } else if (breakSnapshot?.summary) {
    const soldList = Array.isArray(breakSnapshot.soldPlayers) ? breakSnapshot.soldPlayers : [];
    iconRetained = soldList.filter(isIconPlayerRecord).length;
    sold = soldList.length > 0
      ? soldList.filter((p) => !isIconPlayerRecord(p)).length
      : Math.max(0, safeNumber(breakSnapshot.summary.soldPlayers, 0) - iconRetained);
    unsold = Math.max(0, safeNumber(breakSnapshot.summary.unsoldPlayers, 0));
    available = Math.max(0, safeNumber(breakSnapshot.summary.readyForAuction, 0));
  }

  const total = playerList.length > 0
    ? playerList.length
    : (iconRetained + sold + unsold + available);

  const toPurchase = teamList.reduce(
    (sum, team) => sum + Math.max(0, safeNumber(team?.remainingRequiredPlayers, 0)),
    0
  );

  return {
    total,
    iconRetained,
    sold,
    unsold,
    available,
    toPurchase
  };
};

/**
 * Computes broadcast team budget dashboard rows reusing backend purse,
 * remainingRequiredPlayers, maxBid, and squadsByTeam without recalculating maxBid.
 */
const computeBroadcastTeamRows = ({ teams = [], breakSnapshot = null } = {}) => {
  const teamList = Array.isArray(teams) ? teams : [];
  const squadsByTeam = breakSnapshot?.squadsByTeam || {};

  return teamList.map((team) => {
    const teamIdStr = team?._id ? String(team._id) : '';
    const teamSquad = (teamIdStr && squadsByTeam[teamIdStr]) || squadsByTeam[team?.teamName] || [];
    const iconRetained = teamSquad.filter(isIconPlayerRecord).length;
    const purchasedFromSquad = teamSquad.filter(
      (p) => !isIconPlayerRecord(p) && String(p?.auctionStatus || '').trim().toLowerCase() === 'sold'
    ).length;
    const purchased = teamSquad.length > 0
      ? purchasedFromSquad
      : Math.max(0, safeNumber(team?.squadCount, 0) - iconRetained);

    const totalPurse = Math.max(0, safeNumber(team?.totalPurse, 0));
    const remainingBalance = Math.max(0, safeNumber(team?.remainingPurse, 0));
    const soldSum = teamSquad.reduce((sum, p) => sum + Math.max(0, safeNumber(p?.soldPrice, 0)), 0);
    const spentAmount = totalPurse > 0 ? Math.max(0, totalPurse - remainingBalance) : soldSum;
    const available = Math.max(0, safeNumber(team?.remainingRequiredPlayers, 0));
    const maxBidLimit = Math.max(
      0,
      safeNumber(team?.maxBid !== undefined ? team.maxBid : remainingBalance, remainingBalance)
    );

    return {
      _id: team?._id,
      teamName: safeString(team?.teamName, ''),
      shortName: safeString(team?.shortName, ''),
      logoUrl: safeString(team?.logoUrl || team?.logo, ''),
      iconRetained,
      purchased,
      available,
      spentAmount,
      remainingBalance,
      maxBidLimit
    };
  });
};

module.exports = {
  ALLOWED_BROADCAST_THEMES,
  ALLOWED_BROADCAST_SCENES,
  DEFAULT_BROADCAST_CONFIG,
  isSafeHttpUrl,
  sanitizeBroadcastConfig,
  sanitizeBroadcastSponsors,
  verifyStreamToken,
  computeBroadcastPoolStats,
  computeBroadcastTeamRows
};
