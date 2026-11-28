import { useEffect, useState } from 'react';
import { CurrencyValue, TeamCrestBadge } from '../../live-screen/BroadcastPrimitives';
import BroadcastSponsorPill from '../BroadcastSponsorPill';

export default function TeamBudgetOverlay({
  orientation     = 'landscape',
  tournament,
  sponsors        = [],
  broadcastConfig = {},
  broadcastTeams  = [],
  theme,
}) {
  const rows      = Array.isArray(broadcastTeams) ? broadcastTeams : [];
  const isPortrait = orientation === 'portrait';
  const perPage   = isPortrait ? 6 : 7;
  const totalPages = rows.length > perPage ? Math.ceil(rows.length / perPage) : 1;
  const [pageIdx, setPageIdx] = useState(0);

  useEffect(() => {
    if (totalPages <= 1) return undefined;
    const timer = setInterval(() => {
      setPageIdx((prev) => (prev + 1) % totalPages);
    }, 8000);
    return () => clearInterval(timer);
  }, [totalPages]);

  const safePage    = totalPages > 1 ? pageIdx % totalPages : 0;
  const start       = safePage * perPage;
  const visibleRows = rows.slice(start, start + perPage);
  const showSponsors = broadcastConfig?.showSponsors !== false;

  return (
    <div className="w-full h-full flex flex-col justify-between gap-5">

      {/* ── Header strip ─────────────────────────────────────────────────── */}
      <div
        className={`
          rounded-2xl border shadow-2xl overflow-hidden
          flex flex-wrap items-center justify-between gap-4
          ${theme.surfacePanel}
        `}
      >
        {/* Gold top stripe */}
        <div className="absolute inset-x-0 top-0 h-1 bg-[#EAB308] rounded-t-2xl hidden" />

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
              <div className="flex items-center gap-3">
                <span className={`text-xs font-black uppercase tracking-[0.20em] ${theme.goldAccent}`}>
                  Team Budget &amp; Squad Dashboard
                </span>
                {totalPages > 1 ? (
                  <span className={`px-2.5 py-0.5 rounded-md border text-xs font-black tabular-nums ${theme.goldPill}`}>
                    PAGE {safePage + 1} / {totalPages}
                  </span>
                ) : null}
              </div>
              <h1 className={`text-3xl font-black uppercase tracking-tight truncate max-w-[640px] mt-0.5 ${theme.headingText}`}>
                {tournament?.name || 'Cricket Auction'}
              </h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 pr-5">
          {showSponsors ? (
            <BroadcastSponsorPill
              sponsors={sponsors}
              rotationSec={broadcastConfig?.sponsorRotationSec}
              theme={theme}
              compact={isPortrait}
            />
          ) : null}
          {!isPortrait ? (
            <div className={`rounded-xl border px-4 py-2.5 flex items-center gap-2 ${theme.surfaceChip}`}>
              <img
                src="/branding/clm-app-icon-180.png"
                alt="CricLeagueManager"
                className="w-5 h-5 rounded object-contain"
              />
              <span className="text-xs font-black uppercase tracking-wider">CricLeagueManager</span>
            </div>
          ) : null}
        </div>
      </div>

      {/* ── Budget table ──────────────────────────────────────────────────── */}
      <div
        className={`
          flex-1 min-h-0 rounded-2xl border-2 overflow-hidden flex flex-col shadow-2xl
          ${theme.surfacePanel} ${theme.goldBorder}
        `}
      >
        {rows.length === 0 ? (
          <div className={`flex-1 flex items-center justify-center text-2xl font-bold ${theme.mutedText}`}>
            No teams registered yet.
          </div>
        ) : isPortrait ? (
          /* ── Portrait card-style rows ───────────────────────────────────── */
          <div className={`flex-1 min-h-0 flex flex-col divide-y overflow-hidden ${theme.dividerLine}`}>
            {visibleRows.map((row, idx) => (
              <div
                key={row._id || row.teamName || idx}
                className={`flex-1 min-h-0 px-6 py-4 flex flex-col justify-center gap-3 ${idx % 2 === 1 ? theme.rowAlt : theme.rowBase}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className={`w-7 text-center font-black tabular-nums text-lg shrink-0 ${theme.goldAccent}`}>
                      #{start + idx + 1}
                    </span>
                    <TeamCrestBadge
                      logoUrl={row.logoUrl}
                      teamName={row.teamName}
                      shortName={row.shortName}
                      theme={{
                        crestBacking:    theme.crestBacking,
                        surfaceRecessed: theme.surfaceElevated,
                        border:          theme.dividerLine,
                        accentGoldText:  theme.goldAccent,
                      }}
                      sizeClass="w-12 h-12"
                      roundedClass="rounded-xl"
                    />
                    <span className={`truncate text-2xl font-black ${theme.headingText}`}>
                      {row.teamName}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`block text-[11px] font-black uppercase tracking-wider ${theme.mutedText}`}>
                      REMAINING BALANCE
                    </span>
                    <CurrencyValue
                      value={row.remainingBalance}
                      className={`text-2xl font-black tabular-nums ${theme.emeraldText}`}
                    />
                  </div>
                </div>

                <div className={`grid grid-cols-5 gap-2 rounded-xl border px-3 py-2.5 text-center ${theme.surfaceElevated}`}>
                  <div>
                    <span className={`block text-[10px] font-black uppercase ${theme.mutedText}`}>
                      ICON / RETAINED
                    </span>
                    <span className={`text-xl font-black tabular-nums ${theme.goldAccent}`}>
                      {row.iconRetained}
                    </span>
                  </div>
                  <div>
                    <span className={`block text-[10px] font-black uppercase ${theme.mutedText}`}>
                      PURCHASED
                    </span>
                    <span className={`text-xl font-black tabular-nums ${theme.headingText}`}>
                      {row.purchased}
                    </span>
                  </div>
                  <div>
                    <span className={`block text-[10px] font-black uppercase ${theme.mutedText}`}>
                      AVAILABLE
                    </span>
                    <span className={`text-xl font-black tabular-nums ${theme.bodyText}`}>
                      {row.available}
                    </span>
                  </div>
                  <div>
                    <span className={`block text-[10px] font-black uppercase ${theme.mutedText}`}>
                      SPENT
                    </span>
                    <CurrencyValue
                      value={row.spentAmount}
                      compact
                      className={`text-xl font-black tabular-nums ${theme.bodyText}`}
                    />
                  </div>
                  <div>
                    <span className={`block text-[10px] font-black uppercase ${theme.mutedText}`}>
                      MAX BID
                    </span>
                    <CurrencyValue
                      value={row.maxBidLimit}
                      compact
                      className={`text-xl font-black tabular-nums ${theme.goldAccent}`}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* ── Landscape table ───────────────────────────────────────────── */
          <>
            {/* Column headers */}
            <div
              className={`
                grid gap-3 px-6 py-3.5 border-b text-xs font-black uppercase
                tracking-[0.13em] shrink-0 items-center
                ${theme.surfaceElevated} ${theme.dividerLine} ${theme.mutedText}
              `}
              style={{ gridTemplateColumns: '3.1fr 1.25fr 1fr 1fr 1.55fr 1.65fr 1.5fr' }}
            >
              <div className="flex items-center gap-4">
                <span className="w-8 text-center">#</span>
                <span>TEAM</span>
              </div>
              {/* Exact required header label: ICON / RETAINED */}
              <div className="text-center text-[#F59E0B]">ICON / RETAINED</div>
              <div className="text-center">PURCHASED</div>
              <div className="text-center">AVAILABLE</div>
              <div className="text-right">SPENT AMOUNT</div>
              <div className={`text-right ${theme.emeraldText}`}>REMAINING BALANCE</div>
              <div className={`text-right ${theme.goldAccent}`}>MAX BID LIMIT</div>
            </div>

            {/* Data rows */}
            <div className={`flex-1 min-h-0 flex flex-col divide-y overflow-hidden ${theme.dividerLine}`}>
              {visibleRows.map((row, idx) => (
                <div
                  key={row._id || row.teamName || idx}
                  className={`
                    flex-1 min-h-0 grid gap-3 items-center px-6 py-3
                    ${idx % 2 === 1 ? theme.rowAlt : theme.rowBase}
                  `}
                  style={{ gridTemplateColumns: '3.1fr 1.25fr 1fr 1fr 1.55fr 1.65fr 1.5fr' }}
                >
                  {/* Team identity */}
                  <div className="flex items-center gap-4 min-w-0">
                    <span
                      className={`
                        w-8 text-center font-black tabular-nums text-xl shrink-0
                        ${theme.goldAccent}
                      `}
                    >
                      {start + idx + 1}
                    </span>
                    <TeamCrestBadge
                      logoUrl={row.logoUrl}
                      teamName={row.teamName}
                      shortName={row.shortName}
                      theme={{
                        crestBacking:    theme.crestBacking,
                        surfaceRecessed: theme.surfaceElevated,
                        border:          theme.dividerLine,
                        accentGoldText:  theme.goldAccent,
                      }}
                      sizeClass="w-12 h-12"
                      roundedClass="rounded-xl"
                    />
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span className={`truncate text-2xl font-black ${theme.headingText}`}>
                        {row.teamName}
                      </span>
                      {row.shortName ? (
                        <span className={`px-2.5 py-0.5 rounded-md border text-xs font-black uppercase shrink-0 ${theme.surfaceChip}`}>
                          {row.shortName}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {/* Stats */}
                  <div className={`text-center text-[1.7rem] font-black tabular-nums ${theme.goldAccent}`}>
                    {row.iconRetained}
                  </div>
                  <div className={`text-center text-[1.7rem] font-black tabular-nums ${theme.headingText}`}>
                    {row.purchased}
                  </div>
                  <div className={`text-center text-[1.7rem] font-black tabular-nums ${theme.bodyText}`}>
                    {row.available}
                  </div>
                  <div className={`text-right text-2xl font-black tabular-nums ${theme.bodyText}`}>
                    <CurrencyValue value={row.spentAmount} />
                  </div>
                  <div className={`text-right text-2xl font-black tabular-nums ${theme.emeraldText}`}>
                    <CurrencyValue value={row.remainingBalance} />
                  </div>
                  <div className={`text-right text-2xl font-black tabular-nums ${theme.goldAccent}`}>
                    <CurrencyValue value={row.maxBidLimit} />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
