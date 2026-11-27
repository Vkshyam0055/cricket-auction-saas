import { Trophy } from 'lucide-react';
import {
  BroadcastPlayerPhoto,
  CurrencyValue,
  TeamCrestBadge
} from '../../live-screen/BroadcastPrimitives';
import { getPlayerDisplayMeta, getTopAuctionBiddings } from '../../live-screen/liveStageState';
import BroadcastSponsorPill from '../BroadcastSponsorPill';

export default function AuctionSummaryOverlay({
  tournament,
  sponsors = [],
  broadcastConfig = {},
  broadcastStats = {},
  breakSnapshot = {},
  players = [],
  teams = [],
  theme
}) {
  const showSponsors = broadcastConfig?.showSponsors !== false;
  const soldSource = Array.isArray(breakSnapshot?.soldPlayers) && breakSnapshot.soldPlayers.length > 0
    ? breakSnapshot.soldPlayers
    : players;
  const topBuys = getTopAuctionBiddings(soldSource, 6);

  const totalPurse = teams.reduce((sum, t) => sum + Number(t?.totalPurse || 0), 0);
  const totalRemaining = teams.reduce((sum, t) => sum + Number(t?.remainingPurse || 0), 0);
  const totalSpent = Math.max(0, totalPurse - totalRemaining);

  const statCards = [
    { label: 'TOTAL POOL', value: broadcastStats.total || 0, cls: theme.headingText },
    { label: 'ICON / RETAINED', value: broadcastStats.iconRetained || 0, cls: theme.goldAccent },
    { label: 'SOLD', value: broadcastStats.sold || 0, cls: theme.emeraldText },
    { label: 'UNSOLD', value: broadcastStats.unsold || 0, cls: theme.crimsonText },
    { label: 'AVAILABLE', value: broadcastStats.available || 0, cls: theme.bodyText },
    { label: 'TO PURCHASE', value: broadcastStats.toPurchase || 0, cls: theme.goldAccent }
  ];

  return (
    <div className="w-full h-full flex flex-col justify-between gap-5">
      {/* Header */}
      <div className={`rounded-2xl border px-6 py-4 flex items-center justify-between gap-6 shadow-2xl ${theme.surfacePanel}`}>
        <div className="flex items-center gap-4 min-w-0">
          <TeamCrestBadge
            logoUrl={tournament?.logoUrl}
            teamName={tournament?.name || 'Tournament'}
            theme={{
              crestBacking: theme.crestBacking,
              surfaceRecessed: theme.surfaceElevated,
              border: theme.dividerLine,
              accentGoldText: theme.goldAccent
            }}
            sizeClass="w-14 h-14"
            roundedClass="rounded-xl"
          />
          <div className="min-w-0">
            <span className={`block text-xs font-black uppercase tracking-[0.22em] ${theme.goldAccent}`}>
              Auction Progress Summary
            </span>
            <h1 className={`text-3xl font-black uppercase tracking-tight truncate ${theme.headingText}`}>
              {tournament?.name || 'Cricket Auction'}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-5 shrink-0">
          {showSponsors ? (
            <BroadcastSponsorPill
              sponsors={sponsors}
              rotationSec={broadcastConfig?.sponsorRotationSec}
              theme={theme}
            />
          ) : null}
          <div className={`rounded-xl border px-5 py-2 text-right ${theme.surfaceChip}`}>
            <span className={`block text-[11px] font-black uppercase tracking-wider ${theme.mutedText}`}>
              Total Purse Spent
            </span>
            <CurrencyValue value={totalSpent} className={`text-2xl font-black ${theme.emeraldText}`} />
          </div>
        </div>
      </div>

      {/* 6 KPI Tiles */}
      <div className="grid grid-cols-6 gap-4 shrink-0">
        {statCards.map((card) => (
          <div key={card.label} className={`rounded-2xl border px-5 py-4 shadow-xl ${theme.surfacePanel}`}>
            <span className={`block text-xs font-black uppercase tracking-[0.16em] ${theme.mutedText}`}>
              {card.label}
            </span>
            <span className={`block mt-1.5 text-4xl font-black tabular-nums leading-none ${card.cls}`}>
              {Number(card.value)}
            </span>
          </div>
        ))}
      </div>

      {/* Top Auction Buys (Strictly Excludes Pre-Assigned Icons) */}
      <div className={`flex-1 min-h-0 rounded-2xl border-2 p-6 flex flex-col gap-4 shadow-2xl ${theme.surfacePanel} ${theme.goldBorder}`}>
        <div className="flex items-center justify-between border-b pb-3 shrink-0 border-[#273246]">
          <div className="flex items-center gap-2.5">
            <Trophy className={`w-6 h-6 ${theme.goldAccent}`} />
            <h2 className={`text-xl font-black uppercase tracking-wider ${theme.headingText}`}>
              Top Auction Acquisitions
            </h2>
          </div>
          <span className={`text-xs font-bold uppercase tracking-widest ${theme.mutedText}`}>
            Remaining League Purse: <CurrencyValue value={totalRemaining} compact className={theme.emeraldText} />
          </span>
        </div>

        {topBuys.length === 0 ? (
          <div className={`flex-1 flex items-center justify-center text-lg font-bold ${theme.mutedText}`}>
            No auctioned players sold yet.
          </div>
        ) : (
          <div className="flex-1 min-h-0 grid grid-cols-2 gap-4">
            {topBuys.map((player, idx) => {
              const meta = getPlayerDisplayMeta(player);
              return (
                <div
                  key={player._id || idx}
                  className={`rounded-xl border px-5 py-3.5 flex items-center justify-between gap-4 ${theme.surfaceElevated}`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className={`text-xl font-black tabular-nums w-7 shrink-0 ${theme.goldAccent}`}>
                      #{idx + 1}
                    </span>
                    <BroadcastPlayerPhoto
                      src={meta.photoUrl}
                      name={meta.name}
                      theme={{
                        surfaceMat: 'bg-[#0F1624]',
                        surfaceElevated: 'bg-[#172033]',
                        border: 'border-[#334155]',
                        mutedText: 'text-[#CBD5E1]'
                      }}
                      compact
                      roundedClass="rounded-full"
                      fallbackTextClass="text-sm"
                      className="w-14 h-14 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className={`text-xl font-black uppercase truncate ${theme.headingText}`}>
                        {meta.name}
                      </p>
                      <p className={`text-sm font-semibold truncate ${theme.mutedText}`}>
                        {player?.soldTo?.teamName || '—'}
                      </p>
                    </div>
                  </div>
                  <CurrencyValue
                    value={player.soldPrice || 0}
                    className={`text-2xl font-black shrink-0 ${theme.emeraldText}`}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
