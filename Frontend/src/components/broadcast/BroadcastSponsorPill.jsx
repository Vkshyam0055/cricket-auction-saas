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
      className={`inline-flex items-center gap-3 rounded-2xl border px-4 py-2.5 shadow-2xl shrink-0 ${theme.surfaceChip}`}
    >
      <div className="flex flex-col leading-none">
        <span className={`text-xs font-black uppercase tracking-[0.16em] ${theme.goldAccent}`}>
          {current.label || 'Presented By'}
        </span>
        {!compact ? (
          <span className={`text-base font-black truncate max-w-[200px] mt-1 ${theme.headingText}`}>
            {current.name}
          </span>
        ) : null}
      </div>

      {showImage ? (
        <div className="h-11 min-w-[56px] max-w-[150px] rounded-xl bg-white px-2.5 py-1 flex items-center justify-center overflow-hidden border border-white/25">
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
