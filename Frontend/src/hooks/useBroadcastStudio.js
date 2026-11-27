import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest } from '../utils/apiClient';
import { DEFAULT_BROADCAST_CONFIG, normalizeBroadcastConfig } from '../components/broadcast/broadcastViewModel';

const buildAuthConfig = (tournamentId) => {
  const token = localStorage.getItem('token');
  return {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(tournamentId ? { 'x-tournament-id': String(tournamentId) } : {})
    },
    params: tournamentId ? { tournamentId: String(tournamentId) } : undefined
  };
};

export function useBroadcastStudio(tournamentId, enabled = true) {
  const normalizedId = String(tournamentId || '').trim();
  const canLoad = Boolean(normalizedId && enabled);

  const [loading, setLoading] = useState(canLoad);
  const [saving, setSaving] = useState(false);
  const [errorCode, setErrorCode] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [notice, setNotice] = useState('');

  const [isBroadcastEnabled, setIsBroadcastEnabled] = useState(true);
  const [streamToken, setStreamToken] = useState('');
  const [broadcastConfig, setBroadcastConfig] = useState({ ...DEFAULT_BROADCAST_CONFIG });
  const [sponsors, setSponsors] = useState([]);

  const noticeTimerRef = useRef(null);
  const isMountedRef = useRef(true);

  const showNotice = useCallback((msg) => {
    setNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => {
      if (isMountedRef.current) setNotice('');
    }, 3000);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const loadStudioConfig = useCallback(async () => {
    if (!canLoad) return;
    const { headers, params } = buildAuthConfig(normalizedId);
    try {
      const res = await apiRequest({ method: 'get', path: '/api/broadcast/config', headers, params });
      const data = res?.data?.data;
      if (!isMountedRef.current || !data) return;
      setIsBroadcastEnabled(data.isBroadcastEnabled !== false);
      setStreamToken(String(data.streamToken || ''));
      setBroadcastConfig(normalizeBroadcastConfig(data.broadcastConfig));
      setSponsors(Array.isArray(data.sponsors) ? data.sponsors : []);
      setErrorCode(null);
      setErrorMessage('');
    } catch (error) {
      if (!isMountedRef.current) return;
      setErrorCode(error?.response?.data?.code || 'STUDIO_LOAD_ERROR');
      setErrorMessage(error?.response?.data?.message || 'Unable to load Live Streaming Studio settings.');
    } finally {
      if (isMountedRef.current) setLoading(false);
    }
  }, [canLoad, normalizedId]);

  useEffect(() => {
    if (!canLoad) return undefined;
    const timer = setTimeout(() => {
      loadStudioConfig();
    }, 0);
    return () => clearTimeout(timer);
  }, [canLoad, loadStudioConfig]);

  const runMutation = useCallback(async ({ method, path, data, successMsg, onSuccess }) => {
    if (!normalizedId) return null;
    setSaving(true);
    setErrorMessage('');
    const { headers, params } = buildAuthConfig(normalizedId);
    try {
      const res = await apiRequest({ method, path, data, headers, params });
      const payload = res?.data?.data;
      if (isMountedRef.current && payload !== undefined) {
        onSuccess?.(payload);
        if (successMsg) showNotice(successMsg);
      }
      return payload;
    } catch (error) {
      if (isMountedRef.current) {
        setErrorCode(error?.response?.data?.code || null);
        setErrorMessage(error?.response?.data?.message || 'Operation failed. Please try again.');
      }
      return null;
    } finally {
      if (isMountedRef.current) setSaving(false);
    }
  }, [normalizedId, showNotice]);

  const updateConfig = useCallback((patch) =>
    runMutation({
      method: 'put',
      path: '/api/broadcast/config',
      data: patch,
      onSuccess: (payload) => {
        if (payload?.broadcastConfig) {
          setBroadcastConfig(normalizeBroadcastConfig(payload.broadcastConfig));
        }
      }
    }), [runMutation]);

  const toggleBroadcast = useCallback((nextEnabled) =>
    runMutation({
      method: 'patch',
      path: '/api/broadcast/toggle',
      data: { isBroadcastEnabled: Boolean(nextEnabled) },
      successMsg: nextEnabled ? 'Live broadcast stream enabled.' : 'Live broadcast stream paused.',
      onSuccess: (payload) => {
        if (typeof payload?.isBroadcastEnabled === 'boolean') {
          setIsBroadcastEnabled(payload.isBroadcastEnabled);
        }
      }
    }), [runMutation]);

  const regenerateToken = useCallback(() =>
    runMutation({
      method: 'post',
      path: '/api/broadcast/token/regenerate',
      data: {},
      successMsg: 'New Master Broadcast URL generated. Old URLs are revoked.',
      onSuccess: (payload) => {
        if (payload?.streamToken) setStreamToken(String(payload.streamToken));
      }
    }), [runMutation]);

  const addSponsor = useCallback((sponsorPayload) =>
    runMutation({
      method: 'post',
      path: '/api/broadcast/sponsors',
      data: sponsorPayload,
      successMsg: 'Sponsor added to live broadcast.',
      onSuccess: (payload) => {
        if (Array.isArray(payload?.sponsors)) setSponsors(payload.sponsors);
      }
    }), [runMutation]);

  const updateSponsor = useCallback((sponsorId, patch) =>
    runMutation({
      method: 'put',
      path: `/api/broadcast/sponsors/${encodeURIComponent(sponsorId)}`,
      data: patch,
      onSuccess: (payload) => {
        if (Array.isArray(payload?.sponsors)) setSponsors(payload.sponsors);
      }
    }), [runMutation]);

  const deleteSponsor = useCallback((sponsorId) =>
    runMutation({
      method: 'delete',
      path: `/api/broadcast/sponsors/${encodeURIComponent(sponsorId)}`,
      successMsg: 'Sponsor removed.',
      onSuccess: (payload) => {
        if (Array.isArray(payload?.sponsors)) setSponsors(payload.sponsors);
      }
    }), [runMutation]);

  const reorderSponsor = useCallback(async (sponsorId, direction) => {
    const sorted = [...sponsors].sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
    const idx = sorted.findIndex((s) => String(s._id) === String(sponsorId));
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= sorted.length) return;

    const currentItem = sorted[idx];
    const targetItem = sorted[swapIdx];
    const currentOrder = Number(currentItem.order ?? idx);
    const targetOrder = Number(targetItem.order ?? swapIdx);
    const nextCurrentOrder = currentOrder === targetOrder ? swapIdx : targetOrder;
    const nextTargetOrder = currentOrder === targetOrder ? idx : currentOrder;

    await updateSponsor(currentItem._id, { order: nextCurrentOrder });
    await updateSponsor(targetItem._id, { order: nextTargetOrder });
  }, [sponsors, updateSponsor]);

  const masterBroadcastUrl = useMemo(() => {
    if (!normalizedId || !streamToken || typeof window === 'undefined') return '';
    return `${window.location.origin}/broadcast/${normalizedId}?token=${encodeURIComponent(streamToken)}`;
  }, [normalizedId, streamToken]);

  return {
    loading: canLoad ? loading : false,
    saving,
    errorCode,
    errorMessage,
    notice,
    isBroadcastEnabled,
    streamToken,
    broadcastConfig,
    sponsors,
    masterBroadcastUrl,
    reloadConfig: loadStudioConfig,
    updateConfig,
    toggleBroadcast,
    regenerateToken,
    addSponsor,
    updateSponsor,
    deleteSponsor,
    reorderSponsor
  };
}
