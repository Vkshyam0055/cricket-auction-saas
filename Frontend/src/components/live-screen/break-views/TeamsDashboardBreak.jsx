import { Shield } from 'lucide-react';
import {
  BroadcastCanvasBackdrop,
  CurrencyValue,
  TeamCrestBadge
} from '../BroadcastPrimitives';
import { getDisplayTheme } from '../liveScreenConstants';
import { computeSingleSectionDensity } from '../liveStageState';

/**
 * Break View 1: Teams Dashboard (`teams-dashboard`).
 * Renders ALL participating franchises inside ONE single unified auto-scaling table
 * adjusted dynamically via `computeSingleSectionDensity`.
 */
export default function TeamsDashboardBreak({
  displayMode = 'night',
  modeTheme,
  teams = [],
  squadsByTeam = {},
  tournament = null
}) {
  const theme = modeTheme || getDisplayTheme(displayMode);
  const teamList = Array.isArray(teams) ? teams : [];
  const density = computeSingleSectionDensity(teamList.length, 'teams-dashboard');
  const minSquad = Number(tournament?.minPlayersPerTeam || 15);

  const enrichedTeams = teamList.map((team) => {
    const teamIdStr = team?._id ? String(team._id) : '';
    const teamSold = (teamIdStr && squadsByTeam[teamIdStr]) || squadsByTeam[team.teamName] || [];
    const totalPurse = Number(team.totalPurse || 0);
    const remainingPurse = Number(team.remainingPurse || 0);
    const soldSum = teamSold.reduce((sum, p) => sum + Number(p?.soldPrice || 0), 0);
    const spent = teamSold.length > 0 ? soldSum : Math.max(0, totalPurse - remainingPurse);
    const boughtCount = Math.max(Number(team.squadCount || 0), teamSold.length);

    return {
      team,
      boughtCount,
      spent,
      remainingPurse,
      maxBid: Number(team.maxBid || 0)
    };
  });

  const leagueTotalPurse = enrichedTeams.reduce((s, item) => s + Number(item.team.totalPurse || 0), 0);
  const leagueTotalSpent = enrichedTeams.reduce((s, item) => s + item.spent, 0);
  const leagueTotalRemaining = enrichedTeams.reduce((s, item) => s + item.remainingPurse, 0);
  const isDenseTeams = teamList.length >= 11;

  return (
    <div className={`relative h-full w-full flex flex-col min-h-0 overflow-hidden ${isDenseTeams ? 'gap-2' : 'gap-3'}`}>
      <BroadcastCanvasBackdrop variant="grid" theme={theme} />

      {/* Clean Broadcast Header & League Financials */}
      <div
        className={`relative z-10 border-b flex flex-wrap items-center justify-between gap-4 shrink-0 ${
          isDenseTeams ? 'pb-2' : 'pb-3'
        } ${theme.dividerLine || theme.border}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-1.5 h-9 rounded-full bg-[#10B981] shrink-0" />
          <div className="min-w-0">
            <span className={`block text-xs font-extrabold uppercase tracking-[0.2em] ${theme.accentGoldText}`}>
              Franchise Standings
            </span>
            <h1 className={`text-xl sm:text-2xl lg:text-3xl font-black uppercase tracking-tight leading-none ${theme.headingText}`}>
              Teams Dashboard
            </h1>
          </div>
        </div>

        <div className={`flex flex-wrap items-center gap-4 lg:gap-6 divide-x shrink-0 ${theme.divider}`}>
          <div className="pl-0">
            <span className={`block text-xs font-extrabold uppercase tracking-wider ${theme.mutedText}`}>Teams</span>
            <span className={`text-lg lg:text-xl 2xl:text-2xl font-black tabular-nums ${theme.headingText}`}>{teamList.length}</span>
          </div>
          <div className="pl-4 lg:pl-6">
            <span className={`block text-xs font-extrabold uppercase tracking-wider ${theme.mutedText}`}>Total Purse</span>
            <CurrencyValue value={leagueTotalPurse} compact className={`text-lg lg:text-xl 2xl:text-2xl font-black ${theme.headingText}`} />
          </div>
          <div className="pl-4 lg:pl-6">
            <span className={`block text-xs font-extrabold uppercase tracking-wider ${theme.mutedText}`}>Total Spent</span>
            <CurrencyValue value={leagueTotalSpent} compact className={`text-lg lg:text-xl 2xl:text-2xl font-black ${theme.bidderText}`} />
          </div>
          <div className="pl-4 lg:pl-6">
            <span className={`block text-xs font-extrabold uppercase tracking-wider ${theme.mutedText}`}>Remaining</span>
            <CurrencyValue value={leagueTotalRemaining} compact className={`text-lg lg:text-xl 2xl:text-2xl font-black ${theme.bidText}`} />
          </div>
        </div>
      </div>

      {/* ONE Single Unified Franchise Standings Table */}
      <div
        className={`relative z-10 flex-1 min-h-0 rounded-2xl border overflow-hidden flex flex-col ${theme.surface} ${theme.borderStrong || theme.border}`}
      >
        {enrichedTeams.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-2 p-8 text-center">
            <Shield className={`w-10 h-10 ${theme.subtleText || theme.mutedText}`} />
            <p className={`text-base lg:text-lg font-bold ${theme.mutedText}`}>
              Participating franchises will appear here once registered.
            </p>
          </div>
        ) : (
          <>
            <div
              className={`grid grid-cols-12 gap-2 items-center border-b shrink-0 ${density.headerPaddingClass} ${density.headerTextClass} ${theme.surfaceElevated} ${theme.border} ${theme.mutedText}`}
            >
              <div className="col-span-4 flex items-center gap-2 min-w-0">
                <span className="w-6 text-center shrink-0">#</span>
                <span>Franchise</span>
              </div>
              <div className="col-span-2 text-center">Squad</div>
              <div className="col-span-2 text-right">Purse Spent</div>
              <div className="col-span-2 text-right">Remaining Purse</div>
              <div className="col-span-2 text-right">Max Bid</div>
            </div>

            <div className={`flex-1 min-h-0 flex flex-col divide-y overflow-hidden ${theme.divider}`}>
              {enrichedTeams.map((entry, idx) => {
                const { team, boughtCount, spent, remainingPurse, maxBid } = entry;
                const metMin = boughtCount >= minSquad;

                return (
                  <div
                    key={team._id || team.teamName || idx}
                    className={`flex-1 min-h-0 grid grid-cols-12 gap-2 items-center ${density.rowPaddingClass} ${theme.tableRowHover}`}
                  >
                    <div className="col-span-4 flex items-center gap-2 min-w-0">
                      <span className={`w-6 text-center font-black tabular-nums shrink-0 ${density.secondaryTextClass} ${theme.mutedText}`}>
                        {idx + 1}
                      </span>
                      <TeamCrestBadge
                        logoUrl={team.logoUrl || team.logo}
                        teamName={team.teamName}
                        shortName={team.shortName}
                        theme={theme}
                        fallbackMode="crest"
                        sizeClass={density.avatarSizeClass}
                        roundedClass="rounded-lg"
                        iconClass="w-3.5 h-3.5"
                      />
                      <div className="min-w-0 flex items-center gap-1.5 flex-1">
                        <span className={`truncate ${density.primaryTextClass} ${theme.headingText}`} title={team.teamName}>
                          {team.teamName}
                        </span>
                        {team.shortName ? (
                          <span className={`hidden xl:inline-block rounded border uppercase shrink-0 ${density.badgeClass} ${theme.accentNeutralBadge}`}>
                            {team.shortName}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="col-span-2 text-center">
                      <span
                        className={`inline-block rounded-md border tabular-nums ${density.badgeClass} ${
                          metMin ? theme.accentEmeraldBadge : theme.accentNeutralBadge
                        }`}
                      >
                        {boughtCount} / {minSquad} min
                      </span>
                    </div>

                    <div className={`col-span-2 text-right ${density.valueTextClass} ${theme.bodyText || theme.mutedText}`}>
                      <CurrencyValue value={spent} />
                    </div>

                    <div className={`col-span-2 text-right ${density.valueTextClass} ${theme.bidText}`}>
                      <CurrencyValue value={remainingPurse} />
                    </div>

                    <div className={`col-span-2 text-right ${density.valueTextClass} ${theme.bidderText}`}>
                      <CurrencyValue value={maxBid} />
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
