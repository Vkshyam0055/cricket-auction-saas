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
  orientation = 'landscape',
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
  const isPortrait = orientation === 'portrait';

  const identityCard = (
    <div className={`flex items-center gap-4 rounded-2xl border px-4 py-3 shadow-2xl min-w-0 ${theme.surfaceBar}`}>
      <TeamCrestBadge
        logoUrl={tournament?.logoUrl}
        teamName={tournamentName}
        theme={{
          crestBacking: theme.crestBacking,
          surfaceRecessed: theme.surfaceElevated,
          border: theme.dividerLine,
          accentGoldText: theme.goldAccent
        }}
        sizeClass="w-14 h-14"
        roundedClass="rounded-xl"
        textClass="text-lg"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#230B0F] border border-[#EF4444]/80 px-2.5 py-0.5 text-xs font-black uppercase tracking-[0.16em] text-[#FCA5A5] shrink-0">
            <span className={`w-2 h-2 rounded-full animate-pulse ${theme.liveDot}`} />
            LIVE
          </span>
          {venue ? (
            <span className={`text-xs font-bold uppercase tracking-wider truncate ${theme.mutedText}`}>
              {venue}
            </span>
          ) : null}
        </div>
        <h1 className={`text-2xl font-black uppercase tracking-wide truncate mt-0.5 ${isPortrait ? 'max-w-[460px]' : 'max-w-[560px]'} ${theme.headingText}`}>
          {tournamentName}
        </h1>
      </div>
    </div>
  );

  const statsBar = showPoolStats ? (
    <div
      className={`${
        isPortrait ? 'w-full grid grid-cols-6' : 'flex items-center shrink-0'
      } divide-x rounded-2xl border py-2.5 shadow-2xl ${theme.surfaceBar} ${theme.dividerLine}`}
    >
      {POOL_STAT_ITEMS.map((item) => (
        <div key={item.key} className={isPortrait ? 'px-2 text-center' : 'px-4 text-center'}>
          <span className={`block text-xs font-black uppercase tracking-[0.12em] truncate ${theme.mutedText}`}>
            {item.label}
          </span>
          <span className={`block text-3xl font-black tabular-nums leading-tight mt-0.5 ${theme[item.toneKey]}`}>
            {Number(broadcastStats?.[item.key] || 0)}
          </span>
        </div>
      ))}
    </div>
  ) : null;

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
