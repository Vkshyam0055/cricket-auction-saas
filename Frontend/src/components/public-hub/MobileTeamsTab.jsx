import { useMemo, useState } from 'react';
import { ChevronDown, Search, Star, Users, Wallet } from 'lucide-react';
import { formatCompactCurrency, formatRupees, getInitials, getTeamSquadPlayers } from './publicHubUtils';

const TeamBadge = ({ team }) => {
  const [failed, setFailed] = useState(false);

  return (
    <div className="w-11 h-11 rounded-xl bg-[#0F1419] border border-[#253041] flex items-center justify-center overflow-hidden shrink-0">
      {team?.logoUrl && !failed ? (
        <img
          src={team.logoUrl}
          alt={team.teamName || 'Team'}
          className="w-full h-full object-contain bg-white p-0.5"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="text-xs font-bold text-[#D99B26]">
          {team?.shortName || getInitials(team?.teamName, 'TM')}
        </span>
      )}
    </div>
  );
};

export default function MobileTeamsTab({
  teams = [],
  players = [],
  squadsByTeam = {},
  minPlayersPerTeam = 15
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedTeamId, setExpandedTeamId] = useState(null);

  const filteredTeams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return teams;
    return teams.filter((team) => {
      const name = String(team?.teamName || '').toLowerCase();
      const shortName = String(team?.shortName || '').toLowerCase();
      return name.includes(q) || shortName.includes(q);
    });
  }, [teams, searchQuery]);

  if (teams.length === 0) {
    return (
      <div className="rounded-2xl bg-[#161D26] border border-[#253041] p-8 text-center">
        <p className="text-sm font-semibold text-[#F3F6FA]">No teams added yet</p>
        <p className="text-xs text-[#8B9BB0] mt-1">
          Franchises will appear here as soon as the organizer registers them.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {teams.length > 6 && (
        <div className="relative">
          <Search className="w-4 h-4 text-[#8B9BB0] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search teams..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#161D26] border border-[#253041] text-sm text-[#F3F6FA] placeholder-[#8B9BB0] focus:outline-none focus:border-[#D99B26]"
          />
        </div>
      )}

      <div className="space-y-2.5">
        {filteredTeams.map((team) => {
          const teamId = String(team._id || team.teamName);
          const isExpanded = expandedTeamId === teamId;
          const squadPlayers = getTeamSquadPlayers(team, squadsByTeam, players);
          const squadCount = Math.max(Number(team.squadCount || 0), squadPlayers.length);
          const totalPurse = Number(team.totalPurse || 0);
          const remainingPurse = Number(team.remainingPurse || 0);
          const spentPurse = Math.max(0, totalPurse - remainingPurse);
          const spentRatio = totalPurse > 0 ? Math.min(100, Math.round((spentPurse / totalPurse) * 100)) : 0;

          return (
            <div
              key={teamId}
              className="rounded-2xl bg-[#161D26] border border-[#253041] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setExpandedTeamId(isExpanded ? null : teamId)}
                aria-expanded={isExpanded}
                className="w-full min-h-[44px] p-3.5 text-left flex items-center justify-between gap-3 hover:bg-[#1B2430]/50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <TeamBadge team={team} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <h3 className="text-sm font-bold text-[#F3F6FA] truncate">
                        {team.teamName}
                      </h3>
                      {team.shortName ? (
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#0F1419] border border-[#253041] text-[#8B9BB0] shrink-0">
                          {team.shortName}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-3 mt-1 text-xs">
                      <span className="inline-flex items-center gap-1 font-bold text-[#10B981] tabular-nums">
                        <Wallet className="w-3.5 h-3.5 shrink-0" />
                        <span>{formatCompactCurrency(remainingPurse)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#8B9BB0] tabular-nums">
                        <Users className="w-3.5 h-3.5 shrink-0" />
                        <span>{squadCount}/{minPlayersPerTeam}</span>
                      </span>
                    </div>

                    <div className="mt-2 h-1.5 w-full rounded-full bg-[#0F1419] overflow-hidden">
                      <div
                        className="h-full bg-[#10B981] transition-all duration-300"
                        style={{ width: `${spentRatio}%` }}
                      />
                    </div>
                  </div>
                </div>

                <ChevronDown
                  className={`w-4 h-4 text-[#8B9BB0] shrink-0 transition-transform duration-200 ${
                    isExpanded ? 'rotate-180 text-[#F3F6FA]' : ''
                  }`}
                />
              </button>

              {isExpanded && (
                <div className="border-t border-[#253041] bg-[#111720]">
                  <div className="px-4 py-2 flex items-center justify-between text-[11px] text-[#8B9BB0] border-b border-[#253041]/70">
                    <span>Remaining: <strong className="text-[#10B981] tabular-nums">{formatRupees(remainingPurse)}</strong></span>
                    <span>Total Purse: <strong className="text-[#CBD5E1] tabular-nums">{formatCompactCurrency(totalPurse)}</strong></span>
                  </div>

                  {squadPlayers.length === 0 ? (
                    <div className="px-4 py-4 text-xs text-[#8B9BB0] text-center">
                      No players acquired yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#253041]/70">
                      {squadPlayers.map((player) => {
                        const isIcon = Boolean(
                          player.isIcon || String(player.auctionStatus || '').toLowerCase() === 'icon'
                        );
                        return (
                          <div key={player._id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs sm:text-sm font-semibold text-[#F3F6FA] truncate">
                                  {player.name}
                                </span>
                                {isIcon && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#D99B26]/15 text-[#FBBF24] border border-[#D99B26]/40 text-[9px] font-bold uppercase shrink-0">
                                    <Star className="w-2.5 h-2.5 fill-current" />
                                    Icon
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-[#8B9BB0] truncate">
                                {player.role || 'Player'}
                                {player.age !== null && player.age !== undefined ? ` • ${player.age}y` : ''}
                                {player.city ? ` • ${player.city}` : ''}
                              </p>
                            </div>
                            <span className="text-xs sm:text-sm font-bold text-[#10B981] tabular-nums shrink-0">
                              {formatRupees(player.soldPrice)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {filteredTeams.length === 0 && (
          <div className="rounded-2xl bg-[#161D26] border border-[#253041] p-6 text-center text-xs text-[#8B9BB0]">
            No teams match &ldquo;{searchQuery}&rdquo;.
          </div>
        )}
      </div>
    </div>
  );
}
