import { useEffect, useState } from 'react';
import { CurrencyValue, TeamCrestBadge } from '../live-screen/BroadcastPrimitives';
import { getInitialsLabel } from '../live-screen/liveStageState';

const matchesLeadingTeam = (team, leadingTeam) => {
  if (!team || !leadingTeam) return false;
  const full = String(team.teamName || '').trim().toLowerCase();
  const short = String(team.shortName || '').trim().toLowerCase();
  const leadFull = String(leadingTeam.fullName || '').trim().toLowerCase();
  const leadShort = String(leadingTeam.shortName || '').trim().toLowerCase();
  return Boolean((leadFull && full && leadFull === full) || (leadShort && short && leadShort === short));
};

export default function BroadcastPurseTicker({
  orientation = 'landscape',
  teams = [],
  leadingTeam = null,
  isAwaitingTeam = false,
  breakSnapshot = null,
  tournament = null,
  theme
}) {
  const list = Array.isArray(teams) ? teams : [];
  const activeLeader = isAwaitingTeam ? null : leadingTeam;
  const perPage = orientation === 'portrait' ? 2 : 4;
  const totalPages = list.length > perPage ? Math.ceil(list.length / perPage) : 1;
  const [pageIdx, setPageIdx] = useState(0);

  useEffect(() => {
    if (totalPages <= 1) return undefined;
    const timer = setInterval(() => {
      setPageIdx((prev) => (prev + 1) % totalPages);
    }, 6000);
    return () => clearInterval(timer);
  }, [totalPages]);

  if (list.length === 0) return null;

  const safePage = totalPages > 1 ? pageIdx % totalPages : 0;
  const start = safePage * perPage;
  const visibleTeams = list.slice(start, start + perPage);
  const squadsByTeam = breakSnapshot?.squadsByTeam || {};
  const minSquad = Number(tournament?.minPlayersPerTeam || 15);

  return (
    <div className={`w-full rounded-2xl border px-5 py-3 flex items-center gap-4 shadow-2xl ${theme.surfaceBar}`}>
      <div className={`flex items-center gap-2.5 border-r pr-4 shrink-0 ${theme.dividerLine}`}>
        <span className={`text-sm font-black uppercase tracking-[0.18em] ${theme.goldAccent}`}>
          Team Purses
        </span>
        {totalPages > 1 ? (
          <span className={`px-2 py-0.5 rounded-md border text-xs font-black tabular-nums ${theme.surfaceChip}`}>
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
              className={`px-4 py-0.5 flex items-center justify-between gap-3 min-w-0 ${
                isLeading ? 'border-b-2 border-[#EAB308]' : ''
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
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
                  sizeClass="w-10 h-10"
                  roundedClass="rounded-xl"
                  textClass="text-xs"
                />
                <div className="min-w-0 leading-tight">
                  <span className={`block text-lg font-black uppercase truncate ${isLeading ? theme.goldAccent : theme.headingText}`}>
                    {shortCode}
                  </span>
                  <span className={`block text-sm font-bold tabular-nums ${theme.mutedText}`}>
                    {boughtCount}/{minSquad}
                  </span>
                </div>
              </div>

              <CurrencyValue
                value={team.remainingPurse || 0}
                compact
                className={`text-2xl font-black shrink-0 ${isLeading ? theme.goldAccent : theme.emeraldText}`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
