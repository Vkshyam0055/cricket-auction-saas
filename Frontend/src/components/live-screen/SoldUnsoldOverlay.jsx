import { CheckCircle2, Gavel, XCircle } from 'lucide-react';
import { CurrencyValue, TeamCrestBadge } from './BroadcastPrimitives';
import { getDisplayTheme } from './liveScreenConstants';
import { getPlayerDisplayMeta } from './liveStageState';

/**
 * TV Broadcast Verdict Banner for SOLD & UNSOLD outcomes.
 * Adapts across night/day/projector themes, surfaces finalized player identity,
 * uses clean matte emerald/gold/crimson accents (zero neon blur or tilt),
 * and guarantees zero winning price/team leakage when status is 'unsold'.
 */
const SoldUnsoldOverlay = ({
  screenView = 'live',
  playerStatus = 'bidding',
  displayMode = 'night',
  player = null,
  liveTeam = '',
  liveBid = 0,
  activeBidderLogo = '',
  activeBidderFullName = '',
  activeBidderTeam = null
}) => {
  if (screenView !== 'live' || (playerStatus !== 'sold' && playerStatus !== 'unsold')) {
    return null;
  }

  const theme = getDisplayTheme(displayMode);
  const isDark = theme.mode === 'night';
  const meta = player ? getPlayerDisplayMeta(player) : null;
  const playerName = meta && player?.name ? meta.name : '';
  const profileParts = [meta?.role, meta?.city].filter(Boolean);

  const isSold = playerStatus === 'sold';
  const winningName = isSold
    ? String(activeBidderFullName || activeBidderTeam?.teamName || liveTeam || '').trim()
    : '';
  const winningShortName = isSold
    ? String(activeBidderTeam?.shortName || '').trim()
    : '';
  const winningLogo = isSold
    ? String(activeBidderLogo || activeBidderTeam?.logoUrl || activeBidderTeam?.logo || '').trim()
    : '';
  const hasWinningTeam = Boolean(isSold && winningName);

  const scrimBg = isDark ? 'rgba(10, 12, 15, 0.74)' : 'rgba(17, 24, 39, 0.52)';
  const crimsonText = isDark ? 'text-[#EF4444]' : 'text-[#B91C1C]';
  const crimsonAccentBg = isDark ? 'bg-[#DC2626]' : 'bg-[#B91C1C]';
  const crimsonBorder = isDark ? 'border-[#DC2626]/65' : 'border-[#B91C1C]';
  const emeraldAccentBg = isDark ? 'bg-[#10B981]' : 'bg-[#047857]';
  const goldAccentBg = isDark ? 'bg-[#D99B26]' : 'bg-[#B45309]';

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none px-4 sm:px-8 pt-6 pb-14"
      style={{ backgroundColor: scrimBg }}
    >
      {isSold ? (
        <div
          className={`animate-stamp-sold w-full max-w-4xl rounded-3xl border-2 shadow-2xl overflow-hidden ${theme.surface} ${theme.borderStrong || theme.border}`}
        >
          {/* Top Two-Tone Championship Gold & Emerald Broadcast Strip */}
          <div className="h-2 w-full grid grid-cols-12">
            <div className={`col-span-5 ${goldAccentBg}`} />
            <div className={`col-span-7 ${emeraldAccentBg}`} />
          </div>

          <div className="p-6 sm:p-8 lg:p-10 flex flex-col gap-6">
            {/* Upper Verdict Headline Row */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-black uppercase tracking-[0.2em] ${theme.accentEmeraldBadge}`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Official Auction Result</span>
                </span>
              </div>

              <div className="inline-flex items-center gap-3">
                <Gavel className={`w-8 h-8 sm:w-10 sm:h-10 shrink-0 ${theme.accentGoldText}`} />
                <h1
                  className={`text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight leading-none ${theme.accentEmeraldText}`}
                >
                  SOLD
                </h1>
              </div>
            </div>

            {/* Finalized Player Identity */}
            {playerName ? (
              <div className="min-w-0">
                <span className={`block text-xs font-extrabold uppercase tracking-[0.22em] ${theme.mutedText}`}>
                  Player Sold
                </span>
                <h2
                  className={`mt-1 text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-black uppercase tracking-tight leading-[1.02] break-words ${theme.headingText}`}
                >
                  {playerName}
                </h2>
                {profileParts.length > 0 ? (
                  <p className={`mt-1.5 text-sm sm:text-base lg:text-lg font-bold ${theme.mutedText}`}>
                    {profileParts.join('  |  ')}
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* Acquisition Lockup: Winning Franchise & Hammer Price */}
            <div
              className={`border-t pt-5 grid grid-cols-1 md:grid-cols-12 items-center gap-5 ${theme.dividerLine || theme.border}`}
            >
              <div className="md:col-span-7 flex items-center gap-4 min-w-0">
                {hasWinningTeam ? (
                  <>
                    <TeamCrestBadge
                      logoUrl={winningLogo}
                      teamName={winningName}
                      shortName={winningShortName}
                      theme={theme}
                      fallbackMode="crest"
                      sizeClass="w-16 h-16 lg:w-20 lg:h-20"
                      roundedClass="rounded-2xl"
                      iconClass="w-8 h-8"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-[11px] font-extrabold uppercase tracking-[0.2em] ${theme.mutedText}`}>
                          Acquired By
                        </span>
                        {winningShortName ? (
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-black uppercase border ${theme.accentGoldBadge}`}
                          >
                            {winningShortName}
                          </span>
                        ) : null}
                      </div>
                      <p
                        className={`mt-0.5 text-2xl sm:text-3xl lg:text-4xl font-black uppercase leading-tight break-words ${theme.bidderText}`}
                      >
                        {winningName}
                      </p>
                    </div>
                  </>
                ) : (
                  <span className={`text-sm font-extrabold uppercase tracking-[0.2em] ${theme.mutedText}`}>
                    Sale Finalized
                  </span>
                )}
              </div>

              <div className={`md:col-span-5 md:border-l md:pl-6 md:text-right ${theme.dividerLine || theme.border}`}>
                <span className={`block text-[11px] font-extrabold uppercase tracking-[0.2em] ${theme.mutedText}`}>
                  Final Hammer Price
                </span>
                <CurrencyValue
                  value={liveBid}
                  className={`mt-1 text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-none ${theme.bidText}`}
                />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div
          className={`animate-stamp-unsold w-full max-w-3xl rounded-3xl border-2 shadow-2xl overflow-hidden ${theme.surface} ${crimsonBorder}`}
        >
          <div className={`h-2 w-full ${crimsonAccentBg}`} />

          <div className="p-6 sm:p-8 lg:p-10 flex flex-col gap-5 text-center items-center">
            <div className="inline-flex items-center gap-3">
              <XCircle className={`w-9 h-9 sm:w-11 sm:h-11 shrink-0 ${crimsonText}`} />
              <h1
                className={`text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight leading-none ${crimsonText}`}
              >
                UNSOLD
              </h1>
            </div>

            {playerName ? (
              <div className="min-w-0 max-w-full">
                <span className={`block text-xs font-extrabold uppercase tracking-[0.22em] ${theme.mutedText}`}>
                  Player Unsold
                </span>
                <h2
                  className={`mt-1 text-3xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight leading-[1.03] break-words ${theme.headingText}`}
                >
                  {playerName}
                </h2>
                {profileParts.length > 0 ? (
                  <p className={`mt-1.5 text-sm sm:text-base lg:text-lg font-bold ${theme.mutedText}`}>
                    {profileParts.join('  |  ')}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className={`w-full border-t pt-4 ${theme.dividerLine || theme.border}`}>
              <span className={`text-xs sm:text-sm font-extrabold uppercase tracking-[0.22em] ${theme.mutedText}`}>
                No Winning Bid • Returned to Pool
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SoldUnsoldOverlay;
