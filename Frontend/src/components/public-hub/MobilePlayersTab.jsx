import { useMemo, useState } from 'react';
import { CheckCircle2, Clock, MapPin, Search, Star, XCircle } from 'lucide-react';
import {
  extractUniqueRoles,
  filterPublicPlayers,
  formatRupees,
  getInitials,
  getPlayerStatusCategory,
  getPlayerStatusCounts
} from './publicHubUtils';

const PlayerAvatar = ({ player }) => {
  const [failed, setFailed] = useState(false);

  return (
    <div className="w-12 h-12 rounded-xl bg-[#0F1419] border border-[#253041] overflow-hidden flex items-center justify-center shrink-0">
      {player?.photoUrl && !failed ? (
        <img
          src={player.photoUrl}
          alt={player.name || 'Player'}
          className="w-full h-full object-cover object-top"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="text-xs font-bold text-[#8B9BB0]">
          {getInitials(player?.name, 'PL')}
        </span>
      )}
    </div>
  );
};

export default function MobilePlayersTab({
  players = [],
  getTeamFullName,
  getTeamShortName
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');

  const counts = useMemo(() => getPlayerStatusCounts(players), [players]);
  const roles = useMemo(() => extractUniqueRoles(players), [players]);

  const filteredPlayers = useMemo(
    () => filterPublicPlayers(players, { searchQuery, statusFilter, roleFilter }),
    [players, searchQuery, statusFilter, roleFilter]
  );

  const statusTabs = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'upcoming', label: 'Upcoming', count: counts.upcoming },
    { id: 'sold', label: 'Sold', count: counts.sold },
    { id: 'unsold', label: 'Unsold', count: counts.unsold }
  ];

  return (
    <div className="space-y-3">
      {/* Search & Filters */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[#8B9BB0] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search player, city, role..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#161D26] border border-[#253041] text-sm text-[#F3F6FA] placeholder-[#8B9BB0] focus:outline-none focus:border-[#D99B26]"
          />
        </div>

        {/* Status Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {statusTabs.map((tab) => {
            const isActive = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`min-h-[36px] px-3 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors tabular-nums shrink-0 ${
                  isActive
                    ? 'bg-[#D99B26]/15 text-[#FBBF24] border-[#D99B26]/50'
                    : 'bg-[#161D26] text-[#8B9BB0] border-[#253041] hover:text-[#F3F6FA]'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>

        {/* Dynamic Role Chips */}
        {roles.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setRoleFilter('all')}
              className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap border transition-colors shrink-0 ${
                roleFilter === 'all'
                  ? 'bg-[#253041] text-[#F3F6FA] border-[#3A4B63]'
                  : 'bg-[#111720] text-[#8B9BB0] border-[#253041] hover:text-[#F3F6FA]'
              }`}
            >
              All Roles
            </button>
            {roles.map((role) => {
              const isActive = roleFilter.toLowerCase() === role.toLowerCase();
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => setRoleFilter(role)}
                  className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap border transition-colors shrink-0 ${
                    isActive
                      ? 'bg-[#253041] text-[#F3F6FA] border-[#3A4B63]'
                      : 'bg-[#111720] text-[#8B9BB0] border-[#253041] hover:text-[#F3F6FA]'
                  }`}
                >
                  {role}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Player List */}
      {filteredPlayers.length === 0 ? (
        <div className="rounded-2xl bg-[#161D26] border border-[#253041] p-8 text-center">
          <p className="text-sm font-semibold text-[#F3F6FA]">No players found</p>
          <p className="text-xs text-[#8B9BB0] mt-1">
            {players.length === 0
              ? 'Approved players will appear here once added by the organizer.'
              : 'Try adjusting your search or filter selection.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredPlayers.map((player) => {
            const statusCategory = getPlayerStatusCategory(player);
            const isIcon = Boolean(
              player.isIcon || String(player.auctionStatus || '').toLowerCase() === 'icon'
            );
            const teamShort = player.soldTo ? (getTeamShortName?.(player.soldTo) || getTeamFullName?.(player.soldTo)) : '';

            return (
              <div
                key={player._id}
                className="rounded-2xl bg-[#161D26] border border-[#253041] p-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <PlayerAvatar player={player} />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <h3 className="text-sm font-bold text-[#F3F6FA] truncate">
                        {player.name}
                      </h3>
                      {isIcon && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#D99B26]/15 text-[#FBBF24] border border-[#D99B26]/40 text-[9px] font-bold uppercase shrink-0">
                          <Star className="w-2.5 h-2.5 fill-current" />
                          Icon
                        </span>
                      )}
                    </div>

                    <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-[#8B9BB0] mt-0.5">
                      <span>{player.role || 'Player'}</span>
                      {player.age !== null && player.age !== undefined ? (
                        <span className="tabular-nums">• {player.age}y</span>
                      ) : null}
                      {player.city ? (
                        <span className="inline-flex items-center gap-0.5 truncate max-w-[140px]">
                          <span>•</span>
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">{player.city}</span>
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* Status & Valuation */}
                <div className="text-right shrink-0 space-y-1">
                  {statusCategory === 'sold' ? (
                    <>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#10B981]/15 border border-[#10B981]/35 text-[10px] font-bold uppercase text-[#34D399]">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{teamShort || 'Sold'}</span>
                      </span>
                      <div className="text-xs sm:text-sm font-bold text-[#10B981] tabular-nums">
                        {formatRupees(player.soldPrice)}
                      </div>
                    </>
                  ) : statusCategory === 'unsold' ? (
                    <>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-950/50 border border-rose-800/60 text-[10px] font-bold uppercase text-rose-300">
                        <XCircle className="w-3 h-3" />
                        <span>Unsold</span>
                      </span>
                      <div className="text-[11px] font-medium text-[#8B9BB0] tabular-nums">
                        Base {formatRupees(player.basePrice)}
                      </div>
                    </>
                  ) : (
                    <>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0F1419] border border-[#253041] text-[10px] font-bold uppercase text-[#CBD5E1]">
                        <Clock className="w-3 h-3 text-[#8B9BB0]" />
                        <span>Upcoming</span>
                      </span>
                      <div className="text-xs font-semibold text-[#CBD5E1] tabular-nums">
                        {formatRupees(player.basePrice)}
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
