import { useState, useEffect } from 'react';
import { ArrowUpRight, Check, Image as ImageIcon, MapPin, RefreshCw, Share2, X } from 'lucide-react';
import { getInitials, getPhaseMeta } from './publicHubUtils';

const copyUrlFallback = async (text) => {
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
  if (!copied) throw new Error('Copy failed');
};

export default function PublicMobileHeader({
  tournament,
  phase = 'pre-auction',
  connectionStatus = 'connected',
  onRefresh
}) {
  const [logoFailed, setLogoFailed] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [showPosterModal, setShowPosterModal] = useState(false);

  const phaseMeta = getPhaseMeta(phase);
  const tournamentName = tournament?.name || 'Cricket Auction';
  const hasPoster = Boolean(tournament?.tournamentPoster);

  useEffect(() => {
    if (!showPosterModal) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowPosterModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showPosterModal]);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${tournamentName} • Live Auction Hub`,
          text: `Follow ${tournamentName} auction squads, players & live bids:`,
          url: shareUrl
        });
        return;
      } catch {
        // Fallback to copy if share dialog dismissed or unsupported context
      }
    }

    try {
      await copyUrlFallback(shareUrl);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2000);
    } catch {
      // Ignore silent clipboard failure
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-[#161D26] border-b border-[#253041]">
        {/* Platform Brand Bar (~36px) */}
        <div className="h-9 px-3.5 bg-[#0B0F14] border-b border-[#253041] flex items-center justify-between gap-2">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 min-w-0 group"
          >
            <img
              src="/branding/clm-app-icon-180.png"
              alt="CricLeagueManager"
              className="w-5 h-5 rounded object-contain shrink-0"
            />
            <span className="text-xs font-bold tracking-tight text-[#F3F6FA] group-hover:text-[#D99B26] transition-colors truncate">
              CricLeagueManager
            </span>
          </a>

          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8B9BB0] hover:text-[#F3F6FA] transition-colors shrink-0"
          >
            <span>Host Auction</span>
            <ArrowUpRight className="w-3 h-3" />
          </a>
        </div>

        <div className="px-3.5 py-2.5 flex items-center justify-between gap-2.5">
          {/* Tournament Identity */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#0F1419] border border-[#253041] flex items-center justify-center overflow-hidden shrink-0">
              {tournament?.logoUrl && !logoFailed ? (
                <img
                  src={tournament.logoUrl}
                  alt={tournamentName}
                  className="w-full h-full object-contain bg-white p-0.5"
                  onError={() => setLogoFailed(true)}
                />
              ) : (
                <span className="text-xs font-bold tracking-wider text-[#F3F6FA]">
                  {getInitials(tournamentName, 'CA')}
                </span>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-sm sm:text-base font-bold text-[#F3F6FA] truncate leading-tight">
                  {tournamentName}
                </h1>
                <span
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border shrink-0 ${phaseMeta.badgeClass}`}
                >
                  {phaseMeta.showPulseDot && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E11D48] animate-pulse" />
                  )}
                  <span>{phaseMeta.label}</span>
                </span>
              </div>

              {tournament?.venue ? (
                <div className="flex items-center gap-1 text-[11px] text-[#8B9BB0] mt-0.5 truncate">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span className="truncate">{tournament.venue}</span>
                </div>
              ) : null}
            </div>
          </div>

          {/* Utility Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            {hasPoster && (
              <button
                type="button"
                onClick={() => setShowPosterModal(true)}
                className="min-h-[36px] min-w-[36px] px-2 rounded-lg bg-[#0F1419] border border-[#253041] text-[#8B9BB0] hover:text-[#F3F6FA] flex items-center justify-center transition-colors"
                aria-label="View Tournament Poster"
                title="View Tournament Poster"
              >
                <ImageIcon className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onRefresh}
              className="min-h-[36px] min-w-[36px] rounded-lg bg-[#0F1419] border border-[#253041] text-[#8B9BB0] hover:text-[#F3F6FA] flex items-center justify-center transition-colors"
              aria-label="Refresh Tournament Data"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="min-h-[36px] px-2.5 rounded-lg bg-[#0F1419] border border-[#253041] text-[#F3F6FA] hover:border-[#3A4B63] flex items-center gap-1.5 text-xs font-semibold transition-colors"
              aria-label="Share Public Tournament Link"
              title="Share Link"
            >
              {copiedNotice ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#10B981]" />
                  <span className="text-[#10B981]">Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-[#8B9BB0]" />
                  <span className="hidden sm:inline">Share</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Non-intrusive Reconnection Strip */}
        {connectionStatus === 'reconnecting' && (
          <div className="bg-[#D99B26]/10 border-t border-[#D99B26]/30 px-3.5 py-1 text-[11px] font-medium text-[#FBBF24] flex items-center justify-between">
            <span>Reconnecting to live stream...</span>
            <button
              type="button"
              onClick={onRefresh}
              className="underline font-semibold"
            >
              Retry
            </button>
          </div>
        )}
      </header>

      {/* Poster Lightbox Modal */}
      {showPosterModal && hasPoster && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setShowPosterModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Tournament Poster"
        >
          <div
            className="relative max-w-md w-full bg-[#161D26] border border-[#253041] rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#253041]">
              <span className="text-xs font-bold uppercase tracking-wider text-[#F3F6FA]">
                Tournament Poster
              </span>
              <button
                type="button"
                onClick={() => setShowPosterModal(false)}
                className="p-1.5 rounded-lg text-[#8B9BB0] hover:text-[#F3F6FA] hover:bg-[#253041]/50"
                aria-label="Close Poster"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 bg-[#0F1419] flex items-center justify-center max-h-[75vh]">
              <img
                src={tournament.tournamentPoster}
                alt={`${tournamentName} Poster`}
                className="max-h-[70vh] w-auto rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
