import { useState } from 'react';
import { BarChart3, Trophy, Wallet } from 'lucide-react';
import { formatCompactCurrency, formatRupees, getInitials, getTopBids } from './publicHubUtils';

const BidPlayerAvatar = ({ player }) => {
  const [failed, setFailed] = useState(false);

  return (
    <div className="w-9 h-9 rounded-lg bg-[#0F1419] border border-[#253041] overflow-hidden flex items-center justify-center shrink-0">
      {player?.photoUrl && !failed ? (
        <img
          src={player.photoUrl}
          alt={player.name || 'Player'}
          className="w-full h-full object-cover object-top"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="text-[10px] font-bold text-[#8B9BB0]">
          {getInitials(player?.name, 'PL')}
        </span>
      )}
    </div>
  );
};

export default function MobileStatsTab({
  teams = [],
  players = [],
  breakSnapshot,
  getTeamFullName,
  getTeamShortName
}) {
  const summary = breakSnapshot?.summary || {};
  const topBids = getTopBids(players, breakSnapshot?.topBiddings, 10);

  const sortedTeamsByPurse = [...teams].sort(
    (a, b) => Number(b?.remainingPurse || 0) - Number(a?.remainingPurse || 0)
  );

  return (
    <div className="space-y-4">
      {/* 2x2 Summary KPI Grid */}
      <section className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-[#161D26] border border-[#253041] p-3.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8B9BB0]">
            Players Sold
          </span>
          <div className="text-2xl font-bold text-[#F3F6FA] tabular-nums mt-1">
            {Number(summary.soldPlayers || 0)}
          </div>
          <p className="text-[11px] text-[#8B9BB0] tabular-nums mt-0.5">
            Avg {formatCompactCurrency(summary.avgPlayerPrice)}
          </p>
        </div>

        <div className="rounded-2xl bg-[#161D26] border border-[#253041] p-3.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8B9BB0]">
            Total Spend
          </span>
          <div className="text-2xl font-bold text-[#10B981] tabular-nums mt-1">
            {formatCompactCurrency(summary.totalSoldValue)}
          </div>
          <p className="text-[11px] text-[#8B9BB0] tabular-nums mt-0.5">
            Across {Number(summary.totalTeams || teams.length)} teams
          </p>
        </div>

        <div className="rounded-2xl bg-[#161D26] border border-[#253041] p-3.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8B9BB0]">
            Remaining Pool
          </span>
          <div className="text-2xl font-bold text-[#F3F6FA] tabular-nums mt-1">
            {Number(summary.readyForAuction || 0)}
          </div>
          <p className="text-[11px] text-[#8B9BB0] tabular-nums mt-0.5">
            {Number(summary.unsoldPlayers || 0)} unsold
          </p>
        </div>

        <div className="rounded-2xl bg-[#161D26] border border-[#253041] p-3.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8B9BB0]">
            Purse Remaining
          </span>
          <div className="text-2xl font-bold text-[#F3F6FA] tabular-nums mt-1">
            {formatCompactCurrency(summary.totalRemainingPurse)}
          </div>
          <p className="text-[11px] text-[#8B9BB0] tabular-nums mt-0.5">
            Of {formatCompactCurrency(summary.totalLeaguePurse)}
          </p>
        </div>
      </section>

      {/* Top Highest Bids */}
      <section className="rounded-2xl bg-[#161D26] border border-[#253041] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#253041] flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F3F6FA]">
            <Trophy className="w-4 h-4 text-[#D99B26]" />
            <span>Top Highest Bids</span>
          </div>
          <span className="text-[11px] text-[#8B9BB0] tabular-nums">
            Top {topBids.length}
          </span>
        </div>

        {topBids.length === 0 ? (
          <div className="px-4 py-6 text-center text-xs text-[#8B9BB0]">
            Top bids will appear here once players are sold.
          </div>
        ) : (
          <div className="divide-y divide-[#253041]">
            {topBids.map((player, index) => {
              const teamLabel = getTeamShortName?.(player.soldTo) || getTeamFullName?.(player.soldTo) || 'Team';
              return (
                <div key={player._id || index} className="px-4 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-5 text-xs font-bold text-[#8B9BB0] tabular-nums shrink-0">
                      #{index + 1}
                    </span>
                    <BidPlayerAvatar player={player} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F3F6FA] truncate">
                        {player.name}
                      </p>
                      <p className="text-[11px] text-[#8B9BB0] truncate">
                        {player.role || 'Player'} • {teamLabel}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-[#10B981] tabular-nums shrink-0">
                    {formatRupees(player.soldPrice)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Remaining Team Purse Comparison */}
      <section className="rounded-2xl bg-[#161D26] border border-[#253041] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#253041] flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F3F6FA]">
            <BarChart3 className="w-4 h-4 text-[#10B981]" />
            <span>Purse Standings</span>
          </div>
          <Wallet className="w-3.5 h-3.5 text-[#8B9BB0]" />
        </div>

        {sortedTeamsByPurse.length === 0 ? (
          <div className="px-4 py-6 text-center text-xs text-[#8B9BB0]">
            No teams registered yet.
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {sortedTeamsByPurse.map((team) => {
              const total = Number(team.totalPurse || 0);
              const left = Number(team.remainingPurse || 0);
              const pctLeft = total > 0 ? Math.min(100, Math.round((left / total) * 100)) : 0;

              return (
                <div key={team._id || team.teamName} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#F3F6FA] truncate">
                      {team.teamName}
                    </span>
                    <span className="font-bold text-[#10B981] tabular-nums shrink-0">
                      {formatCompactCurrency(left)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#0F1419] overflow-hidden">
                    <div
                      className="h-full bg-[#10B981] transition-all duration-300"
                      style={{ width: `${pctLeft}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
