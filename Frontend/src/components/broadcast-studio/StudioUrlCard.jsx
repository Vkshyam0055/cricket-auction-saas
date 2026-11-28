import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  MessageCircle,
  RefreshCw,
  Share2
} from 'lucide-react';

const copyToClipboard = async (text) => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(ta);
  if (!ok) throw new Error('Clipboard copy failed');
};

export default function StudioUrlCard({
  tournamentName,
  masterBroadcastUrl,
  isBroadcastEnabled,
  saving,
  onToggleBroadcast,
  onRegenerateToken
}) {
  const [revealToken, setRevealToken] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmRegen, setConfirmRegen] = useState(false);

  const maskedUrl = masterBroadcastUrl
    ? masterBroadcastUrl.replace(/(\?token=).+$/, '$1••••••••••••••••••••')
    : '';
  const displayUrl = revealToken ? masterBroadcastUrl : maskedUrl;
  const canWebShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async () => {
    if (!masterBroadcastUrl) return;
    try {
      await copyToClipboard(masterBroadcastUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard denial
    }
  };

  const handleSendToPhone = async () => {
    if (!masterBroadcastUrl) return;
    const message = `${tournamentName || 'Cricket Auction'} — Master Broadcast Overlay URL (Prism Live / OBS):\n${masterBroadcastUrl}`;
    if (canWebShare) {
      try {
        await navigator.share({
          title: `${tournamentName || 'Cricket Auction'} • Broadcast Overlay URL`,
          text: message,
          url: masterBroadcastUrl
        });
        return;
      } catch {
        // Fallback to WhatsApp share
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  };

  const handleConfirmRegenerate = async () => {
    await onRegenerateToken();
    setConfirmRegen(false);
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5 space-y-4 shadow-xl">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
            <Link2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider text-white">
              Master Broadcast URL
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              1920x1080 • 100% Transparent • Single URL for OBS, vMix &amp; Prism Mobile
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isBroadcastEnabled}
          disabled={saving}
          onClick={() => onToggleBroadcast(!isBroadcastEnabled)}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-black uppercase tracking-wider border transition cursor-pointer shrink-0 ${
            isBroadcastEnabled
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
              : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
          } ${saving ? 'opacity-60 cursor-not-allowed' : ''}`}
        >
          <span className={`w-2 h-2 rounded-full ${isBroadcastEnabled ? 'bg-emerald-400' : 'bg-amber-400'}`} />
          <span>{isBroadcastEnabled ? 'Broadcast ON' : 'Broadcast OFF'}</span>
        </button>
      </div>

      {/* Masked URL Box */}
      <div className="flex items-center gap-2 rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5">
        <code className="flex-1 min-w-0 font-mono text-xs text-slate-200 truncate select-all">
          {displayUrl || 'Loading secure stream link...'}
        </code>
        <button
          type="button"
          onClick={() => setRevealToken((prev) => !prev)}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer shrink-0"
          aria-label={revealToken ? 'Hide stream token' : 'Show stream token'}
          title={revealToken ? 'Hide token' : 'Show token'}
        >
          {revealToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>

      {/* Primary Actions */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleCopy}
          disabled={!masterBroadcastUrl}
          className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied URL' : 'Copy Link'}</span>
        </button>

        <button
          type="button"
          onClick={() => masterBroadcastUrl && window.open(masterBroadcastUrl, '_blank', 'noopener,noreferrer')}
          disabled={!masterBroadcastUrl}
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Open Fullscreen Preview</span>
        </button>

        <button
          type="button"
          onClick={handleSendToPhone}
          disabled={!masterBroadcastUrl}
          className="px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
        >
          {canWebShare ? <Share2 className="w-3.5 h-3.5" /> : <MessageCircle className="w-3.5 h-3.5" />}
          <span>Send to Phone / WhatsApp</span>
        </button>
      </div>

      {/* Revoke / Regenerate Control */}
      <div className="pt-2 border-t border-slate-800">
        {!confirmRegen ? (
          <button
            type="button"
            disabled={saving}
            onClick={() => setConfirmRegen(true)}
            className="text-xs font-bold text-slate-400 hover:text-amber-300 inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Regenerate Secret Link</span>
          </button>
        ) : (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 space-y-2.5">
            <p className="text-xs font-semibold text-amber-200 leading-relaxed">
              Regenerating will immediately disconnect any active OBS, vMix, or Prism Live streams using the old URL.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={handleConfirmRegenerate}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-50"
              >
                Confirm Regenerate
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => setConfirmRegen(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
