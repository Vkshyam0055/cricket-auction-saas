import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Gavel,
  LayoutGrid,
  MapPin,
  PauseCircle,
  Radio,
  Shield,
  Star,
  Trophy,
  Users,
  XCircle
} from 'lucide-react';
import {
  formatCompactCurrency,
  formatRupees,
  getInitials,
  getPlayerStatusCounts,
  getRecentlyBidPlayers
} from './publicHubUtils';

const PlayerPortrait = ({ player }) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="w-24 h-28 sm:w-28 sm:h-32 rounded-xl bg-[#0F1419] border border-[#253041] overflow-hidden flex items-center justify-center shrink-0">
      {player?.photoUrl && !imgFailed ? (
        <img
          src={player.photoUrl}
          alt={player.name || 'Player'}
          className="w-full h-full object-cover object-top"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <span className="text-xl font-bold text-[#8B9BB0]">
          {getInitials(player?.name, 'PL')}
        </span>
      )}
    </div>
  );
};

const STANDBY_COPY = {
  'pre-auction': {
    title: 'Auction Not Live Yet',
    body: 'Live bidding will appear here automatically as soon as the auctioneer starts the auction.',
    Icon: Radio
  },
  paused: {
    title: 'Auction Currently Paused',
    body: 'The auctioneer control panel is offline or paused. Live bidding will resume here automatically when restarted.',
    Icon: PauseCircle
  },
  break: {
    title: 'Auction Intermission Break',
    body: 'Bidding is temporarily paused for an intermission break. Check team purses, squads, or top bids while you wait.',
    Icon: Clock
  },
  completed: {
    title: 'Auction Completed',
    body: 'All auction rounds have finished. Review final squads, team purse standings, and top sales below.',
    Icon: Trophy
  },
  live: {
    title: 'Preparing Next Player',
    body: 'Waiting for the auctioneer to place the next player on stage.',
    Icon: Radio
  }
};

export default function MobileLiveTab({
  players = [],
  currentPlayer,
  liveBid = 0,
  liveTeam = '',
  liveTeamData = null,
  playerStatus = 'bidding',
  isAwaitingTeam = false,
  phase = 'pre-auction',
  resolveTeam,
  getTeamFullName,
  getTeamShortName,
  getTeamLogo,
  onSelectTab
}) {
  const counts = getPlayerStatusCounts(players);
  const recentBids = getRecentlyBidPlayers(players, 4);

  const showLiveStage = phase === 'live' && Boolean(currentPlayer);

  const activeBidderTeam = (liveTeam || liveTeamData) && !isAwaitingTeam
    ? (resolveTeam?.(liveTeamData) || resolveTeam?.(liveTeam) || liveTeamData)
    : null;
  const activeBidderName = activeBidderTeam ? (getTeamFullName?.(activeBidderTeam) || liveTeam) : '';
  const activeBidderShort = activeBidderTeam ? getTeamShortName?.(activeBidderTeam) : '';
  const activeBidderLogo = activeBidderTeam ? getTeamLogo?.(activeBidderTeam) : '';
  const activeBidderPurse = activeBidderTeam?.remainingPurse;

  const isSoldState = playerStatus === 'sold';
  const isUnsoldState = playerStatus === 'unsold';
  const standby = STANDBY_COPY[phase] || STANDBY_COPY['pre-auction'];
  const StandbyIcon = standby.Icon;

  return (
    <div className="space-y-4">
      {showLiveStage ? (
        /* GENUINELY LIVE ON-STAGE PLAYER CARD */
        <section className="rounded-2xl bg-[#161D26] border border-[#253041] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#253041] bg-[#111720] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F3F6FA]">
              <Gavel className="w-3.5 h-3.5 text-[#D99B26]" />
              <span>On Auction Stage</span>
            </div>
            <span className="text-[11px] font-semibold text-[#8B9BB0] tabular-nums">
              {counts.sold} Sold • {counts.upcoming} Left
            </span>
          </div>

          <div className="p-4 flex items-start gap-3.5">
            <PlayerPortrait key={currentPlayer._id || currentPlayer.name} player={currentPlayer} />

            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h2 className="text-lg sm:text-xl font-bold text-[#F3F6FA] leading-snug break-words">
                    {currentPlayer.name || 'Player'}
                  </h2>
                  {currentPlayer.isIcon && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#D99B26]/15 text-[#FBBF24] border border-[#D99B26]/40 text-[10px] font-bold uppercase">
                      <Star className="w-2.5 h-2.5 fill-current" />
                      Icon
                    </span>
                  )}
                </div>

                <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-[#8B9BB0] mt-1">
                  {currentPlayer.city ? (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>{currentPlayer.city}</span>
                    </span>
                  ) : null}
                  {currentPlayer.age !== null && currentPlayer.age !== undefined ? (
                    <span className="tabular-nums font-medium text-[#CBD5E1]">
                      {currentPlayer.age} yrs
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center flex-wrap gap-1.5">
                <span className="px-2 py-0.5 rounded-md bg-[#0F1419] border border-[#253041] text-[11px] font-semibold text-[#F3F6FA]">
                  {currentPlayer.role || 'Player'}
                </span>
                {currentPlayer.category ? (
                  <span className="px-2 py-0.5 rounded-md bg-[#0F1419] border border-[#253041] text-[11px] font-medium text-[#8B9BB0]">
                    {currentPlayer.category}
                  </span>
                ) : null}
              </div>

              <div className="pt-1 flex items-baseline gap-2">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-[#8B9BB0]">
                  Base Price
                </span>
                <span className="text-sm font-bold text-[#F3F6FA] tabular-nums">
                  {formatRupees(currentPlayer.basePrice)}
                </span>
              </div>
            </div>
          </div>

          {isSoldState && (
            <div className="mx-4 mb-3 px-3.5 py-2.5 rounded-xl bg-[#10B981]/15 border border-[#10B981]/40 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[#34D399] font-bold text-xs uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Sold{activeBidderShort ? ` to ${activeBidderShort}` : ''}</span>
              </div>
              <span className="text-base font-bold text-[#34D399] tabular-nums">
                {formatRupees(liveBid)}
              </span>
            </div>
          )}

          {isUnsoldState && (
            <div className="mx-4 mb-3 px-3.5 py-2.5 rounded-xl bg-rose-950/50 border border-rose-800/60 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-rose-300 font-bold text-xs uppercase tracking-wider">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>Unsold — Round 1</span>
              </div>
              <span className="text-xs font-medium text-rose-200/80">Round-2 Pool</span>
            </div>
          )}

          <div className="mx-4 mb-4 p-3.5 rounded-xl bg-[#0F1419] border border-[#253041] space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="block text-[10px] uppercase tracking-wider font-bold text-[#8B9BB0]">
                  {isSoldState ? 'Final Sold Price' : 'Current Bid'}
                </span>
                <span className="text-2xl sm:text-3xl font-bold text-[#10B981] tabular-nums tracking-tight">
                  {formatRupees(liveBid)}
                </span>
              </div>

              {isAwaitingTeam && !isSoldState && !isUnsoldState ? (
                <span className="px-2.5 py-1 rounded-lg bg-[#D99B26]/15 border border-[#D99B26]/40 text-[11px] font-semibold text-[#FBBF24]">
                  On-Stage Bid
                </span>
              ) : null}
            </div>

            {activeBidderName && !isAwaitingTeam && !isUnsoldState ? (
              <div className="pt-2.5 border-t border-[#253041] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#161D26] border border-[#253041] flex items-center justify-center overflow-hidden shrink-0">
                    {activeBidderLogo ? (
                      <img
                        src={activeBidderLogo}
                        alt={activeBidderName}
                        className="w-full h-full object-contain bg-white p-0.5"
                      />
                    ) : (
                      <span className="text-[10px] font-bold text-[#D99B26]">
                        {activeBidderShort || getInitials(activeBidderName, 'TM')}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="block text-[10px] uppercase font-bold tracking-wider text-[#8B9BB0]">
                      {isSoldState ? 'Winning Franchise' : 'Leading Team'}
                    </span>
                    <span className="block text-sm font-bold text-[#F3F6FA] truncate">
                      {activeBidderName}
                    </span>
                  </div>
                </div>

                {activeBidderPurse !== undefined ? (
                  <div className="text-right shrink-0">
                    <span className="block text-[10px] uppercase font-semibold text-[#8B9BB0]">
                      Purse Left
                    </span>
                    <span className="text-xs font-bold text-[#CBD5E1] tabular-nums">
                      {formatCompactCurrency(activeBidderPurse)}
                    </span>
                  </div>
                ) : null}
              </div>
            ) : !isAwaitingTeam && !isSoldState && !isUnsoldState ? (
              <div className="pt-2 border-t border-[#253041] flex items-center gap-1.5 text-xs text-[#8B9BB0]">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>Base price set — awaiting first bid</span>
              </div>
            ) : null}
          </div>
        </section>
      ) : (
        /* CALM NON-LIVE STANDBY CARD (Zero stale ₹0 bidding cards) */
        <section className="rounded-2xl bg-[#161D26] border border-[#253041] p-5 text-center space-y-4">
          <div className="w-11 h-11 rounded-xl bg-[#0F1419] border border-[#253041] mx-auto flex items-center justify-center text-[#D99B26]">
            <StandbyIcon className="w-5 h-5" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-base sm:text-lg font-bold text-[#F3F6FA]">
              {standby.title}
            </h2>
            <p className="text-xs text-[#8B9BB0] leading-relaxed max-w-sm mx-auto">
              {standby.body}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => onSelectTab?.('overview')}
              className="min-h-[42px] px-2 py-2 rounded-xl bg-[#0F1419] hover:bg-[#1B2430] border border-[#253041] text-xs font-semibold text-[#F3F6FA] flex items-center justify-center gap-1.5 transition-colors"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-[#D99B26]" />
              <span>Overview</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectTab?.('teams')}
              className="min-h-[42px] px-2 py-2 rounded-xl bg-[#0F1419] hover:bg-[#1B2430] border border-[#253041] text-xs font-semibold text-[#F3F6FA] flex items-center justify-center gap-1.5 transition-colors"
            >
              <Shield className="w-3.5 h-3.5 text-[#10B981]" />
              <span>Teams</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectTab?.('players')}
              className="min-h-[42px] px-2 py-2 rounded-xl bg-[#0F1419] hover:bg-[#1B2430] border border-[#253041] text-xs font-semibold text-[#F3F6FA] flex items-center justify-center gap-1.5 transition-colors"
            >
              <Users className="w-3.5 h-3.5 text-[#8B9BB0]" />
              <span>Players</span>
            </button>
          </div>
        </section>
      )}

      {/* RECENTLY BID FEED (Sold + Unsold, Newest-First) */}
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
                    <p className="text-sm font-semibold text-[#F3F6FA] truncate">
                      {player.name}
                    </p>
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
    </div>
  );
}
