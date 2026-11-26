import {
  BottomTeamsPurseStrip,
  BroadcastCanvasBackdrop,
  BroadcastPlayerPhoto,
  BroadcastStatusBadge,
  CurrencyValue,
  LeadingTeamPanel,
  PlayerAttributePills
} from '../BroadcastPrimitives';
import { getPhotoSizeScale } from '../liveScreenConstants';
import { getPlayerDisplayMeta } from '../liveStageState';

/**
 * 1. CLASSIC: Open Broadcast Desk (Zero Box Containers on Bid, Base Price, or Team).
 * Left: Open canvas identity + hairline-separated Live Bid & Base Price + box-free Leading Franchise.
 * Right: Full-height studio portrait scaled by photoSize, plus single-line bottom purse ticker.
 */
export default function ClassicStageLayout({
  currentPlayer,
  liveBid = 0,
  isAwaitingTeam = false,
  photoSize = 'medium',
  theme,
  stageState,
  leadingTeam,
  teams = [],
  tournament = null,
  breakSnapshot = null
}) {
  const photoScale = getPhotoSizeScale(photoSize);
  const meta = getPlayerDisplayMeta(currentPlayer);

  const bidLabel = isAwaitingTeam ? 'Current Bid' : 'Current Highest Bid';
  const showNumericBasePrice = meta.basePrice > 0 || stageState.hasBidActivity;

  return (
    <div className="relative h-full w-full flex flex-col justify-between gap-2.5 min-h-0 overflow-hidden">
      <BroadcastCanvasBackdrop variant="dots" theme={theme} />

      <div className="relative z-10 flex-1 min-h-0 flex flex-col lg:flex-row gap-5 lg:gap-8 items-stretch px-2 lg:px-5 pt-1">
        {/* Left: Open-Stage Identity & Valuation Scoreboard */}
        <div className="flex-1 order-2 lg:order-1 min-w-0 flex flex-col justify-between gap-4 min-h-0 py-1">
          {/* Borderless Identity Block */}
          <div className="space-y-2.5 min-w-0 my-auto">
            <div className="flex flex-wrap items-center gap-3">
              <span className={`text-[11px] lg:text-xs font-extrabold uppercase tracking-[0.22em] ${theme.accentGoldText || theme.mutedText}`}>
                Player On Stage
              </span>
              {stageState.isBiddingPausedMidBid ? (
                <BroadcastStatusBadge
                  variant="paused"
                  label="PAUSED"
                  theme={theme}
                />
              ) : null}
            </div>

            <h1 className={`text-5xl sm:text-6xl lg:text-7xl xl:text-[5rem] font-black uppercase tracking-tight leading-[0.98] break-words ${theme.headingText}`}>
              {meta.name}
            </h1>

            <PlayerAttributePills
              player={currentPlayer}
              theme={theme}
              variant="inline"
              size="lg"
            />
          </div>

          {/* Open Borderless Bid + Base Price + Box-Free Leading Franchise */}
          <div className={`border-t pt-4 flex flex-col gap-4 shrink-0 ${theme.dividerLine || theme.border}`}>
            <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
              {/* Primary Open Bid Valuation */}
              <div className="min-w-0">
                <span className={`block text-xs font-extrabold uppercase tracking-[0.2em] ${theme.mutedText}`}>
                  {bidLabel}
                </span>
                <CurrencyValue
                  value={liveBid}
                  animateOnChange
                  className={`mt-1 text-5xl sm:text-6xl lg:text-7xl xl:text-[5.25rem] font-black tracking-tight leading-none ${theme.bidText}`}
                />
                <div className="mt-2 h-1 w-24 rounded-full bg-[#10B981]" />
              </div>

              {/* Clean Hairline-Separated Open Base Price */}
              <div className={`border-l pl-6 lg:pl-8 pb-1 min-w-0 ${theme.dividerLine || theme.border}`}>
                <span className={`block text-[11px] font-extrabold uppercase tracking-[0.2em] ${theme.mutedText}`}>
                  Base Price
                </span>
                {showNumericBasePrice ? (
                  <CurrencyValue
                    value={meta.basePrice}
                    className={`mt-1 text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-none ${theme.headingText}`}
                  />
                ) : (
                  <span className={`mt-1 block text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-none ${theme.headingText}`}>
                    Open Start
                  </span>
                )}
              </div>
            </div>

            <div className={`border-t pt-3.5 ${theme.dividerLine || theme.border}`}>
              <LeadingTeamPanel
                leadingTeam={leadingTeam}
                isAwaitingTeam={isAwaitingTeam}
                theme={theme}
                compact
                emptyLabel="Open for Opening Call"
              />
            </div>
          </div>
        </div>

        {/* Right: Studio Portrait Frame */}
        <div className={`${photoScale.columnWidthClass} order-1 lg:order-2 shrink-0 flex min-h-0`}>
          <BroadcastPlayerPhoto
            src={meta.photoUrl}
            name={meta.name}
            alt={meta.name}
            theme={theme}
            fitMode="auto"
            objectPosition="50% 20%"
            roundedClass="rounded-2xl"
            fallbackTextClass="text-4xl lg:text-6xl"
            className="w-full h-full shadow-xl"
          />
        </div>
      </div>

      <BottomTeamsPurseStrip
        teams={teams}
        leadingTeam={leadingTeam}
        isAwaitingTeam={isAwaitingTeam}
        breakSnapshot={breakSnapshot}
        tournament={tournament}
        theme={theme}
        className="relative z-10"
      />
    </div>
  );
}
