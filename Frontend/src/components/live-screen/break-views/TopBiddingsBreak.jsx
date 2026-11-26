import { Award, Medal, Trophy } from 'lucide-react';
import {
  BroadcastCanvasBackdrop,
  BroadcastPlayerPhoto,
  CurrencyValue,
  TeamCrestBadge
} from '../BroadcastPrimitives';
import { getDisplayTheme } from '../liveScreenConstants';
import {
  getAccurateAuctionedSoldCount,
  getAccurateSoldCount,
  getPlayerDisplayMeta,
  getTopAuctionBiddings
} from '../liveStageState';

/**
 * Break View 4: Top Biddings Leaderboard (`top-biddings`).
 * Strictly excludes pre-assigned Icon players, displays accurate total sold count via
 * `getAccurateSoldCount` (never capped at 10), removes redundant `Status: SOLD`, and gives
 * `Final Bid` generous right-aligned width across night/day/projector modes.
 */
export default function TopBiddingsBreak({
  displayMode = 'night',
  modeTheme,
  players = [],
  soldPlayers = [],
  summary = {},
  topBiddings = [],
  getTeamLogo,
  getTeamFullName,
  getTeamShortName
}) {
  const theme = modeTheme || getDisplayTheme(displayMode);
  const auctionSource = Array.isArray(soldPlayers) && soldPlayers.length > 0
    ? soldPlayers
    : (Array.isArray(topBiddings) ? topBiddings : []);
  const topList = getTopAuctionBiddings(auctionSource, 10);
  const rows = Array.from({ length: 10 }, (_, idx) => topList[idx] || null);

  const accurateTotalSold = getAccurateSoldCount({ summary, soldPlayers, players });
  const accurateAuctionedCount = getAccurateAuctionedSoldCount({ soldPlayers: auctionSource, players });

  return (
    <div className="relative h-full w-full flex flex-col gap-3 min-h-0 overflow-hidden">
      <BroadcastCanvasBackdrop variant="dots" theme={theme} />

      {/* Header with Accurate Total Sold Counter */}
      <div
        className={`relative z-10 border-b pb-3 flex flex-wrap items-center justify-between gap-4 shrink-0 ${theme.dividerLine || theme.border}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-1.5 h-8 rounded-full bg-[#D99B26] shrink-0" />
          <div className="min-w-0">
            <span className={`block text-[10px] lg:text-[11px] font-extrabold uppercase tracking-[0.22em] ${theme.accentGoldText}`}>
              Top Biddings Leaderboard
            </span>
            <h1 className={`text-xl sm:text-2xl lg:text-3xl font-black uppercase tracking-tight leading-none ${theme.headingText}`}>
              Highest Auction Acquisitions
            </h1>
          </div>
        </div>

        <div className={`flex items-center gap-5 divide-x shrink-0 ${theme.divider}`}>
          <div>
            <span className={`block text-[10px] font-bold uppercase tracking-wider ${theme.mutedText}`}>
              Total Sold
            </span>
            <span className={`text-xl lg:text-2xl font-black tabular-nums ${theme.bidderText}`}>
              {accurateTotalSold}
            </span>
          </div>
          {accurateAuctionedCount > 0 && accurateTotalSold !== accurateAuctionedCount ? (
            <div className="pl-5">
              <span className={`block text-[10px] font-bold uppercase tracking-wider ${theme.mutedText}`}>
                Auctioned
              </span>
              <span className={`text-xl lg:text-2xl font-black tabular-nums ${theme.bidText}`}>
                {accurateAuctionedCount}
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {/* Single-Section Top 10 Leaderboard */}
      <div
        className={`relative z-10 flex-1 min-h-0 rounded-2xl border overflow-hidden flex flex-col ${theme.surface} ${theme.borderStrong || theme.border}`}
      >
        {/* Table Header (Final Bid gets col-span-2 without Status column bloat) */}
        <div
          className={`grid grid-cols-12 gap-3 px-4 py-2 border-b text-[11px] font-black uppercase tracking-wider shrink-0 ${theme.surfaceElevated} ${theme.border} ${theme.mutedText}`}
        >
          <div className="col-span-1 text-center">Rank</div>
          <div className="col-span-5">Player</div>
          <div className="col-span-4">Winning Franchise</div>
          <div className="col-span-2 text-right">Final Bid</div>
        </div>

        <div className={`flex-1 min-h-0 flex flex-col justify-between divide-y overflow-hidden ${theme.divider}`}>
          {rows.map((player, idx) => {
            const rankNum = idx + 1;
            const isTopThree = idx < 3;

            if (!player) {
              return (
                <div
                  key={`empty-rank-${rankNum}`}
                  className="grid grid-cols-12 gap-3 items-center px-4 py-1 flex-1 min-h-0 opacity-45"
                >
                  <div className={`col-span-1 text-center font-bold text-xs tabular-nums ${theme.subtleText || theme.mutedText}`}>
                    #{rankNum}
                  </div>
                  <div className={`col-span-5 text-xs font-semibold ${theme.subtleText || theme.mutedText}`}>—</div>
                  <div className={`col-span-4 text-xs font-semibold ${theme.subtleText || theme.mutedText}`}>—</div>
                  <div className={`col-span-2 text-right text-xs font-semibold ${theme.subtleText || theme.mutedText}`}>—</div>
                </div>
              );
            }

            const meta = getPlayerDisplayMeta(player);
            const teamName = typeof getTeamFullName === 'function'
              ? getTeamFullName(player.soldTo)
              : (player?.soldTo?.teamName || '');
            const teamShort = typeof getTeamShortName === 'function'
              ? getTeamShortName(player.soldTo)
              : (player?.soldTo?.shortName || '');
            const teamLogo = typeof getTeamLogo === 'function'
              ? getTeamLogo(player.soldTo)
              : (player?.soldTo?.logoUrl || '');

            return (
              <div
                key={player._id || `${meta.name}-${rankNum}`}
                className={`grid grid-cols-12 gap-3 items-center px-4 py-1 flex-1 min-h-0 ${
                  idx === 0
                    ? theme.leaderSurface
                    : isTopThree
                      ? theme.surfaceElevated
                      : theme.tableRowHover
                }`}
              >
                <div className="col-span-1 flex items-center justify-center gap-1 tabular-nums">
                  {idx === 0 ? (
                    <Trophy className={`w-4 h-4 shrink-0 ${theme.accentGoldText}`} />
                  ) : idx === 1 ? (
                    <Medal className={`w-4 h-4 shrink-0 ${theme.accentGoldText}`} />
                  ) : idx === 2 ? (
                    <Award className={`w-4 h-4 shrink-0 ${theme.accentGoldText}`} />
                  ) : null}
                  <span
                    className={`font-black text-xs lg:text-sm ${
                      isTopThree ? theme.bidderText : theme.mutedText
                    }`}
                  >
                    #{rankNum}
                  </span>
                </div>

                <div className="col-span-5 flex items-center gap-3 min-w-0">
                  <BroadcastPlayerPhoto
                    src={meta.photoUrl}
                    name={meta.name}
                    alt={meta.name}
                    theme={theme}
                    compact
                    fitMode="auto"
                    objectPosition="50% 20%"
                    roundedClass="rounded-lg"
                    fallbackTextClass="text-[10px]"
                    className="w-8 h-8 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className={`text-xs lg:text-sm font-black truncate ${theme.headingText}`} title={meta.name}>
                      {meta.name}
                    </p>
                    <span className={`block text-[10px] lg:text-[11px] font-medium truncate ${theme.mutedText}`}>
                      {[meta.role, meta.city].filter(Boolean).join(' • ')}
                    </span>
                  </div>
                </div>

                <div className="col-span-4 flex items-center gap-2 min-w-0">
                  <TeamCrestBadge
                    logoUrl={teamLogo}
                    teamName={teamName}
                    shortName={teamShort}
                    theme={theme}
                    fallbackMode="crest"
                    sizeClass="w-6 h-6"
                    roundedClass="rounded-md"
                    iconClass="w-3.5 h-3.5"
                  />
                  <span className={`text-xs lg:text-sm font-bold truncate ${theme.headingText}`} title={teamName}>
                    {teamName || teamShort || '—'}
                  </span>
                  {teamShort && teamName && teamShort !== teamName ? (
                    <span className={`hidden xl:inline-block px-1.5 py-0.5 rounded border text-[10px] font-black uppercase shrink-0 ${theme.accentNeutralBadge}`}>
                      {teamShort}
                    </span>
                  ) : null}
                </div>

                <div className="col-span-2 text-right">
                  <CurrencyValue
                    value={player.soldPrice || 0}
                    className={`text-sm lg:text-base font-black ${idx === 0 ? theme.bidderText : theme.bidText}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
