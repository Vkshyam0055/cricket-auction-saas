import { useEffect, useState } from 'react';

export default function PublicBrandSplash({ isReady = false }) {
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);
  const [unmounted, setUnmounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMinTimeElapsed(true);
    }, 650);
    return () => clearTimeout(timer);
  }, []);

  const isFadingOut = minTimeElapsed && isReady;

  useEffect(() => {
    if (!isFadingOut) return undefined;
    const timer = setTimeout(() => {
      setUnmounted(true);
    }, 320);
    return () => clearTimeout(timer);
  }, [isFadingOut]);

  if (unmounted) return null;

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#0F1419] text-[#F3F6FA] flex flex-col items-center justify-center p-6 transition-opacity duration-300 ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-hidden={isFadingOut}
    >
      <div className="flex flex-col items-center text-center max-w-xs w-full">
        <div className="w-16 h-16 rounded-2xl bg-[#161D26] border border-[#253041] p-1.5 flex items-center justify-center shadow-lg mb-4">
          <img
            src="/branding/clm-app-icon-180.png"
            alt="CricLeagueManager"
            className="w-full h-full object-contain rounded-xl"
          />
        </div>

        <h1 className="text-xl font-bold tracking-tight text-[#F3F6FA]">
          CricLeagueManager
        </h1>
        <p className="text-xs font-medium text-[#8B9BB0] mt-1 tracking-wide">
          Real-Time Cricket Auction Platform
        </p>

        {/* Slim matte progress track */}
        <div className="w-44 h-1 rounded-full bg-[#253041] overflow-hidden mt-6">
          <div
            className={`h-full rounded-full bg-[#D99B26] transition-all duration-500 ease-out ${
              isFadingOut ? 'w-full' : 'w-2/3 animate-pulse'
            }`}
          />
        </div>
      </div>
    </div>
  );
}
