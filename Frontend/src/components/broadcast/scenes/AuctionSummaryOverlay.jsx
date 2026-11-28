import { Trophy } from 'lucide-react';
import {
  BroadcastPlayerPhoto,
  CurrencyValue,
  TeamCrestBadge,
} from '../../live-screen/BroadcastPrimitives';
import { getPlayerDisplayMeta, getTopAuctionBiddings } from '../../live-screen/liveStageState';
import BroadcastSponsorPill from '../BroadcastSponsorPill';

/* ── Medal colours for top-6 acquisition slots ──────────────────────────── */
const RANK_STYLES = [
  { rankLabel: '#1', labelCls: 'text-[#FCD34D]', borderCls: 'border-2 border-[#EAB308]/[0.80]', extraCls: 'shadow-[0_0_0_1px_rgba(234,179,8,0.25)]' },
  { rankLabel: '#2', labelCls: 'text-[#CBD5E1]', borderCls: 'border-l-[3px] border-[#94A3B8]',  extraCls: '' },
  { rankLabel: '#3', labelCls: 'text-[#F97316]', borderCls: 'border-l-[3px] border-[#F97316]',  extraCls: '' },
  { rankLabel: '#4', labelCls: 'text-[#94A3B8]', borderCls: '', extraCls: '' },
  { rankLabel: '#5', labelCls: 'text-[#94A3B8]', borderCls: '', extraCls: '' },
  { rankLabel: '#6', labelCls: 'text-[#94A3B8]', borderCls: '', extraCls: '' },
];

export default function AuctionSummaryOverlay({
  orientation     = 'landscape',
  tournament,
  sponsors        = [],
  broadcastConfig = {},
  broadcastStats  = {},
  breakSnapshot   = {},
  players         = [],
  teams           = [],
  theme,
}) {
  const isPortrait   = orientation === 'portrait';
  const showSponsors = broadcastConfig?.showSponsors !== false;

  const soldSource = Array.isArray(breakSnapshot?.soldPlayers) && breakSnapshot.soldPlayers.length > 0
    ? breakSnapshot.soldPlayers
    : players;
  const topBuys = getTopAuctionBiddings(soldSource, 6);

  const totalPurse     = teams.reduce((sum, t) => sum + Number(t?.totalPurse     || 0), 0);
  const totalRemaining = teams.reduce((sum, t) => sum + Number(t?.remainingPurse || 0), 0);
  const totalSpent     = Math.max(0, totalPurse - totalRemaining);

  const statCards = [
    { label: 'TOTAL POOL',     value: broadcastStats.total         || 0, cls: theme.headingText, accentKey: 'total'        },
    { label: 'ICON / RETAINED', value: broadcastStats.iconRetained || 0, cls: theme.goldAccent,  accentKey: 'iconRetained' },
    { label: 'SOLD',           value: broadcastStats.sold          || 0, cls: theme.emeraldText, accentKey: 'sold'         },
    { label: 'UNSOLD',         value: broadcastStats.unsold        || 0, cls: theme.crimsonText, accentKey: 'unsold'       },
    { label: 'AVAILABLE',      value: broadcastStats.available     || 0, cls: theme.bodyText,    accentKey: 'available'    },
    { label: 'TO PURCHASE',    value: broadcastStats.toPurchase    || 0, cls: theme.goldAccent,  accentKey: 'toPurchase'   },
  ];

  return (
    <div className="w-full h-full flex flex-col justify-between gap-5">

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div
        className={`
          rounded-2xl border shadow-2xl overflow-hidden
          flex flex-wrap items-center justify-between gap-4
          ${theme.surfacePanel}
        `}
      >
        <div className="flex items-stretch min-w-0 flex-1">
          {/* Gold left accent bar */}
          <div className="w-1.5 shrink-0 bg-[#EAB308] self-stretch rounded-l-2xl" />

          <div className="flex items-center gap-4 px-5 py-4 min-w-0 flex-1">
            <TeamCrestBadge
              logoUrl={tournament?.logoUrl}
              teamName={tournament?.name || 'Tournament'}
              theme={{
                crestBacking:    theme.crestBacking,
                surfaceRecessed: theme.surfaceElevated,
                border:          theme.dividerLine,
                accentGoldText:  theme.goldAccent,
              }}
              sizeClass="w-14 h-14"
              roundedClass="rounded-xl"
            />
            <div className="min-w-0">
              <span className={`block text-xs font-black uppercase tracking-[0.20em] ${theme.goldAccent}`}>
                Auction Progress Summary
              </span>
              <h1 className={`text-3xl font-black uppercase tracking-tight truncate max-w-[640px] mt-0.5 ${theme.headingText}`}>
                {tournament?.name || 'Cricket Auction'}
              </h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0 pr-5">
          {showSponsors ? (
            <BroadcastSponsorPill
              sponsors={sponsors}
              rotationSec={broadcastConfig?.sponsorRotationSec}
              theme={theme}
              compact={isPortrait}
            />
          ) : null}

          {/* Total purse spent chip */}
          <div
            className={`
              rounded-xl border px-5 py-2.5 text-right overflow-hidden relative
              ${theme.surfaceChip}
            `}
          >
            <div className="absolute top-0 inset-x-0 h-[3px] bg-[#10B981]" />
            <span className={`block text-xs font-black uppercase tracking-wider ${theme.mutedText}`}>
              Total Purse Spent
            </span>
            <CurrencyValue
              value={totalSpent}
              className={`text-2xl font-black tabular-nums ${theme.emeraldText}`}
            />
          </div>
        </div>
      </div>

      {/* ── 6 KPI tiles ──────────────────────────────────────────────────── */}
      <div className={`grid ${isPortrait ? 'grid-cols-2' : 'grid-cols-6'} gap-4 shrink-0`}>
        {statCards.map((card) => {
          const topBorderCls = theme.kpiAccents?.[card.accentKey] || 'border-t-[3px] border-t-white/[0.20]';
          return (
            <div
              key={card.label}
              className={`
                rounded-2xl border px-5 py-4 shadow-xl overflow-hidden
                ${theme.surfacePanel} ${topBorderCls}
              `}
            >
              <span className={`block text-[0.65rem] font-black uppercase tracking-[0.14em] ${theme.mutedText}`}>
                {card.label}
              </span>
              <span className={`block mt-1.5 text-5xl font-black tabular-nums leading-none ${card.cls}`}>
                {Number(card.value)}
              </span>
            </div>
          );
        })}
      </div>

      {/* ── Top Auction Acquisitions ──────────────────────────────────────── */}
      <div
        className={`
          flex-1 min-h-0 rounded-2xl border-2 p-6 flex flex-col gap-4 shadow-2xl overflow-hidden
          ${theme.surfacePanel} ${theme.goldBorder}
        `}
      >
        {/* Section header */}
        <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3.5 shrink-0 ${theme.dividerLine}`}>
          <div className="flex items-center gap-2.5">
            <Trophy className={`w-6 h-6 ${theme.goldAccent}`} />
            <h2 className={`text-2xl font-black uppercase tracking-wider ${theme.headingText}`}>
              Top Auction Acquisitions
            </h2>
          </div>
          <span className={`text-sm font-bold uppercase tracking-wider ${theme.mutedText}`}>
            Remaining League Purse:{' '}
            <CurrencyValue
              value={totalRemaining}
              compact
              className={`font-black tabular-nums ${theme.emeraldText}`}
            />
          </span>
        </div>

        {topBuys.length === 0 ? (
          <div className={`flex-1 flex items-center justify-center text-2xl font-bold ${theme.mutedText}`}>
            No auctioned players sold yet.
          </div>
        ) : (
          <div className={`flex-1 min-h-0 grid ${isPortrait ? 'grid-cols-1' : 'grid-cols-2'} gap-4`}>
            {topBuys.map((player, idx) => {
              const meta      = getPlayerDisplayMeta(player);
              const rankStyle = RANK_STYLES[idx] || RANK_STYLES[RANK_STYLES.length - 1];

              return (
                <div
                  key={player._id || idx}
                  className={`
                    rounded-2xl border px-5 py-4 flex items-center justify-between gap-4
                    shadow-lg overflow-hidden
                    ${theme.surfaceElevated} ${rankStyle.borderCls} ${rankStyle.extraCls || ''}
                  `}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    {/* Rank */}
                    <span className={`text-2xl font-black tabular-nums w-9 shrink-0 ${rankStyle.labelCls}`}>
                      #{idx + 1}
                    </span>

                    {/* Player photo */}
                    <BroadcastPlayerPhoto
                      src={meta.photoUrl}
                      name={meta.name}
                      theme={{
                        surfaceMat:    'bg-[#0A0D12]',
                        surfaceElevated: 'bg-[#19222E]',
                        border:        'border-[#EAB308]/[0.55]',
                        mutedText:     'text-[#F1F5F9]',
                      }}
                      compact
                      roundedClass="rounded-full"
                      fallbackTextClass="text-lg"
                      className="w-[5.5rem] h-[5.5rem] shrink-0 border-2"
                    />

                    {/* Name + team */}
                    <div className="min-w-0">
                      <p className={`text-[1.6rem] font-black uppercase truncate ${theme.headingText}`}>
                        {meta.name}
                      </p>
                      <p className={`text-base font-bold uppercase tracking-wide truncate mt-0.5 ${theme.goldAccent}`}>
                        {player?.soldTo?.teamName || '—'}
                      </p>
                    </div>
                  </div>

                  {/* Sold price */}
                  <CurrencyValue
                    value={player.soldPrice || 0}
                    className={`text-[1.9rem] font-black shrink-0 tabular-nums ${theme.emeraldText}`}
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
