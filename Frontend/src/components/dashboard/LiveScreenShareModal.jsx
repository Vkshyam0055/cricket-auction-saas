import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Lock,
  MessageCircle,
  Monitor,
  Radio,
  Share2,
  Smartphone,
  X
} from 'lucide-react';
import { apiRequest } from '../../utils/apiClient';
import { getEffectivePlanPolicy } from '../../utils/planHelper';

const copyTextWithFallback = async (text) => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.opacity = '0';
  document.body.appendChild(textArea);
  textArea.select();
  const copied = document.execCommand('copy');
  document.body.removeChild(textArea);
  if (!copied) throw new Error('Clipboard copy failed');
};

export default function LiveScreenShareModal({
  open,
  onClose,
  tournament,
  onUpdateTournament,
  canLiveStreaming
}) {
  const navigate = useNavigate();
  const [copiedTarget, setCopiedTarget] = useState(null);
  const [isTogglingAccess, setIsTogglingAccess] = useState(false);
  const [toggleError, setToggleError] = useState('');

  const resolvedCanLiveStreaming = typeof canLiveStreaming === 'boolean'
    ? canLiveStreaming
    : Boolean(
        getEffectivePlanPolicy(
          localStorage.getItem('organizerPlan') || 'Free',
          localStorage.getItem('organizerRole') || 'Organizer'
        ).canLiveStreaming
      );

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open || !tournament?._id) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const projectorUrl = `${origin}/live/${tournament._id}`;
  const mobileUrl = `${origin}/tournament/${tournament._id}`;
  const isPublicEnabled = tournament.isPublicLiveEnabled !== false;
  const tournamentName = tournament.name || 'Cricket Auction';
  const canWebShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async (key, url) => {
    try {
      await copyTextWithFallback(url);
      setCopiedTarget(key);
      setTimeout(() => {
        setCopiedTarget((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      setToggleError('Could not copy link automatically. Please copy the URL from the box.');
    }
  };

  const handleShare = async (key, title, text, url) => {
    if (canWebShare) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch {
        // Fallback to copy if share sheet dismissed
      }
    }
    handleCopy(key, url);
  };

  const handleWhatsAppShare = () => {
    const message = `Follow ${tournamentName} live squads, players & auction bids:\n${mobileUrl}`;
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleTogglePublicAccess = async () => {
    if (isTogglingAccess) return;
    setIsTogglingAccess(true);
    setToggleError('');

    const nextValue = !isPublicEnabled;
    try {
      const token = localStorage.getItem('token');
      const res = await apiRequest({
        method: 'patch',
        path: '/api/tournament/public-live-status',
        data: {
          tournamentId: tournament._id,
          isPublicLiveEnabled: nextValue
        },
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      const resolvedEnabled =
        res?.data?.data?.isPublicLiveEnabled !== undefined
          ? Boolean(res.data.data.isPublicLiveEnabled)
          : nextValue;

      onUpdateTournament?.({
        ...tournament,
        isPublicLiveEnabled: resolvedEnabled
      });
    } catch (error) {
      setToggleError(
        error?.response?.data?.message || 'Unable to update public access right now.'
      );
    } finally {
      setIsTogglingAccess(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="live-screen-modal-title"
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden text-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <div>
            <h2 id="live-screen-modal-title" className="text-base sm:text-lg font-black text-slate-900">
              Live Screen & Public Links
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Separate read-only links for Projector display and Mobile spectators (no login required).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors"
            aria-label="Close Live Screen Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
          {/* Public Access ON/OFF Strip */}
          <div className={`p-3.5 rounded-xl border ${isPublicEnabled ? 'bg-emerald-50/70 border-emerald-200' : 'bg-amber-50/80 border-amber-200'}`}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${isPublicEnabled ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                  {isPublicEnabled ? <Globe className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900">
                    Public Live Access: {isPublicEnabled ? 'ON' : 'OFF'}
                  </div>
                  <p className="text-xs text-slate-600">
                    {isPublicEnabled
                      ? 'Anyone with the links below can view read-only updates.'
                      : 'Public spectator links are currently paused for viewers.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={isPublicEnabled}
                aria-label="Toggle Public Live Access"
                disabled={isTogglingAccess}
                onClick={handleTogglePublicAccess}
                className={`relative inline-flex h-7 w-14 shrink-0 items-center rounded-full transition-colors ${
                  isPublicEnabled ? 'bg-emerald-600' : 'bg-slate-300'
                } ${isTogglingAccess ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    isPublicEnabled ? 'translate-x-8' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {toggleError ? (
              <p className="mt-2 text-xs font-semibold text-rose-600">{toggleError}</p>
            ) : null}
          </div>

          {/* Option 1: Live Screen for Projector */}
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                <Monitor className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-black text-slate-900">
                  Live Screen for Projector
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Projector / Smart TV display • No login • Controlled from Control Panel
                </p>
              </div>
            </div>

            <div className="px-3 py-2 rounded-lg bg-white border border-slate-200 font-mono text-xs text-slate-700 truncate select-all">
              {projectorUrl}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => window.open(projectorUrl, '_blank', 'noopener,noreferrer')}
                className="min-h-[38px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open</span>
              </button>

              <button
                type="button"
                onClick={() => handleCopy('projector', projectorUrl)}
                className="min-h-[38px] px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {copiedTarget === 'projector' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  handleShare(
                    'projector',
                    `${tournamentName} • Live Projector Screen`,
                    `Open ${tournamentName} Live Projector Display:`,
                    projectorUrl
                  )
                }
                className="min-h-[38px] px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </button>
            </div>
          </div>

          {/* Option 2: Live Screen for Mobile Phone */}
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-black text-slate-900">
                  Live Screen for Mobile Phone
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Spectator & Tournament Hub • Pre-Auction + Live • Read-Only, No login
                </p>
              </div>
            </div>

            <div className="px-3 py-2 rounded-lg bg-white border border-slate-200 font-mono text-xs text-slate-700 truncate select-all">
              {mobileUrl}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => window.open(mobileUrl, '_blank', 'noopener,noreferrer')}
                className="min-h-[38px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open</span>
              </button>

              <button
                type="button"
                onClick={() => handleCopy('mobile', mobileUrl)}
                className="min-h-[38px] px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {copiedTarget === 'mobile' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleWhatsAppShare}
                className="min-h-[38px] px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </button>

              {canWebShare && (
                <button
                  type="button"
                  onClick={() =>
                    handleShare(
                      'mobile',
                      `${tournamentName} • Live Auction Hub`,
                      `Follow ${tournamentName} squads, players & live bids:`,
                      mobileUrl
                    )
                  }
                  className="min-h-[38px] px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share</span>
                </button>
              )}
            </div>
          </div>

          {/* Option 3: Live Streaming Studio (OBS / vMix / Prism) */}
          <div className="p-4 rounded-2xl border border-amber-200/90 bg-amber-50/40 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
                <Radio className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-black text-slate-900">
                    Live Streaming Studio
                  </h3>
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-900 text-amber-300">
                    OBS / vMix / Prism
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  YouTube, Facebook &amp; More • OBS / vMix / Prism
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  Professional transparent broadcast graphics for YouTube &amp; Facebook Live via OBS, vMix, or Prism Live Mobile.
                </p>
              </div>
            </div>

            {resolvedCanLiveStreaming ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate('/live-studio');
                  }}
                  className="min-h-[38px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Live Streaming Studio</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-100/80 border border-amber-300 text-amber-900 text-xs font-bold">
                <Lock className="w-4 h-4 shrink-0" />
                <span>Plan Feature Locked — Upgrade your plan to unlock Live Streaming Studio.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
