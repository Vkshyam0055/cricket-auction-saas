import { TeamCrestBadge } from '../live-screen/BroadcastPrimitives';
import BroadcastSponsorPill from './BroadcastSponsorPill';

const POOL_STAT_ITEMS = [
  { key: 'total', label: 'TOTAL', toneKey: 'headingText' },
  { key: 'iconRetained', label: 'ICON', toneKey: 'goldAccent' },
  { key: 'sold', label: 'SOLD', toneKey: 'emeraldText' },
  { key: 'unsold', label: 'UNSOLD', toneKey: 'crimsonText' },
  { key: 'available', label: 'AVAILABLE', toneKey: 'bodyText' },
  { key: 'toPurchase', label: 'TO PURCHASE', toneKey: 'goldAccent' }
];

export default function BroadcastTopBar({
  tournament,
  sponsors = [],
  broadcastConfig = {},
  broadcastStats = {},
  theme
}) {
  const tournamentName = tournament?.name || 'Cricket Auction';
  const venue = String(tournament?.venue || '').trim();
  const showSponsors = broadcastConfig?.showSponsors !== false;
  const showPoolStats = broadcastConfig?.showPoolStats !== false;

  return (
    <div className="w-full flex items-start justify-between gap-6 shrink-0">
      {/* Top-Left: Tournament Crest, Title & Rotating Sponsor */}
      <div className="flex items-center gap-4 min-w-0">
        <div className={`flex items-center gap-3.5 rounded-2xl border px-4 py-2.5 shadow-xl ${theme.surfaceBar}`}>
          <TeamCrestBadge
            logoUrl={tournament?.logoUrl}
            teamName={tournamentName}
            theme={{
              crestBacking: theme.crestBacking,
              surfaceRecessed: theme.surfaceElevated,
              border: theme.dividerLine,
              accentGoldText: theme.goldAccent
            }}
            sizeClass="w-12 h-12"
            roundedClass="rounded-xl"
            textClass="text-base"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#280D12] border border-[#EF4444]/60 px-2 py-0.5 text-[11px] font-black uppercase tracking-[0.16em] text-[#FCA5A5]">
                <span className={`w-2 h-2 rounded-full animate-pulse ${theme.liveDot}`} />
                LIVE
              </span>
              {venue ? (
                <span className={`text-xs font-bold uppercase tracking-wider truncate max-w-[260px] ${theme.mutedText}`}>
                  {venue}
                </span>
              ) : null}
            </div>
            <h1 className={`text-xl font-black uppercase tracking-wide truncate max-w-[540px] mt-0.5 ${theme.headingText}`}>
              {tournamentName}
            </h1>
          </div>
        </div>

        {showSponsors ? (
          <BroadcastSponsorPill
            sponsors={sponsors}
            rotationSec={broadcastConfig?.sponsorRotationSec}
            theme={theme}
          />
        ) : null}
      </div>

      {/* Top-Right: Compact Pool Progress Stats */}
      {showPoolStats ? (
        <div className={`flex items-center divide-x rounded-2xl border px-2 py-2 shadow-xl shrink-0 ${theme.surfaceBar} ${theme.dividerLine}`}>
          {POOL_STAT_ITEMS.map((item) => (
            <div key={item.key} className="px-4 text-center">
              <span className={`block text-[11px] font-black uppercase tracking-[0.14em] ${theme.mutedText}`}>
                {item.label}
              </span>
              <span className={`block text-2xl font-black tabular-nums leading-tight mt-0.5 ${theme[item.toneKey]}`}>
                {Number(broadcastStats?.[item.key] || 0)}
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
