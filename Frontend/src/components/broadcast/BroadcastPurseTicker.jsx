import { useEffect, useState } from 'react';
import { CurrencyValue, TeamCrestBadge } from '../live-screen/BroadcastPrimitives';
import { getInitialsLabel } from '../live-screen/liveStageState';

const TEAMS_PER_PAGE = 7;

const matchesLeadingTeam = (team, leadingTeam) => {
  if (!team || !leadingTeam) return false;
  const full = String(team.teamName || '').trim().toLowerCase();
  const short = String(team.shortName || '').trim().toLowerCase();
  const leadFull = String(leadingTeam.fullName || '').trim().toLowerCase();
  const leadShort = String(leadingTeam.shortName || '').trim().toLowerCase();
  return Boolean((leadFull && full && leadFull === full) || (leadShort && short && leadShort === short));
};

export default function BroadcastPurseTicker({
  teams = [],
  leadingTeam = null,
  isAwaitingTeam = false,
  breakSnapshot = null,
  tournament = null,
  theme
}) {
  const list = Array.isArray(teams) ? teams : [];
  const activeLeader = isAwaitingTeam ? null : leadingTeam;
  const totalPages = list.length > TEAMS_PER_PAGE ? Math.ceil(list.length / TEAMS_PER_PAGE) : 1;
  const [pageIdx, setPageIdx] = useState(0);

  useEffect(() => {
    if (totalPages <= 1) return undefined;
    const timer = setInterval(() => {
      setPageIdx((prev) => (prev + 1) % totalPages);
    }, 5000);
    return () => clearInterval(timer);
  }, [totalPages]);

  if (list.length === 0) return null;

  const safePage = totalPages > 1 ? pageIdx % totalPages : 0;
  const start = safePage * TEAMS_PER_PAGE;
  const visibleTeams = list.slice(start, start + TEAMS_PER_PAGE);
  const squadsByTeam = breakSnapshot?.squadsByTeam || {};
  const minSquad = Number(tournament?.minPlayersPerTeam || 15);

  return (
    <div className={`w-full rounded-xl border px-4 py-2 flex items-center gap-4 shadow-xl ${theme.surfaceBar}`}>
      <div className={`flex items-center gap-2 border-r pr-4 shrink-0 ${theme.dividerLine}`}>
        <span className={`text-xs font-black uppercase tracking-[0.2em] ${theme.goldAccent}`}>
          Team Purses
        </span>
        {totalPages > 1 ? (
          <span className={`text-xs font-bold tabular-nums ${theme.mutedText}`}>
            {safePage + 1}/{totalPages}
          </span>
        ) : null}
      </div>

      <div
        className={`flex-1 grid items-center divide-x ${theme.dividerLine}`}
        style={{ gridTemplateColumns: `repeat(${Math.max(1, visibleTeams.length)}, minmax(0, 1fr))` }}
      >
        {visibleTeams.map((team) => {
          const idStr = team?._id ? String(team._id) : '';
          const squad = (idStr && squadsByTeam[idStr]) || squadsByTeam[team.teamName] || [];
          const boughtCount = Math.max(Number(team.squadCount || 0), squad.length);
          const isLeading = matchesLeadingTeam(team, activeLeader);
          const shortCode = team.shortName || getInitialsLabel(team.teamName, 'TM');

          return (
            <div
              key={team._id || team.teamName}
              className={`px-3 py-0.5 flex items-center justify-between gap-2 min-w-0 ${
                isLeading ? 'border-b-2 border-[#E5A93C]' : ''
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <TeamCrestBadge
                  logoUrl={team.logoUrl || team.logo}
                  teamName={team.teamName}
                  shortName={shortCode}
                  theme={{
                    crestBacking: theme.crestBacking,
                    surfaceRecessed: theme.surfaceElevated,
                    border: theme.dividerLine,
                    accentGoldText: theme.goldAccent
                  }}
                  sizeClass="w-7 h-7"
                  roundedClass="rounded-lg"
                  textClass="text-[10px]"
                />
                <div className="min-w-0 leading-tight">
                  <span className={`block text-sm font-black uppercase truncate ${isLeading ? theme.goldAccent : theme.headingText}`}>
                    {shortCode}
                  </span>
                  <span className={`block text-[11px] font-bold tabular-nums ${theme.mutedText}`}>
                    {boughtCount}/{minSquad}
                  </span>
                </div>
              </div>

              <CurrencyValue
                value={team.remainingPurse || 0}
                compact
                className={`text-base font-black shrink-0 ${isLeading ? theme.goldAccent : theme.emeraldText}`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
