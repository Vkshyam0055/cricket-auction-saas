import { Trophy } from 'lucide-react';
import {
  BroadcastPlayerPhoto,
  CurrencyValue,
  TeamCrestBadge
} from '../../live-screen/BroadcastPrimitives';
import { getPlayerDisplayMeta, getTopAuctionBiddings } from '../../live-screen/liveStageState';
import BroadcastSponsorPill from '../BroadcastSponsorPill';

export default function AuctionSummaryOverlay({
  orientation = 'landscape',
  tournament,
  sponsors = [],
  broadcastConfig = {},
  broadcastStats = {},
  breakSnapshot = {},
  players = [],
  teams = [],
  theme
}) {
  const isPortrait = orientation === 'portrait';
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
      <div className={`rounded-2xl border px-6 py-4 flex flex-wrap items-center justify-between gap-4 shadow-2xl ${theme.surfacePanel}`}>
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
            <span className={`block text-xs font-black uppercase tracking-[0.2em] ${theme.goldAccent}`}>
              Auction Progress Summary
            </span>
            <h1 className={`text-3xl font-black uppercase tracking-tight truncate max-w-[680px] ${theme.headingText}`}>
              {tournament?.name || 'Cricket Auction'}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          {showSponsors ? (
            <BroadcastSponsorPill
              sponsors={sponsors}
              rotationSec={broadcastConfig?.sponsorRotationSec}
              theme={theme}
              compact={isPortrait}
            />
          ) : null}
          <div className={`rounded-xl border px-5 py-2.5 text-right ${theme.surfaceChip}`}>
            <span className={`block text-xs font-black uppercase tracking-wider ${theme.mutedText}`}>
              Total Purse Spent
            </span>
            <CurrencyValue value={totalSpent} className={`text-2xl font-black ${theme.emeraldText}`} />
          </div>
        </div>
      </div>

      {/* 6 Enlarged KPI Tiles */}
      <div className={`grid ${isPortrait ? 'grid-cols-2' : 'grid-cols-6'} gap-4 shrink-0`}>
        {statCards.map((card) => (
          <div key={card.label} className={`rounded-2xl border px-5 py-4 shadow-xl ${theme.surfacePanel}`}>
            <span className={`block text-xs font-black uppercase tracking-[0.14em] ${theme.mutedText}`}>
              {card.label}
            </span>
            <span className={`block mt-1.5 text-5xl font-black tabular-nums leading-none ${card.cls}`}>
              {Number(card.value)}
            </span>
          </div>
        ))}
      </div>

      {/* Top Auction Buys (Excludes Pre-Assigned Icons) */}
      <div className={`flex-1 min-h-0 rounded-2xl border-2 p-6 flex flex-col gap-4 shadow-2xl ${theme.surfacePanel} ${theme.goldBorder}`}>
        <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3.5 shrink-0 ${theme.dividerLine}`}>
          <div className="flex items-center gap-2.5">
            <Trophy className={`w-6 h-6 ${theme.goldAccent}`} />
            <h2 className={`text-2xl font-black uppercase tracking-wider ${theme.headingText}`}>
              Top Auction Acquisitions
            </h2>
          </div>
          <span className={`text-sm font-bold uppercase tracking-wider ${theme.mutedText}`}>
            Remaining League Purse: <CurrencyValue value={totalRemaining} compact className={`font-black ${theme.emeraldText}`} />
          </span>
        </div>

        {topBuys.length === 0 ? (
          <div className={`flex-1 flex items-center justify-center text-2xl font-bold ${theme.mutedText}`}>
            No auctioned players sold yet.
          </div>
        ) : (
          <div className={`flex-1 min-h-0 grid ${isPortrait ? 'grid-cols-1' : 'grid-cols-2'} gap-4`}>
            {topBuys.map((player, idx) => {
              const meta = getPlayerDisplayMeta(player);
              return (
                <div
                  key={player._id || idx}
                  className={`rounded-2xl border px-5 py-4 flex items-center justify-between gap-4 shadow-lg ${theme.surfaceElevated}`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className={`text-2xl font-black tabular-nums w-9 shrink-0 ${theme.goldAccent}`}>
                      #{idx + 1}
                    </span>
                    <BroadcastPlayerPhoto
                      src={meta.photoUrl}
                      name={meta.name}
                      theme={{
                        surfaceMat: 'bg-[#0B0F14]',
                        surfaceElevated: 'bg-[#19222E]',
                        border: 'border-[#EAB308]/60',
                        mutedText: 'text-[#F1F5F9]'
                      }}
                      compact
                      roundedClass="rounded-full"
                      fallbackTextClass="text-lg"
                      className="w-20 h-20 shrink-0 border-2"
                    />
                    <div className="min-w-0">
                      <p className={`text-2xl font-black uppercase truncate ${theme.headingText}`}>
                        {meta.name}
                      </p>
                      <p className={`text-base font-bold uppercase tracking-wide truncate mt-0.5 ${theme.goldAccent}`}>
                        {player?.soldTo?.teamName || '—'}
                      </p>
                    </div>
                  </div>
                  <CurrencyValue
                    value={player.soldPrice || 0}
                    className={`text-3xl font-black shrink-0 ${theme.emeraldText}`}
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
