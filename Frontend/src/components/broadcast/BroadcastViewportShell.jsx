import { useEffect, useState } from 'react';

const LANDSCAPE_WIDTH = 1920;
const LANDSCAPE_HEIGHT = 1080;
const PORTRAIT_WIDTH = 1080;
const PORTRAIT_HEIGHT = 1920;

const detectViewportOrientation = () => {
  if (typeof window === 'undefined') return 'landscape';
  return window.innerWidth < window.innerHeight ? 'portrait' : 'landscape';
};

const computeStageMetrics = (orientation) => {
  const stageWidth = orientation === 'portrait' ? PORTRAIT_WIDTH : LANDSCAPE_WIDTH;
  const stageHeight = orientation === 'portrait' ? PORTRAIT_HEIGHT : LANDSCAPE_HEIGHT;
  if (typeof window === 'undefined') {
    return { stageWidth, stageHeight, scale: 1 };
  }
  const vw = Math.max(240, window.innerWidth || stageWidth);
  const vh = Math.max(240, window.innerHeight || stageHeight);
  return {
    stageWidth,
    stageHeight,
    scale: Math.min(vw / stageWidth, vh / stageHeight)
  };
};

/**
 * Auto-orienting 16:9 (1920x1080) / 9:16 (1080x1920) transparent OBS / vMix / Prism Browser Source stage.
 * Forces html, body, and #root to transparent background while mounted on /broadcast/:tournamentId,
 * updates dynamically on resize/orientationchange, and renders zero interactive controls.
 */
export default function BroadcastViewportShell({ children, forcedOrientation }) {
  const [viewportOrientation, setViewportOrientation] = useState(detectViewportOrientation);
  const orientation = forcedOrientation || viewportOrientation;
  const [metrics, setMetrics] = useState(() => computeStageMetrics(orientation));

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

    const syncViewport = () => {
      const nextOrientation = forcedOrientation || detectViewportOrientation();
      setViewportOrientation(nextOrientation);
      setMetrics(computeStageMetrics(nextOrientation));
    };

    syncViewport();
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);

    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      htmlEl.style.background = prevHtmlBg;
      htmlEl.style.backgroundColor = prevHtmlBgColor;
      bodyEl.style.background = prevBodyBg;
      bodyEl.style.backgroundColor = prevBodyBgColor;
      if (rootEl) {
        rootEl.style.background = prevRootBg;
        rootEl.style.backgroundColor = prevRootBgColor;
      }
    };
  }, [forcedOrientation]);

  const paddingClass = orientation === 'portrait'
    ? 'px-6 pt-8 pb-12'
    : 'px-10 pt-6 pb-8';

  return (
    <div
      className="fixed inset-0 overflow-hidden flex items-center justify-center pointer-events-none select-none font-sans"
      style={{ backgroundColor: 'transparent' }}
    >
      <div
        className="relative shrink-0 overflow-hidden"
        style={{
          width: `${metrics.stageWidth}px`,
          height: `${metrics.stageHeight}px`,
          transform: `scale(${metrics.scale})`,
          transformOrigin: 'center center',
          backgroundColor: 'transparent'
        }}
      >
        <div className={`w-full h-full ${paddingClass} flex flex-col justify-between`}>
          {typeof children === 'function' ? children(orientation) : children}
        </div>
      </div>
    </div>
  );
}
