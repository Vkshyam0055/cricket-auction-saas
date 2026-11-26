import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { usePublicAuctionStream } from '../hooks/usePublicAuctionStream';
import { DISPLAY_MODES } from '../components/live-screen/liveScreenConstants';
import { createTeamResolver } from '../components/live-screen/teamResolver';
import BreakViewRenderer from '../components/live-screen/BreakViewRenderer';
import LiveAuctionStage from '../components/live-screen/LiveAuctionStage';
import SoldUnsoldOverlay from '../components/live-screen/SoldUnsoldOverlay';
import PublicBrandSplash from '../components/public-hub/PublicBrandSplash';

const ERROR_COPY = {
  PUBLIC_LIVE_DISABLED: {
    badge: 'Access Paused',
    title: 'Public Live Screen Disabled',
    accent: 'border-amber-500/40 bg-amber-500/10 text-amber-300'
  },
  TOURNAMENT_NOT_FOUND: {
    badge: '404 Not Found',
    title: 'Tournament Not Found',
    accent: 'border-rose-500/40 bg-rose-500/10 text-rose-300'
  },
  INVALID_TOURNAMENT_ID: {
    badge: 'Invalid Link',
    title: 'Invalid Projector Link',
    accent: 'border-rose-500/40 bg-rose-500/10 text-rose-300'
  },
  RATE_LIMITED: {
    badge: 'Busy Moment',
    title: 'Temporarily Rate Limited',
    accent: 'border-amber-500/40 bg-amber-500/10 text-amber-300'
  },
  NETWORK_ERROR: {
    badge: 'Offline',
    title: 'Connection Interrupted',
    accent: 'border-slate-600 bg-slate-800/80 text-slate-200'
  }
};

function PublicProjectorScreen() {
  const { tournamentId } = useParams();
  const {
    loading,
    errorCode,
    errorMessage,
    connectionStatus,
    tournament,
    teams,
    currentPlayer,
    liveBid,
    liveTeam,
    liveTeamData,
    playerStatus,
    isAwaitingTeam,
    screenConfig,
    breakSnapshot,
    refresh
  } = usePublicAuctionStream(tournamentId);

  const {
    resolveTeam,
    getTeamFullName,
    getTeamShortName,
    getTeamLogo
  } = useMemo(() => createTeamResolver(teams), [teams]);

  const activeBidderTeam = (liveTeam || liveTeamData)
    ? (resolveTeam(liveTeamData) || resolveTeam(liveTeam) || liveTeamData)
    : null;
  const activeBidderLogo = activeBidderTeam ? getTeamLogo(activeBidderTeam) : '';
  const activeBidderShortName = activeBidderTeam ? getTeamShortName(activeBidderTeam) : '';
  const activeBidderFullName = activeBidderTeam ? (getTeamFullName(activeBidderTeam) || liveTeam || '') : '';

  const {
    displayMode,
    layout,
    photoSize,
    screenView,
    breakView,
    selectedSquadTeam
  } = screenConfig;

  const modeTheme = DISPLAY_MODES[displayMode] || DISPLAY_MODES.night;
  const isRetriable = errorCode === 'NETWORK_ERROR' || errorCode === 'RATE_LIMITED';
  const watermarkClass = displayMode === 'night'
    ? 'bg-slate-950/65 border-white/15 text-white/80'
    : 'bg-white/80 border-slate-300/80 text-slate-700';

  const brandWatermark = (
    <div
      className={`pointer-events-none select-none fixed bottom-2.5 right-3.5 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full border shadow-sm opacity-85 ${watermarkClass}`}
    >
      <img
        src="/branding/clm-app-icon-180.png"
        alt="CricLeagueManager"
        className="w-3.5 h-3.5 rounded-sm object-contain"
      />
      <span className="text-[10px] font-bold tracking-wide">CricLeagueManager</span>
    </div>
  );

  if (loading) {
    return (
      <>
        <PublicBrandSplash isReady={false} />
        <div className="h-screen max-h-screen w-screen max-w-screen overflow-hidden bg-[#0F1419]" />
      </>
    );
  }

  if (errorCode) {
    const copy = ERROR_COPY[errorCode] || ERROR_COPY.NETWORK_ERROR;
    return (
      <>
        <PublicBrandSplash isReady />
        <div className="h-screen max-h-screen w-screen max-w-screen overflow-hidden bg-slate-950 text-white flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-3xl border border-slate-800 bg-slate-900/90 p-8 text-center shadow-2xl">
            <span className={`inline-block text-xs font-black uppercase tracking-widest px-3 py-1 rounded-full border mb-4 ${copy.accent}`}>
              {copy.badge}
            </span>
            <h1 className="text-2xl lg:text-3xl font-black tracking-tight text-white mb-3">
              {copy.title}
            </h1>
            <p className="text-sm lg:text-base text-slate-300 leading-relaxed">
              {errorMessage}
            </p>
            {isRetriable && (
              <button
                type="button"
                onClick={refresh}
                className="mt-6 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm px-6 py-2.5 rounded-xl transition cursor-pointer"
              >
                Retry Connection
              </button>
            )}
          </div>
        </div>
      </>
    );
  }

  if (!currentPlayer && screenView === 'live') {
    return (
      <>
        <PublicBrandSplash isReady />
        <div className={`h-screen max-h-screen w-screen max-w-screen overflow-hidden flex flex-col items-center justify-center p-8 text-center relative select-none transition-colors duration-500 ${modeTheme.page}`}>
          <div className={`absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] ${modeTheme.gradient} z-0`} />
          {connectionStatus !== 'connected' && (
            <span className={`absolute top-5 right-5 z-10 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full border ${modeTheme.panel}`}>
              {connectionStatus === 'connecting' ? 'Syncing...' : 'Reconnecting...'}
            </span>
          )}
          <div className="relative z-10 flex flex-col items-center">
            {tournament?.logoUrl && (
              <img
                src={tournament.logoUrl}
                alt="Logo"
                className="w-32 h-32 mb-6 rounded-full bg-white object-contain border-4 border-yellow-400 shadow-xl"
              />
            )}
            <h1 className="text-4xl lg:text-6xl font-black uppercase mb-3 tracking-wide">
              {tournament?.name || 'PREMIUM LEAGUE 2026'}
            </h1>
            <p className={`text-xl lg:text-2xl font-bold uppercase mt-4 ${displayMode === 'night' ? 'text-slate-300' : modeTheme.mutedText}`}>
              Waiting for Auctioneer to start...
            </p>
          </div>
          {brandWatermark}
        </div>
      </>
    );
  }

  return (
    <>
      <PublicBrandSplash isReady />
      <div className={`h-screen max-h-screen w-screen max-w-screen overflow-hidden flex flex-col relative font-sans select-none transition-colors duration-500 ${modeTheme.page}`}>
      <div className={`absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] ${modeTheme.gradient} z-0`} />

      {/* HEADER (Zero on-screen admin or display controls) */}
      <header className={`relative z-10 px-4 lg:px-6 h-12 lg:h-14 flex justify-between items-center shadow-md border-b shrink-0 ${modeTheme.panel}`}>
        <div className="flex items-center space-x-3 min-w-0">
          {tournament?.logoUrl ? (
            <img
              src={tournament.logoUrl}
              alt="logo"
              className="w-8 h-8 lg:w-9 lg:h-9 rounded-full bg-white object-contain border-2 border-yellow-400 shadow-sm shrink-0"
            />
          ) : (
            <div className="w-3.5 h-3.5 rounded-full bg-red-600 animate-pulse shrink-0" />
          )}
          <h1 className="text-base lg:text-xl font-extrabold tracking-wider uppercase truncate">
            {tournament?.name || 'PREMIUM LEAGUE 2026'}
          </h1>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              connectionStatus === 'connected'
                ? 'bg-emerald-500'
                : 'bg-amber-400 animate-pulse'
            }`}
            title={connectionStatus === 'connected' ? 'Live connected' : 'Reconnecting'}
          />
          <span className={`text-[10px] lg:text-xs font-black uppercase px-2.5 py-0.5 rounded-full border ${modeTheme.panel}`}>
            {screenView === 'break' ? 'Break Mode' : 'Live Mode'}
          </span>
        </div>
      </header>

      {/* MAIN VIEW AREA */}
      <main className="relative z-10 flex-1 min-h-0 overflow-hidden p-3 lg:p-4 flex flex-col">
        <div
          className={`h-full flex flex-col min-h-0 overflow-hidden transition-opacity duration-150 ${
            screenView === 'break' ? 'opacity-100' : 'opacity-0 pointer-events-none absolute inset-0 p-3 lg:p-4'
          }`}
        >
          <BreakViewRenderer
            breakView={breakView}
            displayMode={displayMode}
            soldPlayers={breakSnapshot.soldPlayers}
            selectedSquadTeam={selectedSquadTeam}
            resolveTeam={resolveTeam}
            teams={teams}
            squadsByTeam={breakSnapshot.squadsByTeam}
            summary={breakSnapshot.summary}
            topBiddings={breakSnapshot.topBiddings}
            modeTheme={modeTheme}
            getTeamLogo={getTeamLogo}
            getTeamFullName={getTeamFullName}
            getTeamShortName={getTeamShortName}
          />
        </div>

        <div
          className={`h-full flex flex-col min-h-0 overflow-hidden transition-opacity duration-150 ${
            screenView === 'live' ? 'opacity-100' : 'opacity-0 pointer-events-none absolute inset-0 p-3 lg:p-4'
          }`}
        >
          <LiveAuctionStage
            currentPlayer={currentPlayer}
            liveBid={liveBid}
            liveTeam={liveTeam}
            isAwaitingTeam={isAwaitingTeam}
            layout={layout}
            photoSize={photoSize}
            displayMode={displayMode}
            modeTheme={modeTheme}
            activeBidderLogo={activeBidderLogo}
            activeBidderShortName={activeBidderShortName}
            activeBidderFullName={activeBidderFullName}
          />
        </div>
      </main>

      <SoldUnsoldOverlay
        screenView={screenView}
        playerStatus={playerStatus}
        liveTeam={liveTeam}
        liveBid={liveBid}
        activeBidderLogo={activeBidderLogo}
        activeBidderFullName={activeBidderFullName}
      />
      {brandWatermark}
    </div>
    </>
  );
}

export default PublicProjectorScreen;
