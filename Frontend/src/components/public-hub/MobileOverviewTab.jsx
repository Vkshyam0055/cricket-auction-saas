import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Gavel,
  MapPin,
  Maximize2,
  Radio,
  Shield,
  Trophy,
  Users,
  Wallet,
  X,
  XCircle
} from 'lucide-react';
import {
  formatCompactCurrency,
  formatRupees,
  getInitials,
  getPhaseMeta,
  getPlayerStatusCounts,
  getRecentlyBidPlayers,
  getTopBids
} from './publicHubUtils';

export default function MobileOverviewTab({
  tournament,
  teams = [],
  players = [],
  breakSnapshot,
  phase = 'pre-auction',
  getTeamFullName,
  getTeamShortName,
  onSelectTab
}) {
  const [posterFailed, setPosterFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [showPosterModal, setShowPosterModal] = useState(false);

  useEffect(() => {
    if (!showPosterModal) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setShowPosterModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showPosterModal]);

  const counts = getPlayerStatusCounts(players);
  const recentBids = getRecentlyBidPlayers(players, 3);
  const topBids = getTopBids(players, breakSnapshot?.topBiddings, 3);
  const minPlayersPerTeam = Number(tournament?.minPlayersPerTeam || 15);
  const phaseMeta = getPhaseMeta(phase);

  const tournamentName = tournament?.name || 'Cricket Auction';
  const hasPoster = Boolean(tournament?.tournamentPoster && !posterFailed);

  const statusCopy = (() => {
    if (phase === 'live') {
      return 'Live bidding is active on stage right now.';
    }
    if (phase === 'paused') {
      return 'Auctioneer panel is currently paused. Live bidding resumes here as soon as the session reopens.';
    }
    if (phase === 'break') {
      return 'Auction is in intermission break. Browse updated squads and purse standings below.';
    }
    if (phase === 'completed') {
      return 'All auction pool rounds have concluded. Explore final rosters, total spend, and top bids.';
    }
    return `Auction has not started yet. Explore participating squads (${minPlayersPerTeam} min players/team) and approved players below.`;
  })();

  return (
    <div className="space-y-4">
      {/* Main Tournament Overview Card with Hero Header */}
      <section
        aria-label="Tournament Overview"
        className="rounded-2xl bg-[#161D26] border border-[#253041] overflow-hidden"
      >
        {/* Tournament Hero Info Banner */}
        <div
          className={`relative border-b border-[#253041] overflow-hidden ${
            hasPoster ? 'min-h-[168px] sm:min-h-[188px] flex flex-col justify-between' : 'bg-[#161D26]'
          }`}
        >
          {hasPoster ? (
            <>
              <img
                src={tournament.tournamentPoster}
                alt={`${tournamentName} Poster`}
                className="absolute inset-0 w-full h-full object-cover"
                onError={() => setPosterFailed(true)}
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#0F1419]/55 via-[#0F1419]/75 to-[#161D26]" />
            </>
          ) : null}

          <div className="relative z-10 p-4 flex-1 flex flex-col justify-between gap-4">
            {/* Hero Top Row: Logo + Status Pill + Optional Poster View Button */}
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-12 h-12 rounded-xl bg-[#0F1419] border border-[#253041] flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
                  {tournament?.logoUrl && !logoFailed ? (
                    <img
                      src={tournament.logoUrl}
                      alt={tournamentName}
                      className="w-full h-full object-contain bg-white p-0.5"
                      onError={() => setLogoFailed(true)}
                    />
                  ) : (
                    <span className="text-sm font-bold tracking-wider text-[#F3F6FA]">
                      {getInitials(tournamentName, 'CA')}
                    </span>
                  )}
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border shrink-0 ${phaseMeta.badgeClass}`}
                >
                  {phaseMeta.showPulseDot && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E11D48] animate-pulse" />
                  )}
                  <span>{phaseMeta.label}</span>
                </span>
              </div>

              {hasPoster && (
                <button
                  type="button"
                  onClick={() => setShowPosterModal(true)}
                  className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#0F1419]/85 hover:bg-[#0F1419] border border-[#253041] text-[11px] font-semibold text-[#F3F6FA] inline-flex items-center gap-1.5 transition-colors shrink-0"
                >
                  <Maximize2 className="w-3 h-3 text-[#D99B26]" />
                  <span>View Poster</span>
                </button>
              )}
            </div>

            {/* Hero Bottom Info: Tournament Name & Venue */}
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-bold text-[#F3F6FA] leading-tight tracking-tight break-words">
                {tournamentName}
              </h2>
              {tournament?.venue ? (
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#CBD5E1]">
                  <MapPin className="w-3.5 h-3.5 text-[#D99B26] shrink-0" />
                  <span className="break-words">{tournament.venue}</span>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Clean Overview Status & Metrics Body */}
        <div className="p-4 space-y-4">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#D99B26]">
              {phaseMeta.description}
            </span>
            <p className="text-xs text-[#8B9BB0] leading-relaxed">
              {statusCopy}
            </p>
          </div>

          {phase === 'live' && (
            <button
              type="button"
              onClick={() => onSelectTab?.('live')}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#E11D48]/15 hover:bg-[#E11D48]/25 border border-[#E11D48]/40 text-xs font-bold text-[#FB7185] flex items-center justify-between transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Radio className="w-4 h-4 animate-pulse" />
                <span>Auction Live On Stage — Watch Live</span>
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          {/* 2x2 Key Metrics */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3 rounded-xl bg-[#0F1419] border border-[#253041]">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#8B9BB0]">
                <Shield className="w-3.5 h-3.5 text-[#D99B26]" />
                <span>Teams</span>
              </div>
              <div className="text-xl font-bold text-[#F3F6FA] tabular-nums mt-1">
                {teams.length}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#0F1419] border border-[#253041]">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#8B9BB0]">
                <Users className="w-3.5 h-3.5 text-[#8B9BB0]" />
                <span>Approved Pool</span>
              </div>
              <div className="text-xl font-bold text-[#F3F6FA] tabular-nums mt-1">
                {counts.all}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#0F1419] border border-[#253041]">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#8B9BB0]">
                <Wallet className="w-3.5 h-3.5 text-[#10B981]" />
                <span>Team Purse</span>
              </div>
              <div className="text-xl font-bold text-[#10B981] tabular-nums mt-1">
                {formatCompactCurrency(tournament?.teamBudget)}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#0F1419] border border-[#253041]">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#8B9BB0]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                <span>Players Sold</span>
              </div>
              <div className="text-xl font-bold text-[#F3F6FA] tabular-nums mt-1">
                {counts.sold}
              </div>
            </div>
          </div>

          {/* Quick Navigation Tiles */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onSelectTab?.('teams')}
              className="min-h-[44px] px-3 py-2.5 rounded-xl bg-[#0F1419] hover:bg-[#1B2430] border border-[#253041] text-xs font-bold text-[#F3F6FA] flex items-center justify-center gap-2 transition-colors"
            >
              <Shield className="w-4 h-4 text-[#D99B26]" />
              <span>View Teams ({teams.length})</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectTab?.('players')}
              className="min-h-[44px] px-3 py-2.5 rounded-xl bg-[#0F1419] hover:bg-[#1B2430] border border-[#253041] text-xs font-bold text-[#F3F6FA] flex items-center justify-center gap-2 transition-colors"
            >
              <Users className="w-4 h-4 text-[#10B981]" />
              <span>View Players ({counts.all})</span>
            </button>
          </div>
        </div>
      </section>

      {/* Top Bids Preview */}
      {topBids.length > 0 && (
        <section className="rounded-2xl bg-[#161D26] border border-[#253041] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#253041] flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F3F6FA]">
              <Trophy className="w-3.5 h-3.5 text-[#D99B26]" />
              <span>Top Bids</span>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab?.('stats')}
              className="text-xs font-semibold text-[#D99B26] hover:underline"
            >
              Full Stats
            </button>
          </div>
          <div className="divide-y divide-[#253041]">
            {topBids.map((player, index) => {
              const teamLabel = getTeamShortName?.(player.soldTo) || getTeamFullName?.(player.soldTo) || 'Team';
              return (
                <div key={player._id || index} className="px-4 py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#F3F6FA] truncate">
                      #{index + 1} {player.name}
                    </p>
                    <p className="text-[11px] text-[#8B9BB0] truncate">
                      {player.role || 'Player'} • {teamLabel}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-[#10B981] tabular-nums shrink-0">
                    {formatRupees(player.soldPrice)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Recent Bid Decisions (Sold + Unsold, Newest-First) */}
      {recentBids.length > 0 && (
        <section className="rounded-2xl bg-[#161D26] border border-[#253041] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#253041] flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F3F6FA]">
              <Gavel className="w-3.5 h-3.5 text-[#D99B26]" />
              <span>Recently Bid</span>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab?.('players')}
              className="text-xs font-semibold text-[#D99B26] hover:underline"
            >
              All Players
            </button>
          </div>
          <div className="divide-y divide-[#253041]">
            {recentBids.map((player) => {
              const isUnsold = String(player.auctionStatus || '').trim().toLowerCase() === 'unsold';
              const teamLabel = !isUnsold
                ? (getTeamShortName?.(player.soldTo) || getTeamFullName?.(player.soldTo) || 'Team')
                : '';

              return (
                <div key={player._id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#F3F6FA] truncate">{player.name}</p>
                    <p className="text-[11px] text-[#8B9BB0] truncate">
                      {isUnsold
                        ? `${player.role || 'Player'}${player.city ? ` • ${player.city}` : ` • Base ${formatRupees(player.basePrice)}`}`
                        : `${player.role || 'Player'} • ${teamLabel}`}
                    </p>
                  </div>
                  {isUnsold ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-950/50 border border-rose-800/60 text-[10px] font-bold uppercase text-rose-300 shrink-0">
                      <XCircle className="w-3 h-3" />
                      <span>Unsold</span>
                    </span>
                  ) : (
                    <span className="text-sm font-bold text-[#10B981] tabular-nums shrink-0">
                      {formatRupees(player.soldPrice)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Uncropped Poster Modal */}
      {showPosterModal && hasPoster && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setShowPosterModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Tournament Poster"
        >
          <div
            className="relative max-w-md w-full bg-[#161D26] border border-[#253041] rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#253041]">
              <span className="text-xs font-bold uppercase tracking-wider text-[#F3F6FA]">
                {tournamentName}
              </span>
              <button
                type="button"
                onClick={() => setShowPosterModal(false)}
                className="p-1.5 rounded-lg text-[#8B9BB0] hover:text-[#F3F6FA] hover:bg-[#253041]/50"
                aria-label="Close Poster"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 bg-[#0F1419] flex items-center justify-center max-h-[75vh]">
              <img
                src={tournament.tournamentPoster}
                alt={`${tournamentName} Full Poster`}
                className="max-h-[70vh] w-auto rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
