import { TeamCrestBadge } from '../../live-screen/BroadcastPrimitives';

export default function AuctionBreakOverlay({
  orientation = 'landscape',
  tournament,
  sponsors = [],
  broadcastConfig = {},
  theme
}) {
  const isPortrait = orientation === 'portrait';
  const activeSponsors = Array.isArray(sponsors) ? sponsors.filter((s) => s && s.logoUrl) : [];
  const showSponsors = broadcastConfig?.showSponsors !== false && activeSponsors.length > 0;

  return (
    <div className="w-full h-full flex items-center justify-center">
      <div
        className={`w-full ${isPortrait ? 'max-w-[960px] px-8 py-12' : 'max-w-5xl px-14 py-14'} rounded-3xl border-2 text-center shadow-2xl flex flex-col items-center gap-7 ${theme.surfacePanel} ${theme.goldBorder}`}
      >
        <TeamCrestBadge
          logoUrl={tournament?.logoUrl}
          teamName={tournament?.name || 'Tournament'}
          theme={{
            crestBacking: theme.crestBacking,
            surfaceRecessed: theme.surfaceElevated,
            border: theme.dividerLine,
            accentGoldText: theme.goldAccent
          }}
          sizeClass={isPortrait ? 'w-28 h-28' : 'w-32 h-32'}
          roundedClass="rounded-3xl"
          textClass="text-3xl"
        />

        <div className="space-y-3">
          <span className={`inline-block rounded-full border-2 px-6 py-1.5 text-sm font-black uppercase tracking-[0.26em] ${theme.goldPill}`}>
            AUCTION BREAK
          </span>
          <h1 className={`${isPortrait ? 'text-5xl' : 'text-6xl'} font-black uppercase tracking-tight leading-tight ${theme.headingText}`}>
            {tournament?.name || 'Cricket Auction'}
          </h1>
          <p className={`${isPortrait ? 'text-2xl' : 'text-3xl'} font-bold tracking-wide ${theme.emeraldText}`}>
            Will Resume Shortly
          </p>
        </div>

        {showSponsors ? (
          <div className={`w-full border-t pt-7 flex flex-col items-center gap-5 ${theme.dividerLine}`}>
            <span className={`text-sm font-black uppercase tracking-[0.22em] ${theme.goldAccent}`}>
              Tournament Partners &amp; Sponsors
            </span>
            <div className="flex flex-wrap items-center justify-center gap-4">
              {activeSponsors.slice(0, 8).map((sponsor) => (
                <div
                  key={sponsor._id || sponsor.name}
                  className={`rounded-2xl border px-5 py-3 flex items-center gap-3.5 shadow-lg ${theme.surfaceElevated}`}
                >
                  <div className="h-14 max-w-[150px] rounded-xl bg-white px-3 py-1.5 flex items-center justify-center">
                    <img
                      src={sponsor.logoUrl}
                      alt={sponsor.name}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="text-left">
                    {sponsor.label ? (
                      <span className={`block text-[11px] font-black uppercase tracking-wider ${theme.goldAccent}`}>
                        {sponsor.label}
                      </span>
                    ) : null}
                    <span className={`text-base font-black uppercase tracking-wide ${theme.headingText}`}>
                      {sponsor.name}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
