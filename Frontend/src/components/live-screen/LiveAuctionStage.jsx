import { getDisplayTheme } from './liveScreenConstants';
import {
  deriveLiveStageState,
  getAccurateSoldCount,
  resolveLeadingTeamDisplay
} from './liveStageState';
import PlayerIntroSpotlight from './PlayerIntroSpotlight';
import ClassicStageLayout from './layouts/ClassicStageLayout';
import SplitStageLayout from './layouts/SplitStageLayout';
import SpotlightStageLayout from './layouts/SpotlightStageLayout';
import BroadcastStageLayout from './layouts/BroadcastStageLayout';

const LiveAuctionStage = ({
  currentPlayer,
  liveBid = 0,
  liveTeam = '',
  isAwaitingTeam = false,
  biddingActive = false,
  biddingPaused = false,
  playerStatus = 'bidding',
  isOperatorOnline = true,
  layout = 'classic',
  photoSize = 'medium',
  displayMode = 'night',
  modeTheme: modeThemeProp,
  activeBidderLogo = '',
  activeBidderShortName = '',
  activeBidderFullName = '',
  activeBidderTeam = null,
  teams = [],
  tournament = null,
  breakSnapshot = null
}) => {
  const modeTheme = modeThemeProp || getDisplayTheme(displayMode);

  const stageState = deriveLiveStageState({
    currentPlayer,
    liveBid,
    liveTeam,
    isAwaitingTeam,
    biddingActive,
    biddingPaused,
    playerStatus,
    isOperatorOnline
  });

  if (!currentPlayer || stageState.stagePhase === 'idle') {
    return (
      <div className={`h-full flex items-center justify-center rounded-2xl border p-6 text-center ${modeTheme.surface} ${modeTheme.border}`}>
        <p className={`text-lg lg:text-2xl font-bold uppercase ${modeTheme.mutedText}`}>
          Waiting for Auctioneer to start...
        </p>
      </div>
    );
  }

  // Stage 1: Center Player Reveal Intro (before bidding starts & with zero bid activity)
  if (stageState.isIntroStage) {
    return (
      <div className="h-full w-full min-h-0 transition-opacity duration-300">
        <PlayerIntroSpotlight
          currentPlayer={currentPlayer}
          displayMode={displayMode}
          photoSize={photoSize}
          modeTheme={modeTheme}
        />
      </div>
    );
  }

  const leadingTeam = resolveLeadingTeamDisplay({
    shouldShowLeadingTeam: stageState.shouldShowLeadingTeam,
    activeBidderTeam,
    activeBidderFullName,
    activeBidderShortName,
    activeBidderLogo,
    liveTeam,
    breakSnapshot,
    tournament
  });

  const poolSummary = breakSnapshot?.summary
    ? {
        soldCount: getAccurateSoldCount({ summary: breakSnapshot.summary, soldPlayers: breakSnapshot.soldPlayers }),
        leftCount: Number(breakSnapshot.summary.readyForAuction || 0)
      }
    : null;

  const sharedLayoutProps = {
    currentPlayer,
    liveBid,
    isAwaitingTeam,
    biddingActive,
    photoSize,
    theme: modeTheme,
    stageState,
    leadingTeam,
    poolSummary,
    teams,
    tournament,
    breakSnapshot
  };

  if (layout === 'classic' || !['split', 'spotlight', 'broadcast'].includes(layout)) {
    return (
      <div className="h-full w-full min-h-0 transition-opacity duration-300">
        <ClassicStageLayout {...sharedLayoutProps} />
      </div>
    );
  }

  if (layout === 'split') {
    return (
      <div className="h-full w-full min-h-0 transition-opacity duration-300">
        <SplitStageLayout {...sharedLayoutProps} />
      </div>
    );
  }

  if (layout === 'spotlight') {
    return (
      <div className="h-full w-full min-h-0 transition-opacity duration-300">
        <SpotlightStageLayout {...sharedLayoutProps} />
      </div>
    );
  }

  return (
    <div className="h-full w-full min-h-0 transition-opacity duration-300">
      <BroadcastStageLayout {...sharedLayoutProps} />
    </div>
  );
};

export default LiveAuctionStage;
