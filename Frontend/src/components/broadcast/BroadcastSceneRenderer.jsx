import BroadcastTopBar from './BroadcastTopBar';
import BroadcastLowerThird from './BroadcastLowerThird';
import BroadcastPurseTicker from './BroadcastPurseTicker';
import TeamBudgetOverlay from './scenes/TeamBudgetOverlay';
import AuctionSummaryOverlay from './scenes/AuctionSummaryOverlay';
import AuctionBreakOverlay from './scenes/AuctionBreakOverlay';

export default function BroadcastSceneRenderer({
  orientation = 'landscape',
  broadcastConfig = {},
  tournament,
  sponsors = [],
  broadcastStats = {},
  broadcastTeams = [],
  currentPlayer,
  liveBid = 0,
  isAwaitingTeam = false,
  playerStatus = 'bidding',
  stageState,
  leadingTeam = null,
  teams = [],
  players = [],
  breakSnapshot = {},
  theme
}) {
  const activeScene = broadcastConfig?.activeScene || 'live';

  if (activeScene === 'clean-camera') {
    return null;
  }

  if (activeScene === 'team-budget') {
    return (
      <TeamBudgetOverlay
        orientation={orientation}
        tournament={tournament}
        sponsors={sponsors}
        broadcastConfig={broadcastConfig}
        broadcastTeams={broadcastTeams}
        theme={theme}
      />
    );
  }

  if (activeScene === 'summary') {
    return (
      <AuctionSummaryOverlay
        orientation={orientation}
        tournament={tournament}
        sponsors={sponsors}
        broadcastConfig={broadcastConfig}
        broadcastStats={broadcastStats}
        breakSnapshot={breakSnapshot}
        players={players}
        teams={teams}
        theme={theme}
      />
    );
  }

  if (activeScene === 'break') {
    return (
      <AuctionBreakOverlay
        orientation={orientation}
        tournament={tournament}
        sponsors={sponsors}
        broadcastConfig={broadcastConfig}
        theme={theme}
      />
    );
  }

  const showLowerThird = broadcastConfig?.showLowerThird !== false;
  const showTicker = broadcastConfig?.showTicker !== false;

  return (
    <>
      <BroadcastTopBar
        orientation={orientation}
        tournament={tournament}
        sponsors={sponsors}
        broadcastConfig={broadcastConfig}
        broadcastStats={broadcastStats}
        theme={theme}
      />

      <div className="w-full flex flex-col gap-3.5 shrink-0">
        {showLowerThird ? (
          <BroadcastLowerThird
            orientation={orientation}
            currentPlayer={currentPlayer}
            liveBid={liveBid}
            isAwaitingTeam={isAwaitingTeam}
            playerStatus={playerStatus}
            stageState={stageState}
            leadingTeam={leadingTeam}
            tournament={tournament}
            theme={theme}
          />
        ) : null}

        {showTicker ? (
          <BroadcastPurseTicker
            orientation={orientation}
            teams={teams}
            leadingTeam={leadingTeam}
            isAwaitingTeam={isAwaitingTeam}
            breakSnapshot={breakSnapshot}
            tournament={tournament}
            theme={theme}
          />
        ) : null}
      </div>
    </>
  );
}
