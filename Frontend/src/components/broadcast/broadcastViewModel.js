import { isIconPlayer } from '../live-screen/liveStageState';
import {
  deriveAudienceUpdateState,
  applySoldPlayerUpdate,
  applyUnsoldPlayerUpdate
} from '../../utils/publicAuctionStreamState';

export const DEFAULT_BROADCAST_CONFIG = {
  themeId: 'stage-classic',
  activeScene: 'live',
  showTicker: true,
  showSponsors: true,
  showLowerThird: true,
  showPoolStats: true,
  sponsorRotationSec: 8,
  version: 0
};

const ALLOWED_SCENES = new Set(['live', 'team-budget', 'summary', 'break', 'clean-camera']);

export const normalizeBroadcastConfig = (config) => {
  const cfg = config && typeof config === 'object' ? config : {};
  const rawSec = Number(cfg.sponsorRotationSec || DEFAULT_BROADCAST_CONFIG.sponsorRotationSec);
  const sponsorRotationSec = Number.isFinite(rawSec) ? Math.min(60, Math.max(3, Math.round(rawSec))) : 8;

  return {
    themeId: cfg.themeId || DEFAULT_BROADCAST_CONFIG.themeId,
    activeScene: ALLOWED_SCENES.has(cfg.activeScene) ? cfg.activeScene : DEFAULT_BROADCAST_CONFIG.activeScene,
    showTicker: cfg.showTicker !== undefined ? Boolean(cfg.showTicker) : true,
    showSponsors: cfg.showSponsors !== undefined ? Boolean(cfg.showSponsors) : true,
    showLowerThird: cfg.showLowerThird !== undefined ? Boolean(cfg.showLowerThird) : true,
    showPoolStats: cfg.showPoolStats !== undefined ? Boolean(cfg.showPoolStats) : true,
    sponsorRotationSec,
    version: Number(cfg.version || 0)
  };
};

export const shouldApplyBroadcastConfigVersion = (incomingVersion, lastVersion) => {
  const nextVer = Number(incomingVersion || 0);
  const currentVer = Number(lastVersion || 0);
  return nextVer >= currentVer;
};

export const mapBroadcastStreamError = (error) => {
  const status = error?.response?.status;
  const backendCode = String(error?.response?.data?.code || error?.message || '').trim();
  const backendMsg = error?.response?.data?.message;

  if (backendCode === 'INVALID_STREAM_TOKEN') {
    return {
      code: 'INVALID_STREAM_TOKEN',
      message: backendMsg || 'Invalid or revoked broadcast stream link.'
    };
  }
  if (backendCode === 'BROADCAST_DISABLED') {
    return {
      code: 'BROADCAST_DISABLED',
      message: backendMsg || 'Live Streaming overlay is currently paused by the organizer.'
    };
  }
  if (backendCode === 'PLAN_FEATURE_DISABLED') {
    return {
      code: 'PLAN_FEATURE_DISABLED',
      message: backendMsg || 'Live Streaming Studio is disabled for this tournament plan.'
    };
  }
  if (status === 400 || backendCode === 'INVALID_TOURNAMENT_ID') {
    return {
      code: 'INVALID_TOURNAMENT_ID',
      message: backendMsg || 'Invalid broadcast link.'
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
      message: backendMsg || 'Rate limit reached while refreshing stream.'
    };
  }
  return {
    code: 'NETWORK_ERROR',
    message: backendMsg || 'Connecting to broadcast stream...'
  };
};

export const computeBroadcastPoolStats = ({ players = [], teams = [], breakSnapshot = null } = {}) => {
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
      if (isIconPlayer(p)) {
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
    iconRetained = soldList.filter(isIconPlayer).length;
    sold = soldList.length > 0
      ? soldList.filter((p) => !isIconPlayer(p)).length
      : Math.max(0, Number(breakSnapshot.summary.soldPlayers || 0) - iconRetained);
    unsold = Math.max(0, Number(breakSnapshot.summary.unsoldPlayers || 0));
    available = Math.max(0, Number(breakSnapshot.summary.readyForAuction || 0));
  }

  const total = playerList.length > 0
    ? playerList.length
    : (iconRetained + sold + unsold + available);

  const toPurchase = teamList.reduce(
    (sum, team) => sum + Math.max(0, Number(team?.remainingRequiredPlayers || 0)),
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

export const computeBroadcastTeamRows = ({ teams = [], breakSnapshot = null } = {}) => {
  const teamList = Array.isArray(teams) ? teams : [];
  const squadsByTeam = breakSnapshot?.squadsByTeam || {};

  return teamList.map((team) => {
    const teamIdStr = team?._id ? String(team._id) : '';
    const teamSquad = (teamIdStr && squadsByTeam[teamIdStr]) || squadsByTeam[team?.teamName] || [];
    const iconRetained = teamSquad.filter(isIconPlayer).length;
    const purchasedFromSquad = teamSquad.filter(
      (p) => !isIconPlayer(p) && String(p?.auctionStatus || '').trim().toLowerCase() === 'sold'
    ).length;
    const purchased = teamSquad.length > 0
      ? purchasedFromSquad
      : Math.max(0, Number(team?.squadCount || 0) - iconRetained);

    const totalPurse = Math.max(0, Number(team?.totalPurse || 0));
    const remainingBalance = Math.max(0, Number(team?.remainingPurse || 0));
    const soldSum = teamSquad.reduce((sum, p) => sum + Math.max(0, Number(p?.soldPrice || 0)), 0);
    const spentAmount = totalPurse > 0 ? Math.max(0, totalPurse - remainingBalance) : soldSum;
    const available = Math.max(0, Number(team?.remainingRequiredPlayers || 0));
    const maxBidLimit = Math.max(
      0,
      Number(team?.maxBid !== undefined ? team.maxBid : remainingBalance)
    );

    return {
      _id: team?._id,
      teamName: String(team?.teamName || ''),
      shortName: String(team?.shortName || ''),
      logoUrl: String(team?.logoUrl || team?.logo || ''),
      iconRetained,
      purchased,
      available,
      spentAmount,
      remainingBalance,
      maxBidLimit
    };
  });
};

export const applyBroadcastAudienceEvent = (prev, data) => {
  const nextStatus = data.status || data.playerStatus || 'bidding';
  const nextPlayers = nextStatus === 'sold'
    ? applySoldPlayerUpdate(prev.players, data)
    : (nextStatus === 'unsold' ? applyUnsoldPlayerUpdate(prev.players, data) : prev.players);

  return {
    ...prev,
    ...deriveAudienceUpdateState(data, prev.currentPlayer),
    players: nextPlayers,
    biddingActive: data.biddingActive !== undefined ? Boolean(data.biddingActive) : prev.biddingActive,
    biddingPaused: data.biddingPaused !== undefined
      ? Boolean(data.biddingPaused)
      : (data.biddingActive === true || ['sold', 'unsold', 'idle'].includes(nextStatus)
        ? false
        : prev.biddingPaused),
    broadcastStats: computeBroadcastPoolStats({
      players: nextPlayers,
      teams: prev.teams,
      breakSnapshot: prev.breakSnapshot
    })
  };
};

export const applyBroadcastBiddingEvent = (prev, data) => {
  const nextActive = typeof data.biddingActive === 'boolean' ? data.biddingActive : prev.biddingActive;
  const nextOnline = typeof data.isOperatorOnline === 'boolean' ? data.isOperatorOnline : prev.isOperatorOnline;
  let nextPaused = prev.biddingPaused;

  if (typeof data.biddingPaused === 'boolean') {
    nextPaused = data.biddingPaused;
  } else if (nextOnline === false || nextActive) {
    nextPaused = false;
  } else if (prev.biddingActive && !nextActive && nextOnline) {
    nextPaused = true;
  }

  return {
    ...prev,
    biddingActive: nextActive,
    biddingPaused: nextPaused,
    isOperatorOnline: nextOnline
  };
};
