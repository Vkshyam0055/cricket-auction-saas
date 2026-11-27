import { CurrencyValue, TeamCrestBadge } from '../../live-screen/BroadcastPrimitives';
import BroadcastSponsorPill from '../BroadcastSponsorPill';

export default function TeamBudgetOverlay({
  tournament,
  sponsors = [],
  broadcastConfig = {},
  broadcastTeams = [],
  theme
}) {
  const rows = Array.isArray(broadcastTeams) ? broadcastTeams : [];
  const isDense = rows.length > 10;
  const rowPadClass = isDense ? 'px-5 py-2.5' : 'px-6 py-3.5';
  const showSponsors = broadcastConfig?.showSponsors !== false;

  return (
    <div className="w-full h-full flex flex-col justify-between gap-5">
      {/* Header Strip */}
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
              Team Budget &amp; Squad Dashboard
            </span>
            <h1 className={`text-3xl font-black uppercase tracking-tight truncate ${theme.headingText}`}>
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
            />
          ) : null}
          <div className={`rounded-xl border px-4 py-2 flex items-center gap-2 ${theme.surfaceChip}`}>
            <img
              src="/branding/clm-app-icon-180.png"
              alt="CricLeagueManager"
              className="w-5 h-5 rounded object-contain"
            />
            <span className="text-xs font-black uppercase tracking-wider">CricLeagueManager</span>
          </div>
        </div>
      </div>

      {/* Budget Table */}
      <div className={`flex-1 min-h-0 rounded-2xl border-2 overflow-hidden flex flex-col shadow-2xl ${theme.surfacePanel} ${theme.goldBorder}`}>
        <div
          className={`grid gap-3 px-6 py-3.5 border-b text-xs font-black uppercase tracking-[0.14em] shrink-0 items-center ${theme.surfaceElevated} ${theme.dividerLine} ${theme.mutedText}`}
          style={{ gridTemplateColumns: '3.2fr 1.15fr 0.95fr 0.95fr 1.55fr 1.65fr 1.5fr' }}
        >
          <div className="flex items-center gap-4">
            <span className="w-7 text-center">#</span>
            <span>TEAM</span>
          </div>
          <div className="text-center">ICON / RETAINED</div>
          <div className="text-center">PURCHASED</div>
          <div className="text-center">AVAILABLE</div>
          <div className="text-right">SPENT AMOUNT</div>
          <div className="text-right">REMAINING BALANCE</div>
          <div className="text-right">MAX BID LIMIT</div>
        </div>

        <div className={`flex-1 min-h-0 flex flex-col divide-y overflow-hidden ${theme.dividerLine}`}>
          {rows.length === 0 ? (
            <div className={`flex-1 flex items-center justify-center text-lg font-bold ${theme.mutedText}`}>
              No teams registered yet.
            </div>
          ) : (
            rows.map((row, idx) => (
              <div
                key={row._id || row.teamName || idx}
                className={`flex-1 min-h-0 grid gap-3 items-center ${rowPadClass}`}
                style={{ gridTemplateColumns: '3.2fr 1.15fr 0.95fr 0.95fr 1.55fr 1.65fr 1.5fr' }}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className={`w-7 text-center font-black tabular-nums text-base shrink-0 ${theme.mutedText}`}>
                    {idx + 1}
                  </span>
                  <TeamCrestBadge
                    logoUrl={row.logoUrl}
                    teamName={row.teamName}
                    shortName={row.shortName}
                    theme={{
                      crestBacking: theme.crestBacking,
                      surfaceRecessed: theme.surfaceElevated,
                      border: theme.dividerLine,
                      accentGoldText: theme.goldAccent
                    }}
                    sizeClass={isDense ? 'w-9 h-9' : 'w-11 h-11'}
                    roundedClass="rounded-xl"
                  />
                  <div className="min-w-0 flex items-center gap-2">
                    <span className={`truncate font-black ${isDense ? 'text-lg' : 'text-xl'} ${theme.headingText}`}>
                      {row.teamName}
                    </span>
                    {row.shortName ? (
                      <span className={`px-2 py-0.5 rounded border text-xs font-black uppercase shrink-0 ${theme.surfaceChip}`}>
                        {row.shortName}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className={`text-center font-black tabular-nums ${isDense ? 'text-lg' : 'text-xl'} ${theme.goldAccent}`}>
                  {row.iconRetained}
                </div>
                <div className={`text-center font-black tabular-nums ${isDense ? 'text-lg' : 'text-xl'} ${theme.headingText}`}>
                  {row.purchased}
                </div>
                <div className={`text-center font-black tabular-nums ${isDense ? 'text-lg' : 'text-xl'} ${theme.bodyText}`}>
                  {row.available}
                </div>
                <div className={`text-right font-black ${isDense ? 'text-lg' : 'text-xl'} ${theme.bodyText}`}>
                  <CurrencyValue value={row.spentAmount} />
                </div>
                <div className={`text-right font-black ${isDense ? 'text-lg' : 'text-xl'} ${theme.emeraldText}`}>
                  <CurrencyValue value={row.remainingBalance} />
                </div>
                <div className={`text-right font-black ${isDense ? 'text-lg' : 'text-xl'} ${theme.goldAccent}`}>
                  <CurrencyValue value={row.maxBidLimit} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
