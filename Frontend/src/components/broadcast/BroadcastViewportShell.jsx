import { useEffect, useState } from 'react';

const STAGE_WIDTH = 1920;
const STAGE_HEIGHT = 1080;

const computeStageScale = () => {
  if (typeof window === 'undefined') return 1;
  const vw = Math.max(320, window.innerWidth || STAGE_WIDTH);
  const vh = Math.max(180, window.innerHeight || STAGE_HEIGHT);
  return Math.min(vw / STAGE_WIDTH, vh / STAGE_HEIGHT);
};

/**
 * 16:9 1920x1080 transparent OBS / vMix / Prism Browser Source stage.
 * Forces html, body, and #root to transparent background while mounted,
 * scales uniformly to any capture viewport, and renders zero interactive controls.
 */
export default function BroadcastViewportShell({ children }) {
  const [scale, setScale] = useState(computeStageScale);

  useEffect(() => {
    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    const rootEl = document.getElementById('root');

    const prevHtmlBg = htmlEl.style.background;
    const prevHtmlBgColor = htmlEl.style.backgroundColor;
    const prevBodyBg = bodyEl.style.background;
    const prevBodyBgColor = bodyEl.style.backgroundColor;
    const prevRootBg = rootEl ? rootEl.style.background : '';
    const prevRootBgColor = rootEl ? rootEl.style.backgroundColor : '';

    htmlEl.style.setProperty('background', 'transparent', 'important');
    htmlEl.style.setProperty('background-color', 'transparent', 'important');
    bodyEl.style.setProperty('background', 'transparent', 'important');
    bodyEl.style.setProperty('background-color', 'transparent', 'important');
    if (rootEl) {
      rootEl.style.setProperty('background', 'transparent', 'important');
      rootEl.style.setProperty('background-color', 'transparent', 'important');
    }

    const handleResize = () => setScale(computeStageScale());
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      htmlEl.style.background = prevHtmlBg;
      htmlEl.style.backgroundColor = prevHtmlBgColor;
      bodyEl.style.background = prevBodyBg;
      bodyEl.style.backgroundColor = prevBodyBgColor;
      if (rootEl) {
        rootEl.style.background = prevRootBg;
        rootEl.style.backgroundColor = prevRootBgColor;
      }
    };
  }, []);

  return (
    <div
      className="fixed inset-0 overflow-hidden flex items-center justify-center pointer-events-none select-none font-sans"
      style={{ backgroundColor: 'transparent' }}
    >
      <div
        className="relative shrink-0 overflow-hidden"
        style={{
          width: `${STAGE_WIDTH}px`,
          height: `${STAGE_HEIGHT}px`,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
          backgroundColor: 'transparent'
        }}
      >
        <div className="w-full h-full px-10 pt-6 pb-8 flex flex-col justify-between">
          {children}
        </div>
      </div>
    </div>
  );
}
