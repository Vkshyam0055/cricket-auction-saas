import { getDisplayTheme } from './liveScreenConstants';
import SquadListBreak from './break-views/SquadListBreak';
import TeamsDashboardBreak from './break-views/TeamsDashboardBreak';
import TopBiddingsBreak from './break-views/TopBiddingsBreak';
import TournamentSummaryBreak from './break-views/TournamentSummaryBreak';

/**
 * Modular dispatcher for Projector Break Views.
 * Routes cleanly across `squad-list`, `tournament-summary`, `top-biddings`,
 * and `teams-dashboard` with full night/day/projector theme alignment.
 */
export default function BreakViewRenderer({
  breakView = 'teams-dashboard',
  displayMode = 'night',
  tournament = null,
  players = [],
  soldPlayers = [],
  selectedSquadTeam = '',
  resolveTeam,
  teams = [],
  squadsByTeam = {},
  summary = {},
  topBiddings = [],
  modeTheme,
  getTeamLogo,
  getTeamFullName,
  getTeamShortName
}) {
  const theme = modeTheme || getDisplayTheme(displayMode);

  const sharedProps = {
    displayMode,
    modeTheme: theme,
    tournament,
    players,
    soldPlayers,
    selectedSquadTeam,
    resolveTeam,
    teams,
    squadsByTeam,
    summary,
    topBiddings,
    getTeamLogo,
    getTeamFullName,
    getTeamShortName
  };

  if (breakView === 'squad-list') {
    return <SquadListBreak {...sharedProps} />;
  }

  if (breakView === 'tournament-summary') {
    return <TournamentSummaryBreak {...sharedProps} />;
  }

  if (breakView === 'top-biddings') {
    return <TopBiddingsBreak {...sharedProps} />;
  }

  return <TeamsDashboardBreak {...sharedProps} />;
}
