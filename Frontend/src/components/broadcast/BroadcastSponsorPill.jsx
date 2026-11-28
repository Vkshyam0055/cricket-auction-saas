import { useEffect, useState } from 'react';

/**
 * Shared rotating sponsor pill for broadcast header and overlay headers.
 * Elevated visual weight: bold "PRESENTED BY" label, clean white logo slab,
 * subtle gold border shimmer to draw the eye without distracting.
 */
export default function BroadcastSponsorPill({
  sponsors = [],
  rotationSec = 8,
  theme,
  compact = false,
}) {
  const activeSponsors = Array.isArray(sponsors)
    ? sponsors.filter((s) => s && s.logoUrl)
    : [];
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedLogo, setFailedLogo]   = useState('');

  useEffect(() => {
    if (activeSponsors.length <= 1) return undefined;
    const intervalMs = Math.max(3, Number(rotationSec || 8)) * 1000;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % activeSponsors.length);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [activeSponsors.length, rotationSec]);

  if (activeSponsors.length === 0) return null;

  const current   = activeSponsors[activeIndex % activeSponsors.length];
  const showImage = Boolean(current.logoUrl && failedLogo !== current.logoUrl);

  return (
    <div
      className={`
        inline-flex items-center gap-3 rounded-2xl border shadow-2xl shrink-0 overflow-hidden
        ${theme.surfaceChip}
      `}
    >
      {/* Gold left accent stripe */}
      <div className="self-stretch w-1 shrink-0 bg-[#EAB308]" />

      <div className="flex items-center gap-3 py-2.5 pr-4">
        <div className="flex flex-col leading-none">
          <span className={`text-[0.65rem] font-black uppercase tracking-[0.20em] ${theme.goldAccent}`}>
            {current.label || 'Presented By'}
          </span>
          {!compact ? (
            <span className={`text-sm font-black truncate max-w-[180px] mt-0.5 ${theme.headingText}`}>
              {current.name}
            </span>
          ) : null}
        </div>

        {showImage ? (
          <div className="h-10 min-w-[52px] max-w-[130px] rounded-lg bg-white px-2.5 py-1 flex items-center justify-center overflow-hidden border border-white/[0.25]">
            <img
              src={current.logoUrl}
              alt={current.name}
              onError={() => setFailedLogo(current.logoUrl)}
              className="max-h-full max-w-full object-contain"
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
