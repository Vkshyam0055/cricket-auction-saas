import { useEffect, useState } from 'react';

/**
 * Shared rotating sponsor pill for broadcast header and overlay headers.
 */
export default function BroadcastSponsorPill({
  sponsors = [],
  rotationSec = 8,
  theme,
  compact = false
}) {
  const activeSponsors = Array.isArray(sponsors) ? sponsors.filter((s) => s && s.logoUrl) : [];
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedLogo, setFailedLogo] = useState('');

  useEffect(() => {
    if (activeSponsors.length <= 1) return undefined;
    const intervalMs = Math.max(3, Number(rotationSec || 8)) * 1000;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % activeSponsors.length);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [activeSponsors.length, rotationSec]);

  if (activeSponsors.length === 0) return null;

  const current = activeSponsors[activeIndex % activeSponsors.length];
  const showImage = Boolean(current.logoUrl && failedLogo !== current.logoUrl);

  return (
    <div
      className={`inline-flex items-center gap-3 rounded-xl border px-3.5 py-2 shadow-lg ${theme.surfaceChip}`}
    >
      <div className="flex flex-col leading-none">
        <span className={`text-[11px] font-black uppercase tracking-[0.18em] ${theme.goldAccent}`}>
          {current.label || 'Presented By'}
        </span>
        {!compact ? (
          <span className={`text-sm font-extrabold truncate max-w-[180px] mt-0.5 ${theme.headingText}`}>
            {current.name}
          </span>
        ) : null}
      </div>

      {showImage ? (
        <div className="h-10 min-w-[48px] max-w-[140px] rounded-lg bg-white/95 px-2 py-1 flex items-center justify-center overflow-hidden border border-white/20">
          <img
            src={current.logoUrl}
            alt={current.name}
            onError={() => setFailedLogo(current.logoUrl)}
            className="max-h-full max-w-full object-contain"
          />
        </div>
      ) : null}
    </div>
  );
}
