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
import { getAdaptiveBidSizeClass, getAdaptiveNameSizeClass, getPlayerDisplayMeta } from '../liveStageState';

/**
 * 2. SPLIT: Open 50/50 High-Visibility Arena (Zero Box Clutter).
 * Left stage: Edge-to-edge portrait with smooth bottom gradient scrim identity overlay.
 * Right stage: Open grid canvas with hairline Base Price, box-free giant Bid Valuation, and Leading Franchise.
 */
export default function SplitStageLayout({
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

  const bidHeading = isAwaitingTeam ? 'Current Bid' : 'Current Highest Bid';
  const showNumericBasePrice = meta.basePrice > 0 || stageState.hasBidActivity;

  return (
    <div className="relative h-full w-full flex flex-col justify-between gap-2.5 min-h-0 overflow-hidden">
      <div className="relative z-10 flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-4 lg:gap-6 items-stretch px-1 lg:px-3 pt-1 pb-2 overflow-hidden">
        {/* Left Stage: Tall Edge-to-Edge Portrait + Smooth Scrim Overlay (Zero Detached Footer Box) */}
        <div
          className={`md:col-span-6 ${photoScale.splitGrid.photo} relative min-h-0 max-h-[42vh] md:max-h-full rounded-2xl overflow-hidden shadow-sm`}
        >
          <BroadcastPlayerPhoto
            src={meta.photoUrl}
            name={meta.name}
            alt={meta.name}
            theme={theme}
            fitMode="auto"
            objectPosition="50% 20%"
            roundedClass="rounded-2xl"
            fallbackTextClass="text-5xl lg:text-7xl"
            className="w-full h-full"
          />

          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 pt-20 pb-3.5 px-5 2xl:px-7 flex flex-col gap-1.5"
            style={{ background: theme.photoScrim }}
          >
            <h1 className={`${getAdaptiveNameSizeClass(meta.name, 'split')} font-black uppercase tracking-tight !leading-[1.12] break-words line-clamp-3 ${theme.headingText}`}>
              {meta.name}
            </h1>
            <PlayerAttributePills
              player={currentPlayer}
              theme={theme}
              variant="inline"
              size="md"
            />
          </div>
        </div>

        {/* Right Stage: Open Grid Geometric Canvas (Zero Boxed Bid Monolith) */}
        <div className={`md:col-span-6 ${photoScale.splitGrid.info} relative min-h-0 flex flex-col justify-between px-4 sm:px-6 lg:px-8 py-2 lg:py-3 overflow-hidden`}>
          <BroadcastCanvasBackdrop variant="grid" theme={theme} />

          {/* Open Base Price Hairline */}
          <div className={`relative z-10 pb-2.5 lg:pb-3 border-b flex items-center justify-between gap-4 shrink-0 ${theme.dividerLine || theme.border}`}>
            <div>
              <span className={`block text-xs 2xl:text-sm font-extrabold uppercase tracking-[0.18em] ${theme.mutedText}`}>
                Opening Base Price
              </span>
              {showNumericBasePrice ? (
                <CurrencyValue
                  value={meta.basePrice}
                  className={`mt-0.5 text-2xl sm:text-3xl 2xl:text-4xl font-black tracking-tight ${theme.headingText}`}
                />
              ) : (
                <span className={`mt-0.5 block text-2xl sm:text-3xl 2xl:text-4xl font-black tracking-tight ${theme.headingText}`}>
                  Open Start
                </span>
              )}
            </div>

            {stageState.isBiddingPausedMidBid ? (
              <BroadcastStatusBadge
                variant="paused"
                label="PAUSED"
                theme={theme}
              />
            ) : null}
          </div>

          {/* Box-Free Central Bid Valuation directly on Grid Canvas */}
          <div className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center text-center py-2">
            <span className={`text-xs sm:text-sm 2xl:text-base font-extrabold uppercase tracking-[0.2em] ${theme.mutedText}`}>
              {bidHeading}
            </span>
            <CurrencyValue
              value={liveBid}
              animateOnChange
              className={`mt-2 ${getAdaptiveBidSizeClass(liveBid, 'split')} font-black tracking-tight !leading-[1.06] whitespace-nowrap ${theme.bidText}`}
            />
            <div className="mt-3.5 h-1.5 w-28 rounded-full bg-[#10B981]" />
          </div>

          {/* Box-Free Leading Franchise Attribution */}
          <div className={`relative z-10 pt-3 border-t shrink-0 ${theme.dividerLine || theme.border}`}>
            <LeadingTeamPanel
              leadingTeam={leadingTeam}
              isAwaitingTeam={isAwaitingTeam}
              theme={theme}
              emptyLabel="Open for First Bid"
            />
          </div>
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
