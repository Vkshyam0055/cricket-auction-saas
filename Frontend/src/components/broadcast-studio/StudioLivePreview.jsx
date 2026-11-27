import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Grid, Monitor, Smartphone, Tv } from 'lucide-react';
import { useBroadcastStream } from '../../hooks/useBroadcastStream';
import { createTeamResolver } from '../live-screen/teamResolver';
import { deriveLiveStageState } from '../live-screen/liveStageState';
import { getBroadcastTheme } from '../broadcast/broadcastThemeRegistry';
import BroadcastSceneRenderer from '../broadcast/BroadcastSceneRenderer';

const CHECKER_STYLE = {
  backgroundColor: '#0f172a',
  backgroundImage:
    'linear-gradient(45deg, #1e293b 25%, transparent 25%), linear-gradient(-45deg, #1e293b 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1e293b 75%), linear-gradient(-45deg, transparent 75%, #1e293b 75%)',
  backgroundSize: '28px 28px',
  backgroundPosition: '0 0, 0 14px, 14px -14px, -14px 0px'
};

const CAMERA_STAGE_STYLE = {
  background:
    'radial-gradient(circle at 50% 35%, #233046 0%, #111827 58%, #070b12 100%)'
};

/**
 * Isolated 16:9 Landscape / 9:16 Portrait scaled preview inside Studio.
 * Backdrop hint stays strictly at z-0 behind z-10 opaque broadcast panels,
 * and global document/body backgrounds are never touched.
 */
export default function StudioLivePreview({
  tournamentId,
  streamToken,
  isBroadcastEnabled,
  studioConfig,
  studioSponsors
}) {
  const [backdropMode, setBackdropMode] = useState('camera');
  const [previewOrientation, setPreviewOrientation] = useState('landscape');
  const [scale, setScale] = useState(0.42);
  const containerRef = useRef(null);

  const isPortrait = previewOrientation === 'portrait';
  const stageWidth = isPortrait ? 1080 : 1920;
  const stageHeight = isPortrait ? 1920 : 1080;

  const activeToken = isBroadcastEnabled && streamToken ? streamToken : '';
  const {
    tournament,
    teams,
    players,
    currentPlayer,
    liveBid,
    liveTeam,
    liveTeamData,
    playerStatus,
    isAwaitingTeam,
    biddingActive,
    biddingPaused,
    isOperatorOnline,
    broadcastConfig: streamConfig,
    sponsors: streamSponsors,
    broadcastStats,
    broadcastTeams,
    breakSnapshot
  } = useBroadcastStream(tournamentId, activeToken);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const updateScale = () => {
      const width = el.clientWidth || (isPortrait ? 330 : 800);
      setScale(width / stageWidth);
    };

    updateScale();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateScale);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [isPortrait, stageWidth]);

  const effectiveConfig = studioConfig || streamConfig;
  const effectiveSponsors = Array.isArray(studioSponsors)
    ? studioSponsors.filter((s) => s && s.isActive !== false && s.logoUrl)
    : streamSponsors;

  const { resolveTeam, getTeamFullName, getTeamShortName, getTeamLogo } = useMemo(
    () => createTeamResolver(teams),
    [teams]
  );

  const activeBidderTeam = !isAwaitingTeam && (liveTeam || liveTeamData)
    ? (resolveTeam(liveTeamData) || resolveTeam(liveTeam) || liveTeamData)
    : null;

  const leadingTeam = activeBidderTeam
    ? {
        fullName: getTeamFullName(activeBidderTeam) || liveTeam || '',
        shortName: getTeamShortName(activeBidderTeam),
        logoUrl: getTeamLogo(activeBidderTeam)
      }
    : null;

  const stageState = useMemo(
    () =>
      deriveLiveStageState({
        currentPlayer,
        liveBid,
        liveTeam,
        isAwaitingTeam,
        biddingActive,
        biddingPaused,
        playerStatus,
        isOperatorOnline
      }),
    [currentPlayer, liveBid, liveTeam, isAwaitingTeam, biddingActive, biddingPaused, playerStatus, isOperatorOnline]
  );

  const theme = getBroadcastTheme(effectiveConfig?.themeId);
  const isCleanCamera = effectiveConfig?.activeScene === 'clean-camera';

  const statusBadge = !isBroadcastEnabled
    ? { label: 'BROADCAST PAUSED', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/40' }
    : isCleanCamera
      ? { label: 'CLEAN CAMERA ACTIVE', cls: 'bg-slate-700/60 text-slate-200 border-slate-600' }
      : { label: 'LIVE PREVIEW', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 overflow-hidden shadow-xl">
      <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2.5 bg-slate-950/60">
        <div className="flex items-center gap-2.5">
          <Tv className="w-4 h-4 text-amber-400" />
          <h2 className="text-sm font-black uppercase tracking-wider text-white">
            Broadcast Preview
          </h2>
          <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wider ${statusBadge.cls}`}>
            {statusBadge.label}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 16:9 Landscape / 9:16 Portrait Preview Switch */}
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setPreviewOrientation('landscape')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                !isPortrait ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>16:9</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewOrientation('portrait')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                isPortrait ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>9:16</span>
            </button>
          </div>

          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setBackdropMode('camera')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                backdropMode === 'camera' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Simulated Camera</span>
            </button>
            <button
              type="button"
              onClick={() => setBackdropMode('checker')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                backdropMode === 'checker' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Transparent Grid</span>
            </button>
          </div>
        </div>
      </div>

      <div className={isPortrait ? 'bg-slate-950/70 py-3 px-4' : ''}>
        <div
          ref={containerRef}
          className={`relative overflow-hidden ${
            isPortrait
              ? 'w-full max-w-[330px] aspect-[9/16] mx-auto rounded-xl border border-slate-700/80 shadow-2xl'
              : 'w-full aspect-video'
          }`}
          style={backdropMode === 'checker' ? CHECKER_STYLE : CAMERA_STAGE_STYLE}
        >
          {backdropMode === 'camera' ? (
            <div className="absolute inset-0 z-0 flex items-center justify-center pointer-events-none px-4 text-center">
              <span className="text-[11px] font-black uppercase tracking-[0.26em] text-slate-600/70">
                Live Camera Feed Layer (OBS / vMix / Prism)
              </span>
            </div>
          ) : null}

          {!isBroadcastEnabled ? (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/80 p-4 text-center">
              <div className="max-w-sm rounded-xl border border-amber-500/40 bg-slate-900 px-5 py-4">
                <p className="text-sm font-black text-amber-300 uppercase tracking-wider">
                  Broadcast Stream Paused
                </p>
                <p className="text-xs text-slate-300 mt-1">
                  Turn Broadcast ON in the Master URL panel to resume the transparent overlay feed.
                </p>
              </div>
            </div>
          ) : (
            <div
              className="absolute top-0 left-0 z-10 pointer-events-none select-none overflow-hidden"
              style={{
                width: `${stageWidth}px`,
                height: `${stageHeight}px`,
                transform: `scale(${scale})`,
                transformOrigin: 'top left'
              }}
            >
              <div className={`w-full h-full ${isPortrait ? 'px-6 pt-8 pb-12' : 'px-10 pt-6 pb-8'} flex flex-col justify-between`}>
                <BroadcastSceneRenderer
                  orientation={previewOrientation}
                  broadcastConfig={effectiveConfig}
                  tournament={tournament}
                  sponsors={effectiveSponsors}
                  broadcastStats={broadcastStats}
                  broadcastTeams={broadcastTeams}
                  currentPlayer={currentPlayer}
                  liveBid={liveBid}
                  isAwaitingTeam={isAwaitingTeam}
                  playerStatus={playerStatus}
                  stageState={stageState}
                  leadingTeam={leadingTeam}
                  teams={teams}
                  players={players}
                  breakSnapshot={breakSnapshot}
                  theme={theme}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
