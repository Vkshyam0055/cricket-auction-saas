import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MapPin, Shield, Trophy, Users, Wallet } from 'lucide-react';
import { usePublicAuctionStream } from '../hooks/usePublicAuctionStream';
import { getDisplayTheme } from '../components/live-screen/liveScreenConstants';
import { createTeamResolver } from '../components/live-screen/teamResolver';
import {
  deriveLiveStageState,
  getAccurateSoldCount
} from '../components/live-screen/liveStageState';
import {
  BroadcastStatusBadge,
  CurrencyValue,
  TeamCrestBadge
} from '../components/live-screen/BroadcastPrimitives';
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
    accent: 'border-[#383F4E] bg-[#181C24] text-[#F5F7FA]'
  }
};

function TournamentStandbyShowcase({
  tournament,
  teams = [],
  players = [],
  breakSnapshot,
  soldCount = 0,
  unsoldCount = 0,
  leftCount = 0,
  standbyMode = 'idle',
  modeTheme
}) {
  const [failedPosterUrl, setFailedPosterUrl] = useState('');

  const tournamentName = tournament?.name || 'Cricket Auction';
  const venue = String(tournament?.venue || '').trim();
  const minSquad = Number(tournament?.minPlayersPerTeam || 15);
  const teamBudget = Number(tournament?.teamBudget || 0);
  const totalPoolPlayers = Math.max(
    soldCount + unsoldCount + leftCount,
    Array.isArray(players) ? players.length : 0
  );
  const isPreAuction = soldCount === 0 && unsoldCount === 0;
  const standbyBadge =
    standbyMode === 'offline'
      ? { variant: 'offline', label: 'OPERATOR OFFLINE' }
      : standbyMode === 'paused'
        ? { variant: 'paused', label: 'AUCTION PAUSED' }
        : { variant: 'standby', label: isPreAuction ? 'AUCTION STARTING SOON' : 'AUCTION STANDBY' };
  const standbyMessage =
    standbyMode === 'offline'
      ? 'Auction operator connection is offline. Stage will resume once operator reconnects.'
      : standbyMode === 'paused'
        ? 'Auction paused by organizer before first bid. Waiting for bidding to resume.'
        : 'Waiting for the auctioneer to bring the next player onto the stage.';
  const posterUrl = String(tournament?.tournamentPoster || '').trim();
  const showPoster = Boolean(posterUrl && failedPosterUrl !== posterUrl);
  const squadsByTeam = breakSnapshot?.squadsByTeam || {};

  const statCards = [
    { label: 'Teams', value: teams.length, isCurrency: false, Icon: Shield },
    { label: 'Players in Pool', value: totalPoolPlayers, isCurrency: false, Icon: Users },
    { label: 'Purse / Team', value: teamBudget, isCurrency: true, Icon: Wallet },
    { label: 'Min Squad', value: minSquad, isCurrency: false, Icon: Trophy },
    { label: 'Sold / Left', value: `${soldCount} / ${leftCount}`, isCurrency: false, Icon: Users }
  ];

  const teamColsClass = teams.length <= 4
    ? 'grid-cols-2 lg:grid-cols-4'
    : teams.length === 5
      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
      : teams.length === 6
        ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
        : teams.length <= 8
          ? 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-4'
        : teams.length <= 12
          ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6'
          : teams.length <= 16
            ? 'grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8'
            : 'grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-10';

  const isCompactTeams = teams.length > 10;

  return (
    <div className={`h-full flex flex-col justify-between min-h-0 ${isCompactTeams ? 'gap-2.5 lg:gap-3' : 'gap-2.5 lg:gap-4'}`}>
      {/* Main Tournament Showcase Card */}
      <div
        className={`flex-1 min-h-0 rounded-3xl border shadow-lg flex flex-col justify-between overflow-hidden ${
          isCompactTeams ? 'p-4 lg:p-5 2xl:p-7 gap-2.5 lg:gap-3' : 'p-4 lg:p-6 2xl:p-8 gap-3 lg:gap-4'
        } ${modeTheme.surface} ${modeTheme.borderStrong || modeTheme.border}`}
      >
        {/* Top Row: Identity + Optional Poster */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row items-center justify-between gap-4 overflow-hidden">
          <div className="flex-1 min-w-0 flex flex-col items-center md:items-start text-center md:text-left justify-center gap-1.5 lg:gap-2 min-h-0">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 lg:gap-3 shrink-0">
              <TeamCrestBadge
                logoUrl={tournament?.logoUrl}
                teamName={tournamentName}
                theme={modeTheme}
                sizeClass={isCompactTeams ? 'w-11 h-11 lg:w-14 lg:h-14 2xl:w-[4.5rem] 2xl:h-[4.5rem]' : 'w-11 h-11 md:w-14 md:h-14 lg:w-16 lg:h-16 2xl:w-20 2xl:h-20'}
                roundedClass="rounded-2xl"
                textClass="text-base lg:text-xl"
              />
              <BroadcastStatusBadge
                variant={standbyBadge.variant}
                label={standbyBadge.label}
                theme={modeTheme}
              />
            </div>

            <h2
              className={`${
                tournamentName.length > 42
                  ? 'text-lg sm:text-xl lg:text-3xl xl:text-4xl 2xl:text-5xl'
                  : 'text-xl sm:text-2xl lg:text-4xl xl:text-[2.75rem] 2xl:text-6xl'
              } font-black tracking-tight leading-[1.08] break-words max-w-full ${modeTheme.headingText}`}
            >
              {tournamentName}
            </h2>

            {venue ? (
              <div className={`inline-flex items-center gap-1.5 lg:gap-2 text-xs lg:text-base 2xl:text-lg font-semibold ${modeTheme.mutedText}`}>
                <MapPin className={`w-3.5 h-3.5 lg:w-5 lg:h-5 shrink-0 ${modeTheme.accentGoldText}`} />
                <span className="truncate">{venue}</span>
              </div>
            ) : null}

            <p className={`text-xs sm:text-sm lg:text-base 2xl:text-lg font-semibold shrink-0 ${modeTheme.bodyText || modeTheme.mutedText}`}>
              {standbyMessage}
            </p>
          </div>

          {showPoster ? (
            <div
              className={`hidden md:flex shrink-0 h-full max-h-[200px] lg:max-h-[240px] aspect-[16/10] rounded-2xl border overflow-hidden items-center justify-center ${modeTheme.surfaceRecessed} ${modeTheme.border}`}
            >
              <img
                src={posterUrl}
                alt={`${tournamentName} Poster`}
                onError={() => setFailedPosterUrl(posterUrl)}
                className="w-full h-full object-cover"
              />
            </div>
          ) : null}
        </div>

        {/* Horizontal Row of 5 Tournament Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 lg:gap-3.5 shrink-0">
          {statCards.map((stat) => {
            const StatIcon = stat.Icon;
            return (
              <div
                key={stat.label}
                className={`rounded-2xl border px-3.5 py-2.5 lg:px-4 lg:py-3 flex flex-col justify-between ${modeTheme.surfaceRecessed} ${modeTheme.border}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs 2xl:text-sm font-extrabold uppercase tracking-wider ${modeTheme.mutedText}`}>
                    {stat.label}
                  </span>
                  <StatIcon className={`w-4 h-4 shrink-0 ${modeTheme.accentGoldText}`} />
                </div>
                <div className={`mt-1 text-2xl lg:text-3xl 2xl:text-4xl font-black tabular-nums leading-tight ${stat.isCurrency ? modeTheme.bidText : modeTheme.headingText}`}>
                  {stat.isCurrency ? (
                    <CurrencyValue value={stat.value} compact />
                  ) : (
                    <span>{stat.value}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Teams Purse & Squad Strip */}
      <div className={`rounded-2xl border px-3.5 py-2.5 shrink-0 ${modeTheme.surface} ${modeTheme.border}`}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className={`text-xs lg:text-sm font-extrabold uppercase tracking-widest ${modeTheme.mutedText}`}>
            Franchise Standings & Remaining Purse
          </span>
          <span className={`text-xs lg:text-sm font-bold tabular-nums ${modeTheme.subtleText || modeTheme.mutedText}`}>
            {teams.length} {teams.length === 1 ? 'Team' : 'Teams'}
          </span>
        </div>

        {teams.length === 0 ? (
          <p className={`text-sm font-semibold py-2 text-center ${modeTheme.mutedText}`}>
            Participating franchises will appear here once registered.
          </p>
        ) : (
          <div className={`grid gap-2 ${teamColsClass}`}>
            {teams.map((team) => {
              const teamIdStr = team?._id ? String(team._id) : '';
              const squadList = (teamIdStr && squadsByTeam[teamIdStr]) || squadsByTeam[team.teamName] || [];
              const boughtCount = Math.max(Number(team.squadCount || 0), squadList.length);

              return (
                <div
                  key={team._id || team.teamName}
                  className={`rounded-xl border flex items-center gap-2 min-w-0 ${
                    isCompactTeams ? 'px-2.5 py-1.5' : 'px-3 py-2'
                  } ${modeTheme.surfaceRecessed} ${modeTheme.border}`}
                >
                  <TeamCrestBadge
                    logoUrl={team.logoUrl || team.logo}
                    teamName={team.teamName}
                    shortName={team.shortName}
                    theme={modeTheme}
                    sizeClass={isCompactTeams ? 'w-7 h-7' : 'w-8 h-8'}
                    roundedClass="rounded-lg"
                    textClass={isCompactTeams ? 'text-[10px] leading-none' : 'text-xs leading-none'}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className={`font-extrabold truncate ${isCompactTeams ? 'text-xs 2xl:text-sm' : 'text-xs lg:text-sm'} ${modeTheme.headingText}`}>
                        {team.shortName || team.teamName}
                      </span>
                      <span className={`text-[11px] 2xl:text-xs font-bold tabular-nums shrink-0 whitespace-nowrap ${modeTheme.mutedText}`}>
                        {boughtCount}/{minSquad}
                      </span>
                    </div>
                    <CurrencyValue
                      value={team.remainingPurse || 0}
                      compact
                      className={`block font-black leading-tight whitespace-nowrap ${isCompactTeams ? 'text-xs 2xl:text-sm' : 'text-xs lg:text-sm'} ${modeTheme.bidText}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function PublicProjectorScreen() {
  const { tournamentId } = useParams();
  const {
    loading,
    errorCode,
    errorMessage,
    connectionStatus,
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

  const activeBidderTeam = (!isAwaitingTeam && (liveTeam || liveTeamData))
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

  const modeTheme = getDisplayTheme(displayMode);
  const isRetriable = errorCode === 'NETWORK_ERROR' || errorCode === 'RATE_LIMITED';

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

  const soldCount = getAccurateSoldCount({
    summary: breakSnapshot?.summary,
    soldPlayers: breakSnapshot?.soldPlayers,
    players
  });
  const unsoldCount = breakSnapshot?.summary?.unsoldPlayers !== undefined
    ? Number(breakSnapshot.summary.unsoldPlayers || 0)
    : (Array.isArray(players)
      ? players.filter((p) => ['unsold', 'passed'].includes(String(p?.auctionStatus || '').trim().toLowerCase())).length
      : 0);
  const leftCount = breakSnapshot?.summary?.readyForAuction !== undefined
    ? Number(breakSnapshot.summary.readyForAuction || 0)
    : (Array.isArray(players)
      ? players.filter((p) => ['readyforauction', 'ready'].includes(String(p?.auctionStatus || '').trim().toLowerCase())).length
      : 0);

  let headerBadge = { variant: 'live', label: 'LIVE', pulseDot: true };
  if (screenView === 'break') {
    headerBadge = { variant: 'break', label: 'BREAK', pulseDot: false };
  } else if (stageState.isOperatorOffline) {
    headerBadge = { variant: 'offline', label: 'OPERATOR OFFLINE', pulseDot: false };
  } else if (stageState.isOrganizerPausedPreBid) {
    headerBadge = { variant: 'paused', label: 'AUCTION PAUSED', pulseDot: false };
  } else if (stageState.shouldShowStandby || stageState.stagePhase === 'idle') {
    headerBadge = { variant: 'standby', label: 'STANDBY', pulseDot: false };
  } else if (stageState.isIntroStage) {
    headerBadge = { variant: 'standby', label: 'PLAYER INTRO', pulseDot: false };
  } else if (stageState.isBiddingPausedMidBid) {
    headerBadge = { variant: 'paused', label: 'PAUSED', pulseDot: false };
  } else if (stageState.stagePhase === 'sold') {
    headerBadge = { variant: 'sold', label: 'SOLD', pulseDot: false };
  } else if (stageState.stagePhase === 'unsold') {
    headerBadge = { variant: 'unsold', label: 'UNSOLD', pulseDot: false };
  }

  const brandWatermark = (
    <div
      className={`pointer-events-none select-none fixed bottom-2.5 right-4 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full border shadow-sm ${modeTheme.watermark}`}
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
        <div className="h-screen max-h-screen w-screen max-w-screen overflow-hidden bg-[#0A0C0F]" />
      </>
    );
  }

  if (errorCode) {
    const copy = ERROR_COPY[errorCode] || ERROR_COPY.NETWORK_ERROR;
    return (
      <>
        <PublicBrandSplash isReady />
        <div className="h-screen max-h-screen w-screen max-w-screen overflow-hidden bg-[#0A0C0F] text-[#F5F7FA] flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-3xl border border-[#262B36] bg-[#12151B] p-8 text-center shadow-2xl">
            <span className={`inline-block text-xs font-black uppercase tracking-widest px-3 py-1 rounded-full border mb-4 ${copy.accent}`}>
              {copy.badge}
            </span>
            <h1 className="text-2xl lg:text-3xl font-black tracking-tight text-white mb-3">
              {copy.title}
            </h1>
            <p className="text-sm lg:text-base text-[#9CA3AF] leading-relaxed">
              {errorMessage}
            </p>
            {isRetriable && (
              <button
                type="button"
                onClick={refresh}
                className="mt-6 bg-emerald-500 hover:bg-emerald-400 text-[#0A0C0F] font-black text-sm px-6 py-2.5 rounded-xl transition cursor-pointer"
              >
                Retry Connection
              </button>
            )}
          </div>
        </div>
      </>
    );
  }

  const tournamentName = tournament?.name || 'Cricket Auction';
  const tournamentVenue = String(tournament?.venue || '').trim();

  return (
    <>
      <PublicBrandSplash isReady />
      <div className={`h-screen max-h-screen w-screen max-w-screen overflow-hidden flex flex-col relative font-sans select-none transition-colors duration-300 ${modeTheme.page}`}>
        {/* BROADCAST HEADER (Zero on-screen admin or display controls) */}
        <header className={`relative z-10 px-4 lg:px-6 min-h-14 lg:min-h-16 py-1.5 flex items-center justify-between gap-3 lg:gap-4 border-b shrink-0 ${modeTheme.surface} ${modeTheme.border}`}>
          {/* Left: Tournament Crest, Full Name & Venue */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <TeamCrestBadge
              logoUrl={tournament?.logoUrl}
              teamName={tournamentName}
              theme={modeTheme}
              sizeClass="w-9 h-9 lg:w-11 lg:h-11"
              roundedClass="rounded-xl"
              textClass="text-xs lg:text-sm"
            />
            <div className="min-w-0 flex-1">
              <h1 className={`text-xs sm:text-sm md:text-base lg:text-lg xl:text-xl 2xl:text-2xl font-black tracking-wide uppercase leading-[1.15] line-clamp-2 ${modeTheme.headingText}`}>
                {tournamentName}
              </h1>
              {tournamentVenue ? (
                <div className={`flex items-center gap-1.5 text-[11px] lg:text-xs 2xl:text-sm font-semibold truncate ${modeTheme.mutedText}`}>
                  <MapPin className={`w-3.5 h-3.5 shrink-0 ${modeTheme.accentGoldText}`} />
                  <span className="truncate">{tournamentVenue}</span>
                </div>
              ) : null}
            </div>
          </div>

          {/* Center: Compact Pool Progress Readout */}
          <div
            className={`hidden md:flex items-center gap-2 lg:gap-3 px-2.5 lg:px-4 py-1 lg:py-1.5 rounded-xl border text-[11px] lg:text-xs xl:text-sm font-extrabold tabular-nums shrink-0 ${modeTheme.surfaceRecessed} ${modeTheme.border}`}
          >
            <span className={modeTheme.accentEmeraldText}>{soldCount} Sold</span>
            <span className={modeTheme.subtleText || modeTheme.mutedText}>•</span>
            <span className={modeTheme.mutedText}>{unsoldCount} Unsold</span>
            <span className={modeTheme.subtleText || modeTheme.mutedText}>•</span>
            <span className={modeTheme.headingText}>{leftCount} Left</span>
          </div>

          {/* Right: Live Connection Indicator & Stage Badge */}
          <div className="flex items-center gap-2.5 shrink-0">
            {connectionStatus !== 'connected' ? (
              <BroadcastStatusBadge
                variant="reconnecting"
                label={connectionStatus === 'connecting' ? 'Syncing' : 'Reconnecting'}
                theme={modeTheme}
              />
            ) : (
              <span
                className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0"
                title="Live stream connected"
              />
            )}
            <BroadcastStatusBadge
              variant={headerBadge.variant}
              label={headerBadge.label}
              pulseDot={headerBadge.pulseDot}
              theme={modeTheme}
            />
          </div>
        </header>

        {/* MAIN VIEW AREA (Includes bottom safe-zone so CLM watermark never overlaps content) */}
        <main className="relative z-10 flex-1 min-h-0 overflow-hidden px-3 pt-3 pb-10 lg:px-5 lg:pt-4 lg:pb-11 flex flex-col">
          <div
            className={`h-full flex flex-col min-h-0 overflow-hidden transition-opacity duration-200 ${
              screenView === 'break' ? 'opacity-100' : 'opacity-0 pointer-events-none absolute inset-0 px-3 pt-3 pb-10 lg:px-5 lg:pt-4 lg:pb-11'
            }`}
          >
            <BreakViewRenderer
              breakView={breakView}
              displayMode={displayMode}
              tournament={tournament}
              players={players}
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
            className={`h-full flex flex-col min-h-0 overflow-hidden transition-opacity duration-200 ${
              screenView === 'live' ? 'opacity-100' : 'opacity-0 pointer-events-none absolute inset-0 px-3 pt-3 pb-10 lg:px-5 lg:pt-4 lg:pb-11'
            }`}
          >
            {!currentPlayer || stageState.shouldShowStandby ? (
              <TournamentStandbyShowcase
                tournament={tournament}
                teams={teams}
                players={players}
                breakSnapshot={breakSnapshot}
                soldCount={soldCount}
                unsoldCount={unsoldCount}
                leftCount={leftCount}
                standbyMode={stageState.standbyReason || 'idle'}
                modeTheme={modeTheme}
              />
            ) : (
              <LiveAuctionStage
                currentPlayer={currentPlayer}
                liveBid={liveBid}
                liveTeam={liveTeam}
                isAwaitingTeam={isAwaitingTeam}
                biddingActive={biddingActive}
                biddingPaused={biddingPaused}
                playerStatus={playerStatus}
                isOperatorOnline={isOperatorOnline}
                layout={layout}
                photoSize={photoSize}
                displayMode={displayMode}
                modeTheme={modeTheme}
                activeBidderLogo={activeBidderLogo}
                activeBidderShortName={activeBidderShortName}
                activeBidderFullName={activeBidderFullName}
                activeBidderTeam={activeBidderTeam}
                teams={teams}
                tournament={tournament}
                breakSnapshot={breakSnapshot}
              />
            )}
          </div>
        </main>

        <SoldUnsoldOverlay
          screenView={screenView}
          playerStatus={stageState.suppressResultOverlay ? 'bidding' : playerStatus}
          displayMode={displayMode}
          player={currentPlayer}
          liveTeam={stageState.shouldShowLeadingTeam ? liveTeam : ''}
          liveBid={liveBid}
          activeBidderLogo={activeBidderLogo}
          activeBidderFullName={activeBidderFullName}
          activeBidderTeam={stageState.shouldShowLeadingTeam ? activeBidderTeam : null}
        />
        {brandWatermark}
      </div>
    </>
  );
}

export default PublicProjectorScreen;
