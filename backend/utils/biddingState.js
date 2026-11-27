// In-memory state tracking for organizer-controlled Start Bidding / Pause Bidding
// Scoped per (organizerId, tournamentId) to isolate concurrent tournaments under one organizer,
// with legacy organizerId-only fallback for callers/tests without tournamentId.

const biddingActiveMap = new Map(); // scopeKey (String) -> boolean
const biddingPausedMap = new Map(); // scopeKey (String) -> boolean (explicit organizer pause)
const operatorSocketsMap = new Map(); // scopeKey (String) -> Set of socket IDs

const buildScopeKey = (organizerId, tournamentId = null) => {
  if (!organizerId) return '';
  const orgKey = String(organizerId);
  return tournamentId ? `${orgKey}:${String(tournamentId)}` : orgKey;
};

const clearScopedEntriesForOrganizer = (map, orgKey) => {
  const prefix = `${orgKey}:`;
  for (const key of map.keys()) {
    if (key.startsWith(prefix)) {
      map.delete(key);
    }
  }
};

const isBiddingActive = (organizerId, tournamentId = null) => {
  if (!organizerId) return false;
  const orgKey = String(organizerId);
  if (tournamentId) {
    const scopedKey = `${orgKey}:${String(tournamentId)}`;
    if (biddingActiveMap.has(scopedKey)) {
      return Boolean(biddingActiveMap.get(scopedKey));
    }
    return Boolean(biddingActiveMap.get(orgKey));
  }
  if (biddingActiveMap.has(orgKey)) {
    return Boolean(biddingActiveMap.get(orgKey));
  }
  const prefix = `${orgKey}:`;
  for (const [key, value] of biddingActiveMap.entries()) {
    if (key.startsWith(prefix) && value) return true;
  }
  return false;
};

const isBiddingPaused = (organizerId, tournamentId = null) => {
  if (!organizerId) return false;
  const orgKey = String(organizerId);
  if (tournamentId) {
    const scopedKey = `${orgKey}:${String(tournamentId)}`;
    if (biddingActiveMap.has(scopedKey) || biddingPausedMap.has(scopedKey)) {
      return Boolean(!biddingActiveMap.get(scopedKey) && biddingPausedMap.get(scopedKey));
    }
    return Boolean(!biddingActiveMap.get(orgKey) && biddingPausedMap.get(orgKey));
  }
  if (biddingActiveMap.has(orgKey) || biddingPausedMap.has(orgKey)) {
    return Boolean(!biddingActiveMap.get(orgKey) && biddingPausedMap.get(orgKey));
  }
  const prefix = `${orgKey}:`;
  for (const [key, paused] of biddingPausedMap.entries()) {
    if (key.startsWith(prefix) && paused && !biddingActiveMap.get(key)) return true;
  }
  return false;
};

const setBiddingActive = (organizerId, active, options = {}) => {
  if (!organizerId) return;
  const orgKey = String(organizerId);
  const tournamentId = options?.tournamentId || null;
  const nextActive = Boolean(active);
  const nextPaused = nextActive ? false : (options && typeof options.paused === 'boolean' ? options.paused : false);

  if (tournamentId) {
    const scopedKey = `${orgKey}:${String(tournamentId)}`;
    biddingActiveMap.set(scopedKey, nextActive);
    biddingPausedMap.set(scopedKey, nextPaused);
  } else {
    clearScopedEntriesForOrganizer(biddingActiveMap, orgKey);
    clearScopedEntriesForOrganizer(biddingPausedMap, orgKey);
    biddingActiveMap.set(orgKey, nextActive);
    biddingPausedMap.set(orgKey, nextPaused);
  }
};

const registerOperatorSocket = (organizerId, socketId, tournamentId = null) => {
  if (!organizerId || !socketId) return;
  const key = buildScopeKey(organizerId, tournamentId);
  if (!operatorSocketsMap.has(key)) {
    operatorSocketsMap.set(key, new Set());
  }
  operatorSocketsMap.get(key).add(socketId);
};

const removeOperatorSocket = (organizerId, socketId, tournamentId = null) => {
  if (!organizerId || !socketId) return 0;
  const key = buildScopeKey(organizerId, tournamentId);
  const set = operatorSocketsMap.get(key);
  if (!set) return 0;
  set.delete(socketId);
  if (set.size === 0) {
    operatorSocketsMap.delete(key);
    return 0;
  }
  return set.size;
};

const hasActiveOperators = (organizerId, tournamentId = null) => {
  if (!organizerId) return false;
  const orgKey = String(organizerId);
  if (tournamentId) {
    const scopedSet = operatorSocketsMap.get(`${orgKey}:${String(tournamentId)}`);
    if (scopedSet && scopedSet.size > 0) return true;
    const legacySet = operatorSocketsMap.get(orgKey);
    return Boolean(legacySet && legacySet.size > 0);
  }
  const legacySet = operatorSocketsMap.get(orgKey);
  if (legacySet && legacySet.size > 0) return true;
  const prefix = `${orgKey}:`;
  for (const [key, set] of operatorSocketsMap.entries()) {
    if (key.startsWith(prefix) && set.size > 0) return true;
  }
  return false;
};

const clearBiddingState = () => {
  biddingActiveMap.clear();
  biddingPausedMap.clear();
  operatorSocketsMap.clear();
};

module.exports = {
  isBiddingActive,
  isBiddingPaused,
  setBiddingActive,
  registerOperatorSocket,
  removeOperatorSocket,
  hasActiveOperators,
  clearBiddingState
};
