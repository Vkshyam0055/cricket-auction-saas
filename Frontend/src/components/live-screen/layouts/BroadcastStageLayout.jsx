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
 * Box-Free TV Lower-Third Bid Deck arranged purely with hairline dividers
 * over the open broadcast stage canvas.
 */
function BroadcastLowerThirdDeck({
  basePrice = 0,
  hasBidActivity = false,
  liveBid = 0,
  isAwaitingTeam = false,
  theme,
  leadingTeam
}) {
  const bidLabel = isAwaitingTeam ? 'Current Bid' : 'Current Highest Bid';
  const showNumericBasePrice = basePrice > 0 || hasBidActivity;

  return (
    <div
      className={`border-t pt-3 pb-1 px-2 lg:px-4 grid grid-cols-1 md:grid-cols-12 items-center gap-3 lg:gap-5 shrink-0 md:divide-x ${theme.dividerLine || theme.border} ${theme.divider || ''}`}
    >
      {/* Left: Open Base Price */}
      <div className="md:col-span-3 lg:col-span-2 md:pr-3 min-w-0">
        <span className={`block text-xs 2xl:text-sm font-extrabold uppercase tracking-[0.16em] ${theme.mutedText}`}>
          Base Price
        </span>
        {showNumericBasePrice ? (
          <CurrencyValue
            value={basePrice}
            className={`mt-0.5 text-lg sm:text-xl lg:text-2xl xl:text-3xl 2xl:text-4xl font-black tracking-tight whitespace-nowrap ${theme.headingText}`}
          />
        ) : (
          <span className={`mt-0.5 block text-lg sm:text-xl lg:text-2xl xl:text-3xl 2xl:text-4xl font-black tracking-tight ${theme.headingText}`}>
            Open Start
          </span>
        )}
      </div>

      {/* Center: Box-Free Live Bid Centerpiece */}
      <div className="md:col-span-4 lg:col-span-4 md:px-4 flex flex-col items-start md:items-center justify-center text-left md:text-center min-w-0">
        <span className={`text-xs 2xl:text-sm font-extrabold uppercase tracking-[0.18em] ${theme.mutedText}`}>
          {bidLabel}
        </span>
        <CurrencyValue
          value={liveBid}
          animateOnChange
          className={`${getAdaptiveBidSizeClass(liveBid, 'broadcast')} font-black tracking-tight !leading-[1.06] mt-0.5 whitespace-nowrap ${theme.bidText}`}
        />
        <div className="mt-2.5 h-1.5 w-20 rounded-full bg-[#10B981]" />
      </div>

      {/* Right: Box-Free Leading Franchise (Strictly suppressed during Common BID) */}
      <div className="md:col-span-5 lg:col-span-6 md:pl-4 min-w-0 overflow-hidden">
        <LeadingTeamPanel
          leadingTeam={leadingTeam}
          isAwaitingTeam={isAwaitingTeam}
          theme={theme}
          compact
          emptyLabel="Open for Opening Bid"
        />
      </div>
    </div>
  );
}

/**
 * 4. BROADCAST: Open TV Studio Upper Canvas + Box-Free Lower-Third Deck + Single-Line Purses Strip.
 */
export default function BroadcastStageLayout({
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

  return (
    <div className="relative h-full w-full flex flex-col justify-between gap-2.5 min-h-0 overflow-hidden">
      <BroadcastCanvasBackdrop variant="dots" theme={theme} />

      {/* Upper Open Studio Showcase (Zero Card Boxes, Zero Duplicate Pool Count) */}
      <div className="relative z-10 flex-1 flex flex-col md:flex-row gap-4 lg:gap-8 items-stretch min-h-0 px-2 lg:px-6 pt-1 pb-2 overflow-hidden">
        <div className="flex-1 order-2 md:order-1 min-w-0 flex flex-col justify-center py-1 min-h-0 overflow-hidden">
          <div className="space-y-3 2xl:space-y-4 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <span className={`text-xs 2xl:text-sm font-extrabold uppercase tracking-[0.2em] ${theme.accentGoldText}`}>
                Player On Stage
              </span>
              {stageState.isBiddingPausedMidBid ? (
                <BroadcastStatusBadge
                  variant="paused"
                  label="BIDDING PAUSED"
                  theme={theme}
                />
              ) : null}
            </div>

            <h1 className={`${getAdaptiveNameSizeClass(meta.name, 'stage')} font-black uppercase tracking-tight !leading-[1.12] break-words ${theme.headingText}`}>
              {meta.name}
            </h1>

            <div className="h-1 w-24 rounded-full bg-[#10B981]" />

            <PlayerAttributePills
              player={currentPlayer}
              theme={theme}
              variant="inline"
              size="lg"
            />
          </div>
        </div>

        {/* Studio Portrait Frame scaled by photoSize */}
        <div className={`md:w-[34%] ${photoScale.columnWidthClass} order-1 md:order-2 shrink-0 flex items-stretch justify-center min-h-0 max-h-[38vh] md:max-h-full`}>
          <BroadcastPlayerPhoto
            src={meta.photoUrl}
            name={meta.name}
            alt={meta.name}
            theme={theme}
            fitMode="auto"
            objectPosition="50% 20%"
            roundedClass="rounded-2xl"
            fallbackTextClass="text-4xl lg:text-6xl"
            className="w-full h-full shadow-sm"
          />
        </div>
      </div>

      {/* Box-Free Lower-Third Bid Deck + Single-Line Bottom Franchise Purses Strip */}
      <div className="relative z-10 shrink-0 flex flex-col gap-2">
        <BroadcastLowerThirdDeck
          basePrice={meta.basePrice}
          hasBidActivity={stageState.hasBidActivity}
          liveBid={liveBid}
          isAwaitingTeam={isAwaitingTeam}
          theme={theme}
          leadingTeam={leadingTeam}
        />

        <BottomTeamsPurseStrip
          teams={teams}
          leadingTeam={leadingTeam}
          isAwaitingTeam={isAwaitingTeam}
          breakSnapshot={breakSnapshot}
          tournament={tournament}
          theme={theme}
        />
      </div>
    </div>
  );
}
