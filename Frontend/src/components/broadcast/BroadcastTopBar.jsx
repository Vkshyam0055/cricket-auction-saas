import { TeamCrestBadge } from '../live-screen/BroadcastPrimitives';
import BroadcastSponsorPill from './BroadcastSponsorPill';

const POOL_STAT_ITEMS = [
  { key: 'total',        label: 'TOTAL',       toneKey: 'headingText' },
  { key: 'iconRetained', label: 'ICON',         toneKey: 'goldAccent'  },
  { key: 'sold',         label: 'SOLD',         toneKey: 'emeraldText' },
  { key: 'unsold',       label: 'UNSOLD',       toneKey: 'crimsonText' },
  { key: 'available',    label: 'AVAIL',        toneKey: 'bodyText'    },
  { key: 'toPurchase',   label: 'TO BUY',       toneKey: 'goldAccent'  },
];

/** Accent dot for each stat cell — matches the top-border accent color palette */
const STAT_DOT_COLOR = {
  headingText: 'bg-white/[0.40]',
  goldAccent:  'bg-[#F59E0B]',
  emeraldText: 'bg-[#10B981]',
  crimsonText: 'bg-[#EF4444]',
  bodyText:    'bg-white/[0.30]',
};

export default function BroadcastTopBar({
  orientation = 'landscape',
  tournament,
  sponsors = [],
  broadcastConfig = {},
  broadcastStats = {},
  theme
}) {
  const tournamentName = tournament?.name || 'Cricket Auction';
  const venue          = String(tournament?.venue || '').trim();
  const showSponsors   = broadcastConfig?.showSponsors !== false;
  const showPoolStats  = broadcastConfig?.showPoolStats !== false;
  const isPortrait     = orientation === 'portrait';

  /* ── Identity card ─────────────────────────────────────────────────────── */
  const identityCard = (
    <div
      className={`
        flex items-center gap-4 rounded-2xl border shadow-2xl min-w-0 overflow-hidden
        ${theme.surfaceBar}
      `}
    >
      {/* Gold left-edge accent stripe */}
      <div className="self-stretch w-1.5 shrink-0 bg-[#EAB308] rounded-l-2xl" />

      <div className="flex items-center gap-4 py-3 pr-5 min-w-0">
        <TeamCrestBadge
          logoUrl={tournament?.logoUrl}
          teamName={tournamentName}
          theme={{
            crestBacking:   theme.crestBacking,
            surfaceRecessed: theme.surfaceElevated,
            border:         theme.dividerLine,
            accentGoldText: theme.goldAccent,
          }}
          sizeClass="w-14 h-14"
          roundedClass="rounded-xl"
          textClass="text-lg"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            {/* LIVE badge */}
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#EF4444] px-2.5 py-0.5 text-xs font-black uppercase tracking-[0.18em] text-white shrink-0 shadow-md">
              <span className={`w-1.5 h-1.5 rounded-full bg-white animate-pulse`} />
              LIVE
            </span>
            {venue ? (
              <span className={`text-xs font-bold uppercase tracking-wider truncate ${theme.mutedText}`}>
                {venue}
              </span>
            ) : null}
          </div>
          <h1
            className={`
              text-2xl font-black uppercase tracking-wide truncate mt-0.5
              ${isPortrait ? 'max-w-[400px]' : 'max-w-[520px]'}
              ${theme.headingText}
            `}
          >
            {tournamentName}
          </h1>
        </div>
      </div>
    </div>
  );

  /* ── Stats bar ─────────────────────────────────────────────────────────── */
  const statsBar = showPoolStats ? (
    <div
      className={`
        ${isPortrait ? 'w-full grid grid-cols-6' : 'flex items-center shrink-0'}
        rounded-2xl border shadow-2xl overflow-hidden
        ${theme.surfaceBar} ${theme.dividerLine}
      `}
    >
      {POOL_STAT_ITEMS.map((item, i) => {
        const bgCls  = theme.statBg?.[item.toneKey] || 'bg-white/[0.04]';
        const dotCls = STAT_DOT_COLOR[item.toneKey] || 'bg-white/[0.30]';
        return (
          <div
            key={item.key}
            className={`
              ${isPortrait ? 'px-2' : 'px-5'} py-3 text-center
              ${bgCls}
              ${i > 0 ? 'border-l border-white/[0.10]' : ''}
              flex flex-col items-center gap-0.5
            `}
          >
            <div className="flex items-center gap-1 justify-center">
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotCls}`} />
              <span className={`text-[0.65rem] font-black uppercase tracking-[0.14em] ${theme.mutedText}`}>
                {item.label}
              </span>
            </div>
            <span className={`text-[2rem] font-black tabular-nums leading-none ${theme[item.toneKey]}`}>
              {Number(broadcastStats?.[item.key] || 0)}
            </span>
          </div>
        );
      })}
    </div>
  ) : null;

  /* ── Portrait layout ───────────────────────────────────────────────────── */
  if (isPortrait) {
    return (
      <div className="w-full flex flex-col gap-3 shrink-0">
        <div className="w-full flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">{identityCard}</div>
          {showSponsors ? (
            <BroadcastSponsorPill
              sponsors={sponsors}
              rotationSec={broadcastConfig?.sponsorRotationSec}
              theme={theme}
              compact
            />
          ) : null}
        </div>
        {statsBar}
      </div>
    );
  }

  /* ── Landscape layout ──────────────────────────────────────────────────── */
  return (
    <div className="w-full flex items-start justify-between gap-5 shrink-0">
      <div className="flex items-center gap-4 min-w-0">
        {identityCard}
        {showSponsors ? (
          <BroadcastSponsorPill
            sponsors={sponsors}
            rotationSec={broadcastConfig?.sponsorRotationSec}
            theme={theme}
          />
        ) : null}
      </div>
      {statsBar}
    </div>
  );
}
