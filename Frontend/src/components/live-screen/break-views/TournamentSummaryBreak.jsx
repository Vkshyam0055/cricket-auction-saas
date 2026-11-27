import {
  Award,
  CheckCircle2,
  Clock,
  TrendingUp,
  Trophy,
  Users,
  XCircle
} from 'lucide-react';
import {
  BroadcastCanvasBackdrop,
  BroadcastPlayerPhoto,
  CurrencyValue,
  TeamCrestBadge
} from '../BroadcastPrimitives';
import { getDisplayTheme } from '../liveScreenConstants';
import {
  getAccurateSoldCount,
  getAuctionedAveragePrice,
  getAuctionedSoldPlayers,
  getHighestAuctionBid,
  getPlayerDisplayMeta,
  sortSoldChronological
} from '../liveStageState';

/**
 * Break View 3: Tournament Summary (`tournament-summary`).
 * Strictly excludes pre-assigned Icon players from Highest Auction Bid and Recently Sold,
 * sorts Recently Sold newest-first by `soldAt`, surfaces accurate pool totals and
 * leagueSpentPercent progress across all 3 matte broadcast modes.
 */
export default function TournamentSummaryBreak({
  displayMode = 'night',
  modeTheme,
  teams = [],
  players = [],
  soldPlayers = [],
  squadsByTeam = {},
  summary = {},
  topBiddings = [],
  getTeamLogo,
  getTeamFullName,
  getTeamShortName
}) {
  const theme = modeTheme || getDisplayTheme(displayMode);
  const teamList = Array.isArray(teams) ? teams : [];

  const accurateSold = getAccurateSoldCount({ summary, soldPlayers, players });
  const unsoldCount = Number(summary?.unsoldPlayers || 0);
  const remainingPool = Number(summary?.readyForAuction || 0);
  const totalPool = Math.max(
    accurateSold + unsoldCount + remainingPool,
    Array.isArray(players) ? players.length : 0
  );

  const rawSoldSource = Array.isArray(soldPlayers) && soldPlayers.length > 0
    ? soldPlayers
    : (Array.isArray(players) ? players : []);
  const auctionedPlayers = getAuctionedSoldPlayers(rawSoldSource);
  const highestAuctionPlayer =
    getHighestAuctionBid(auctionedPlayers) ||
    getHighestAuctionBid(Array.isArray(topBiddings) ? topBiddings : []);
  const recentSold = sortSoldChronological(auctionedPlayers).slice(0, 4);

  const totalLeaguePurse = Number(
    summary?.totalLeaguePurse ||
    teamList.reduce((sum, t) => sum + Number(t?.totalPurse || 0), 0)
  );
  const totalRemainingPurse = Number(
    summary?.totalRemainingPurse !== undefined
      ? summary.totalRemainingPurse
      : teamList.reduce((sum, t) => sum + Number(t?.remainingPurse || 0), 0)
  );
  const totalSpent = Number(
    summary?.totalSoldValue || Math.max(0, totalLeaguePurse - totalRemainingPurse)
  );
  const leagueSpentPercent = totalLeaguePurse > 0
    ? Math.min(100, Math.round((totalSpent / totalLeaguePurse) * 100))
    : 0;
  const completedPercent = totalPool > 0
    ? Math.min(100, Math.round(((accurateSold + unsoldCount) / totalPool) * 100))
    : 0;
  const avgPrice = getAuctionedAveragePrice({ soldPlayers, players, summary });

  const teamSpending = teamList.map((team) => {
    const idStr = team?._id ? String(team._id) : '';
    const teamSold = (idStr && squadsByTeam[idStr]) || squadsByTeam[team.teamName] || [];
    const spent = teamSold.length > 0
      ? teamSold.reduce((sum, p) => sum + Number(p?.soldPrice || 0), 0)
      : Math.max(0, Number(team?.totalPurse || 0) - Number(team?.remainingPurse || 0));
    return {
      _id: team._id,
      teamName: team.teamName,
      shortName: team.shortName,
      logoUrl: team.logoUrl || team.logo || '',
      playersCount: Math.max(Number(team.squadCount || 0), teamSold.length),
      spent
    };
  }).sort((a, b) => b.spent - a.spent);

  const topFiveSpending = teamSpending.slice(0, 5);
  const maxTeamSpent = topFiveSpending.length > 0 && topFiveSpending[0].spent > 0 ? topFiveSpending[0].spent : 1;
  const topSpender = summary?.topSpendingTeam || (teamSpending[0]?.spent > 0 ? teamSpending[0] : null);

  const kpis = [
    { label: 'Total Pool', value: totalPool, sub: 'Registered Pool', Icon: Users, tone: theme.headingText, isCurrency: false },
    { label: 'Players Sold', value: accurateSold, sub: `${completedPercent}% Processed`, Icon: CheckCircle2, tone: theme.bidText, isCurrency: false },
    { label: 'Unsold', value: unsoldCount, sub: 'Returned to Pool', Icon: XCircle, tone: theme.mutedText, isCurrency: false },
    { label: 'Remaining', value: remainingPool, sub: 'Ready for Auction', Icon: Clock, tone: theme.bidderText, isCurrency: false },
    { label: 'Average Price', value: avgPrice, sub: 'Auctioned Players', Icon: TrendingUp, tone: theme.bidText, isCurrency: true }
  ];

  const highestMeta = highestAuctionPlayer ? getPlayerDisplayMeta(highestAuctionPlayer) : null;
  const highestTeamFull = highestAuctionPlayer && typeof getTeamFullName === 'function'
    ? getTeamFullName(highestAuctionPlayer.soldTo)
    : (highestAuctionPlayer?.soldTo?.teamName || '');
  const highestTeamShort = highestAuctionPlayer && typeof getTeamShortName === 'function'
    ? getTeamShortName(highestAuctionPlayer.soldTo)
    : (highestAuctionPlayer?.soldTo?.shortName || '');
  const highestTeamLogo = highestAuctionPlayer && typeof getTeamLogo === 'function'
    ? getTeamLogo(highestAuctionPlayer.soldTo)
    : (highestAuctionPlayer?.soldTo?.logoUrl || '');

  const topSpenderName = topSpender && typeof getTeamFullName === 'function'
    ? getTeamFullName(topSpender)
    : (topSpender?.teamName || '');
  const topSpenderShort = topSpender && typeof getTeamShortName === 'function'
    ? getTeamShortName(topSpender)
    : (topSpender?.shortName || '');
  const topSpenderLogo = topSpender && typeof getTeamLogo === 'function'
    ? getTeamLogo(topSpender)
    : (topSpender?.logoUrl || '');

  return (
    <div className="relative h-full w-full flex flex-col gap-2 min-h-0 overflow-hidden">
      <BroadcastCanvasBackdrop variant="dots" theme={theme} />

      {/* Row 1: 5 Crisp Matte KPI Cards */}
      <div className="relative z-10 grid grid-cols-2 sm:grid-cols-5 gap-2 shrink-0">
        {kpis.map((item) => {
          const KpiIcon = item.Icon;
          return (
            <div
              key={item.label}
              className={`rounded-2xl border px-3.5 py-2 flex flex-col justify-between ${theme.surface} ${theme.border}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[11px] 2xl:text-xs font-extrabold uppercase tracking-wider ${theme.mutedText}`}>
                  {item.label}
                </span>
                <KpiIcon className={`w-4 h-4 shrink-0 ${theme.accentGoldText}`} />
              </div>
              <div className={`mt-0.5 text-xl lg:text-2xl 2xl:text-3xl font-black tabular-nums leading-tight ${item.tone}`}>
                {item.isCurrency ? <CurrencyValue value={item.value} /> : <span>{item.value}</span>}
              </div>
              <span className={`text-[11px] 2xl:text-xs font-semibold ${theme.subtleText || theme.mutedText}`}>
                {item.sub}
              </span>
            </div>
          );
        })}
      </div>

      {/* Row 2: Highest Auction Bid + Top Spending Franchise + League Budget & Progress */}
      <div className="relative z-10 flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-2">
        {/* Highest Auction Bid (Strictly Non-Icon) */}
        <div className={`md:col-span-5 rounded-2xl border p-3 lg:p-4 flex flex-col justify-between min-h-0 overflow-hidden ${theme.surface} ${theme.borderStrong || theme.border}`}>
          <div className="flex items-center justify-between gap-2 shrink-0">
            <span className={`text-xs 2xl:text-sm font-black uppercase tracking-[0.18em] ${theme.accentGoldText}`}>
              Highest Auction Bid
            </span>
            <Trophy className={`w-4 h-4 shrink-0 ${theme.accentGoldText}`} />
          </div>

          {highestAuctionPlayer && highestMeta ? (
            <div className="my-auto flex flex-col gap-2.5 min-h-0">
              <div className="flex items-center gap-3 min-w-0">
                <BroadcastPlayerPhoto
                  src={highestMeta.photoUrl}
                  name={highestMeta.name}
                  alt={highestMeta.name}
                  theme={theme}
                  compact
                  fitMode="auto"
                  objectPosition="50% 20%"
                  roundedClass="rounded-xl"
                  fallbackTextClass="text-lg"
                  className="w-12 h-12 lg:w-16 lg:h-16 2xl:w-20 2xl:h-20 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <h2 className={`text-base lg:text-2xl 2xl:text-[1.7rem] font-black uppercase tracking-tight leading-tight line-clamp-2 ${theme.headingText}`}>
                    {highestMeta.name}
                  </h2>
                  <p className={`text-xs lg:text-sm 2xl:text-base font-semibold mt-0.5 truncate ${theme.mutedText}`}>
                    {[highestMeta.role, highestMeta.category, highestMeta.city].filter(Boolean).join(' • ')}
                  </p>
                </div>
              </div>

              <div className={`border-t pt-2.5 flex items-center justify-between gap-3 ${theme.dividerLine || theme.border}`}>
                <CurrencyValue
                  value={highestAuctionPlayer.soldPrice || 0}
                  className={`text-xl lg:text-3xl 2xl:text-4xl font-black leading-none ${theme.bidText}`}
                />
                <div className="flex items-center gap-2 min-w-0">
                  <TeamCrestBadge
                    logoUrl={highestTeamLogo}
                    teamName={highestTeamFull}
                    shortName={highestTeamShort}
                    theme={theme}
                    fallbackMode="crest"
                    sizeClass="w-7 h-7 2xl:w-8 2xl:h-8"
                    roundedClass="rounded-lg"
                    iconClass="w-3.5 h-3.5"
                  />
                  <span className={`text-xs lg:text-sm 2xl:text-base font-black leading-tight line-clamp-2 ${theme.bidderText}`}>
                    {highestTeamFull || highestTeamShort}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className={`flex-1 flex items-center justify-center text-sm font-bold ${theme.mutedText}`}>
              No auctioned players sold yet.
            </div>
          )}
        </div>

        {/* Top Spending Franchise */}
        <div className={`md:col-span-4 rounded-2xl border p-3 lg:p-4 flex flex-col justify-between min-h-0 overflow-hidden ${theme.surface} ${theme.border}`}>
          <div className="flex items-center justify-between gap-2 shrink-0">
            <span className={`text-xs 2xl:text-sm font-black uppercase tracking-[0.18em] ${theme.accentGoldText}`}>
              Top Spending Franchise
            </span>
            <Award className={`w-4 h-4 shrink-0 ${theme.accentGoldText}`} />
          </div>

          {topSpender && topSpenderName ? (
            <div className="flex-1 min-h-0 flex flex-col items-center justify-evenly text-center gap-1 py-0.5">
              <TeamCrestBadge
                logoUrl={topSpenderLogo}
                teamName={topSpenderName}
                shortName={topSpenderShort}
                theme={theme}
                fallbackMode="crest"
                sizeClass="w-10 h-10 lg:w-12 lg:h-12 2xl:w-14 2xl:h-14"
                roundedClass="rounded-xl"
                iconClass="w-5 h-5"
              />
              <div className="min-w-0 max-w-full">
                <h2 className={`text-sm sm:text-base lg:text-xl 2xl:text-2xl font-black uppercase line-clamp-2 leading-tight ${theme.headingText}`}>
                  {topSpenderName}
                </h2>
                <span className={`text-xs lg:text-sm font-bold tabular-nums leading-tight ${theme.mutedText}`}>
                  {topSpender.playersCount || 0} Players Acquired
                </span>
              </div>
              <div className={`border-t pt-2 w-full flex flex-col items-center ${theme.dividerLine || theme.border}`}>
                <CurrencyValue
                  value={topSpender.spent || 0}
                  className={`text-xl lg:text-2xl 2xl:text-3xl font-black leading-none ${theme.bidText}`}
                />
                <span className={`mt-1 text-xs font-bold uppercase tracking-wider leading-none ${theme.mutedText}`}>
                  Total Spent
                </span>
              </div>
            </div>
          ) : (
            <div className={`flex-1 flex items-center justify-center text-sm font-bold ${theme.mutedText}`}>
              No franchise spend recorded yet.
            </div>
          )}
        </div>

        {/* League Budget Utilization & Pool Progress */}
        <div className={`md:col-span-3 rounded-2xl border p-3 lg:p-4 flex flex-col justify-between min-h-0 overflow-hidden ${theme.surface} ${theme.border}`}>
          <span className={`text-xs 2xl:text-sm font-black uppercase tracking-[0.18em] shrink-0 ${theme.accentEmeraldText}`}>
            League Progress
          </span>

          <div className="space-y-3 my-auto">
            {/* League Budget Progress Bar (Surfaces leagueSpentPercent) */}
            <div>
              <div className="flex items-baseline justify-between gap-2 text-xs 2xl:text-sm font-bold mb-1">
                <span className={theme.mutedText}>League Purse Spent</span>
                <span className={`font-black tabular-nums ${theme.bidderText}`}>{leagueSpentPercent}%</span>
              </div>
              <div className={`w-full rounded-full h-2.5 overflow-hidden ${theme.trackBg}`}>
                <div
                  className="h-full rounded-full bg-[#D99B26] transition-all duration-500"
                  style={{ width: `${leagueSpentPercent}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs 2xl:text-sm font-black mt-1">
                <CurrencyValue value={totalSpent} compact className={theme.bidderText} />
                <CurrencyValue value={totalRemainingPurse} compact className={theme.bidText} />
              </div>
            </div>

            {/* Pool Completion Progress Bar */}
            <div className={`border-t pt-2.5 ${theme.dividerLine || theme.border}`}>
              <div className="flex items-baseline justify-between gap-2 text-xs 2xl:text-sm font-bold mb-1">
                <span className={theme.mutedText}>Auction Pool</span>
                <span className={`font-black tabular-nums ${theme.bidText}`}>{completedPercent}%</span>
              </div>
              <div className={`w-full rounded-full h-2.5 overflow-hidden ${theme.trackBg}`}>
                <div
                  className="h-full rounded-full bg-[#10B981] transition-all duration-500"
                  style={{ width: `${completedPercent}%` }}
                />
              </div>
              <span className={`block text-xs font-semibold tabular-nums mt-1 ${theme.mutedText}`}>
                {accurateSold + unsoldCount} of {totalPool} Processed
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Chronological Recently Sold (Non-Icon) + Franchise Spend Bars */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-2 shrink-0">
        {/* Recently Sold (Strictly Sorted Newest-First by soldAt) */}
        <div className={`rounded-2xl border p-2.5 lg:p-3.5 ${theme.surface} ${theme.border}`}>
          <span className={`block text-xs 2xl:text-sm font-black uppercase tracking-[0.18em] mb-1.5 ${theme.mutedText}`}>
            Recently Sold
          </span>
          {recentSold.length > 0 ? (
            <div className="grid grid-cols-4 gap-2">
              {recentSold.map((player, idx) => {
                const pMeta = getPlayerDisplayMeta(player);
                const buyerShort = typeof getTeamShortName === 'function'
                  ? (getTeamShortName(player.soldTo) || getTeamFullName(player.soldTo))
                  : (player?.soldTo?.shortName || player?.soldTo?.teamName || '');

                return (
                  <div
                    key={player._id || idx}
                    className={`rounded-xl border p-2 flex flex-col items-center text-center min-w-0 ${theme.surfaceElevated} ${theme.border}`}
                  >
                    <BroadcastPlayerPhoto
                      src={pMeta.photoUrl}
                      name={pMeta.name}
                      alt={pMeta.name}
                      theme={theme}
                      compact
                      fitMode="auto"
                      objectPosition="50% 20%"
                      roundedClass="rounded-lg"
                      fallbackTextClass="text-xs"
                      className="w-7 h-7 lg:w-8 lg:h-8 2xl:w-10 2xl:h-10 mb-0.5 shrink-0"
                    />
                    <h3 className={`text-[11px] xl:text-xs 2xl:text-sm font-black line-clamp-3 break-words leading-[1.15] max-w-full ${theme.headingText}`}>
                      {pMeta.name}
                    </h3>
                    <span className={`text-[10.5px] xl:text-[11px] 2xl:text-xs font-semibold line-clamp-1 max-w-full mt-0.5 ${theme.mutedText}`}>
                      {pMeta.role}
                    </span>
                    <CurrencyValue value={player.soldPrice || 0} compact className={`text-xs 2xl:text-sm font-black mt-0.5 ${theme.bidText}`} />
                    {buyerShort ? (
                      <span className={`mt-0.5 text-[11px] 2xl:text-xs font-black uppercase truncate max-w-full ${theme.bidderText}`}>
                        {buyerShort}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className={`text-sm font-semibold text-center py-3 ${theme.mutedText}`}>No auctioned players sold yet.</p>
          )}
        </div>

        {/* Top 5 Franchise Spending */}
        <div className={`rounded-2xl border p-2.5 lg:p-3.5 ${theme.surface} ${theme.border}`}>
          <span className={`block text-xs 2xl:text-sm font-black uppercase tracking-[0.18em] mb-1.5 ${theme.mutedText}`}>
            Franchise Spend Leaders
          </span>
          {topFiveSpending.length > 0 ? (
            <div className="space-y-1.5">
              {topFiveSpending.map((team, idx) => (
                <div key={team._id || team.teamName || idx} className="flex items-center gap-2.5 text-xs 2xl:text-sm">
                  <span className={`w-5 text-center font-black tabular-nums shrink-0 ${idx === 0 ? theme.accentGoldText : theme.mutedText}`}>
                    {idx + 1}
                  </span>
                  <TeamCrestBadge
                    logoUrl={team.logoUrl}
                    teamName={team.teamName}
                    shortName={team.shortName}
                    theme={theme}
                    fallbackMode="crest"
                    sizeClass="w-5 h-5 2xl:w-6 2xl:h-6"
                    roundedClass="rounded"
                    iconClass="w-3 h-3"
                  />
                  <span className={`font-extrabold truncate w-20 lg:w-28 2xl:w-36 shrink-0 ${theme.headingText}`}>
                    {team.shortName || team.teamName}
                  </span>
                  <div className={`flex-1 h-2.5 rounded-full overflow-hidden ${theme.trackBg}`}>
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        idx === 0 ? 'bg-[#D99B26]' : 'bg-[#10B981]'
                      }`}
                      style={{
                        width: `${team.spent > 0 ? Math.max(3, Math.round((team.spent / maxTeamSpent) * 100)) : 0}%`
                      }}
                    />
                  </div>
                  <CurrencyValue
                    value={team.spent}
                    compact
                    className={`font-black min-w-[74px] 2xl:min-w-[84px] text-right shrink-0 ${theme.bidText}`}
                  />
                </div>
              ))}
            </div>
          ) : (
            <p className={`text-sm font-semibold text-center py-4 ${theme.mutedText}`}>No franchise spend recorded yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
