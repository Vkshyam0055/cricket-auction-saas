import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  LayoutGrid,
  Lock,
  Radio,
  RefreshCw,
  Shield,
  Users
} from 'lucide-react';
import { usePublicAuctionStream } from '../hooks/usePublicAuctionStream';
import { createTeamResolver } from '../components/live-screen/teamResolver';
import { deriveTournamentPhase } from '../components/public-hub/publicHubUtils';
import PublicBrandSplash from '../components/public-hub/PublicBrandSplash';
import PublicMobileHeader from '../components/public-hub/PublicMobileHeader';
import MobileOverviewTab from '../components/public-hub/MobileOverviewTab';
import MobileLiveTab from '../components/public-hub/MobileLiveTab';
import MobileTeamsTab from '../components/public-hub/MobileTeamsTab';
import MobilePlayersTab from '../components/public-hub/MobilePlayersTab';
import MobileStatsTab from '../components/public-hub/MobileStatsTab';

const ERROR_STATES = {
  PUBLIC_LIVE_DISABLED: {
    title: 'Public View Paused',
    badge: 'Access Disabled'
  },
  TOURNAMENT_NOT_FOUND: {
    title: 'Tournament Not Found',
    badge: '404'
  },
  INVALID_TOURNAMENT_ID: {
    title: 'Invalid Tournament Link',
    badge: 'Invalid Link'
  },
  RATE_LIMITED: {
    title: 'Temporarily Busy',
    badge: 'Rate Limited'
  },
  NETWORK_ERROR: {
    title: 'Connection Interrupted',
    badge: 'Offline'
  }
};

function PublicMobileHubInner({ stream }) {
  const {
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
    isOperatorOnline,
    hasLiveActivityInSession,
    screenConfig,
    breakSnapshot,
    refresh
  } = stream;

  const [userTabChoice, setUserTabChoice] = useState(null);

  const {
    resolveTeam,
    getTeamFullName,
    getTeamShortName,
    getTeamLogo
  } = useMemo(() => createTeamResolver(teams), [teams]);

  const phase = useMemo(
    () =>
      deriveTournamentPhase({
        currentPlayer,
        playerStatus,
        liveBid,
        liveTeam,
        liveTeamData,
        biddingActive,
        isOperatorOnline,
        hasLiveActivityInSession,
        screenView: screenConfig?.screenView,
        summary: breakSnapshot?.summary,
        players
      }),
    [
      currentPlayer,
      playerStatus,
      liveBid,
      liveTeam,
      liveTeamData,
      biddingActive,
      isOperatorOnline,
      hasLiveActivityInSession,
      screenConfig?.screenView,
      breakSnapshot?.summary,
      players
    ]
  );

  const activeTab = userTabChoice ?? (phase === 'live' ? 'live' : 'overview');

  const handleSelectTab = (nextTab) => {
    if (nextTab === 'overview' && phase !== 'live') {
      setUserTabChoice(null);
      return;
    }
    setUserTabChoice(nextTab);
  };

  if (errorCode) {
    const meta = ERROR_STATES[errorCode] || ERROR_STATES.NETWORK_ERROR;
    const canRetry = errorCode === 'NETWORK_ERROR' || errorCode === 'RATE_LIMITED';

    return (
      <div className="min-h-screen bg-[#0F1419] text-[#F3F6FA] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl bg-[#161D26] border border-[#253041] p-6 text-center space-y-3">
          <div className="w-11 h-11 rounded-xl bg-[#0F1419] border border-[#253041] mx-auto flex items-center justify-center text-[#D99B26]">
            {errorCode === 'PUBLIC_LIVE_DISABLED' ? (
              <Lock className="w-5 h-5" />
            ) : (
              <Radio className="w-5 h-5" />
            )}
          </div>
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#0F1419] border border-[#253041] text-[#8B9BB0]">
            {meta.badge}
          </span>
          <h1 className="text-xl font-bold text-[#F3F6FA]">{meta.title}</h1>
          <p className="text-sm text-[#8B9BB0] leading-relaxed">{errorMessage}</p>
          {canRetry && (
            <button
              type="button"
              onClick={refresh}
              className="mt-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#0F1419] font-bold text-sm inline-flex items-center gap-2 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'live', label: 'Live', icon: Radio },
    { id: 'teams', label: 'Teams', icon: Shield },
    { id: 'players', label: 'Players', icon: Users },
    { id: 'stats', label: 'Stats', icon: BarChart3 }
  ];

  const showLiveAlertBanner = phase === 'live' && activeTab !== 'live';

  return (
    <div className="min-h-screen bg-[#0F1419] text-[#F3F6FA]">
      <div className="max-w-lg mx-auto min-h-screen flex flex-col bg-[#0F1419] sm:border-x sm:border-[#253041]">
        <PublicMobileHeader
          tournament={tournament}
          phase={phase}
          connectionStatus={connectionStatus}
          onRefresh={refresh}
        />

        {/* Compact 5-Tab Navigation Bar */}
        <nav
          aria-label="Tournament Hub Sections"
          className="bg-[#161D26] border-b border-[#253041] grid grid-cols-5"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const showLiveDot = tab.id === 'live' && phase === 'live';

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={`min-h-[48px] px-1 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 text-[11px] sm:text-xs font-bold border-b-2 transition-colors ${
                  isActive
                    ? 'border-[#D99B26] text-[#F3F6FA]'
                    : 'border-transparent text-[#8B9BB0] hover:text-[#CBD5E1]'
                }`}
              >
                <span className="relative inline-flex items-center justify-center">
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#D99B26]' : ''}`} />
                  {showLiveDot && (
                    <span className="absolute -top-1 -right-1.5 w-1.5 h-1.5 rounded-full bg-[#E11D48] animate-pulse" />
                  )}
                </span>
                <span className="truncate leading-tight">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Non-disruptive Live Alert Banner when user is browsing another tab */}
        {showLiveAlertBanner && (
          <button
            type="button"
            onClick={() => handleSelectTab('live')}
            className="w-full px-3.5 py-2 bg-[#E11D48]/15 hover:bg-[#E11D48]/25 border-b border-[#E11D48]/35 text-xs font-bold text-[#FB7185] flex items-center justify-between transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#E11D48] animate-pulse" />
              <span>Auction is LIVE — Watch Live</span>
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Scrollable Content Workspace */}
        <main className="flex-1 px-3.5 py-4 pb-6">
          {activeTab === 'overview' && (
            <MobileOverviewTab
              tournament={tournament}
              teams={teams}
              players={players}
              breakSnapshot={breakSnapshot}
              phase={phase}
              getTeamFullName={getTeamFullName}
              getTeamShortName={getTeamShortName}
              onSelectTab={handleSelectTab}
            />
          )}

          {activeTab === 'live' && (
            <MobileLiveTab
              players={players}
              currentPlayer={currentPlayer}
              liveBid={liveBid}
              liveTeam={liveTeam}
              liveTeamData={liveTeamData}
              playerStatus={playerStatus}
              isAwaitingTeam={isAwaitingTeam}
              breakSnapshot={breakSnapshot}
              phase={phase}
              resolveTeam={resolveTeam}
              getTeamFullName={getTeamFullName}
              getTeamShortName={getTeamShortName}
              getTeamLogo={getTeamLogo}
              onSelectTab={handleSelectTab}
            />
          )}

          {activeTab === 'teams' && (
            <MobileTeamsTab
              teams={teams}
              players={players}
              squadsByTeam={breakSnapshot?.squadsByTeam}
              minPlayersPerTeam={Number(tournament?.minPlayersPerTeam || 15)}
            />
          )}

          {activeTab === 'players' && (
            <MobilePlayersTab
              players={players}
              getTeamFullName={getTeamFullName}
              getTeamShortName={getTeamShortName}
            />
          )}

          {activeTab === 'stats' && (
            <MobileStatsTab
              teams={teams}
              players={players}
              breakSnapshot={breakSnapshot}
              getTeamFullName={getTeamFullName}
              getTeamShortName={getTeamShortName}
            />
          )}
        </main>

        {/* Grounded Platform Footer */}
        <footer className="mt-auto border-t border-[#253041] bg-[#161D26]/60 px-3.5 py-3.5 text-center">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[11px] text-[#8B9BB0] hover:text-[#F3F6FA] transition-colors"
          >
            <span>Powered by</span>
            <img
              src="/branding/clm-app-icon-180.png"
              alt="CricLeagueManager"
              className="w-3.5 h-3.5 rounded-sm object-contain"
            />
            <span className="font-semibold text-[#CBD5E1]">CricLeagueManager</span>
          </a>
        </footer>
      </div>
    </div>
  );
}

function PublicMobileHub() {
  const { tournamentId } = useParams();
  const stream = usePublicAuctionStream(tournamentId);

  return (
    <>
      <PublicBrandSplash isReady={!stream.loading} />
      {stream.loading ? (
        <div className="min-h-screen bg-[#0F1419]" />
      ) : (
        <PublicMobileHubInner key={String(tournamentId || '')} stream={stream} />
      )}
    </>
  );
}

export default PublicMobileHub;
