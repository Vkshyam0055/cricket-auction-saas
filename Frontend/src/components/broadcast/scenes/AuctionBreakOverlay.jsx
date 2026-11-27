import { TeamCrestBadge } from '../../live-screen/BroadcastPrimitives';

export default function AuctionBreakOverlay({
  tournament,
  sponsors = [],
  broadcastConfig = {},
  theme
}) {
  const activeSponsors = Array.isArray(sponsors) ? sponsors.filter((s) => s && s.logoUrl) : [];
  const showSponsors = broadcastConfig?.showSponsors !== false && activeSponsors.length > 0;

  return (
    <div className="w-full h-full flex items-center justify-center">
      <div className={`w-full max-w-4xl rounded-3xl border-2 px-12 py-12 text-center shadow-2xl flex flex-col items-center gap-6 ${theme.surfacePanel} ${theme.goldBorder}`}>
        <TeamCrestBadge
          logoUrl={tournament?.logoUrl}
          teamName={tournament?.name || 'Tournament'}
          theme={{
            crestBacking: theme.crestBacking,
            surfaceRecessed: theme.surfaceElevated,
            border: theme.dividerLine,
            accentGoldText: theme.goldAccent
          }}
          sizeClass="w-24 h-24"
          roundedClass="rounded-2xl"
          textClass="text-2xl"
        />

        <div>
          <span className={`inline-block rounded-full border px-4 py-1 text-xs font-black uppercase tracking-[0.24em] ${theme.goldPill}`}>
            AUCTION BREAK
          </span>
          <h1 className={`mt-4 text-5xl font-black uppercase tracking-tight ${theme.headingText}`}>
            {tournament?.name || 'Cricket Auction'}
          </h1>
          <p className={`mt-2 text-2xl font-bold tracking-wide ${theme.bodyText}`}>
            Will Resume Shortly
          </p>
        </div>

        {showSponsors ? (
          <div className={`w-full border-t pt-6 flex flex-col items-center gap-4 ${theme.dividerLine}`}>
            <span className={`text-xs font-black uppercase tracking-[0.24em] ${theme.goldAccent}`}>
              Tournament Partners &amp; Sponsors
            </span>
            <div className="flex flex-wrap items-center justify-center gap-5">
              {activeSponsors.slice(0, 8).map((sponsor) => (
                <div
                  key={sponsor._id || sponsor.name}
                  className={`rounded-xl border px-4 py-2.5 flex items-center gap-3 ${theme.surfaceChip}`}
                >
                  <div className="h-11 max-w-[130px] rounded-lg bg-white/95 px-2.5 py-1 flex items-center justify-center">
                    <img
                      src={sponsor.logoUrl}
                      alt={sponsor.name}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <span className={`text-sm font-black uppercase tracking-wide ${theme.headingText}`}>
                    {sponsor.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
