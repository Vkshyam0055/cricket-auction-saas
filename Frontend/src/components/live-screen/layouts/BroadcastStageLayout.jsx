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
      className={`border-t pt-3 pb-1 px-2 lg:px-4 grid grid-cols-1 lg:grid-cols-12 items-center gap-4 lg:gap-6 shrink-0 lg:divide-x ${theme.dividerLine || theme.border} ${theme.divider || ''}`}
    >
      {/* Left: Open Base Price */}
      <div className="lg:col-span-3 min-w-0">
        <span className={`block text-[10px] lg:text-[11px] font-extrabold uppercase tracking-[0.2em] ${theme.mutedText}`}>
          Base Price
        </span>
        {showNumericBasePrice ? (
          <CurrencyValue
            value={basePrice}
            className={`mt-0.5 text-2xl lg:text-3xl font-black tracking-tight ${theme.headingText}`}
          />
        ) : (
          <span className={`mt-0.5 block text-2xl lg:text-3xl font-black tracking-tight ${theme.headingText}`}>
            Open Start
          </span>
        )}
      </div>

      {/* Center: Box-Free Live Bid Centerpiece */}
      <div className="lg:col-span-4 lg:pl-6 flex flex-col items-start lg:items-center justify-center text-left lg:text-center min-w-0">
        <span className={`text-[10px] lg:text-[11px] font-extrabold uppercase tracking-[0.2em] ${theme.mutedText}`}>
          {bidLabel}
        </span>
        <CurrencyValue
          value={liveBid}
          animateOnChange
          className={`text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-none mt-0.5 ${theme.bidText}`}
        />
        <div className="mt-1.5 h-1 w-20 rounded-full bg-[#10B981]" />
      </div>

      {/* Right: Box-Free Leading Franchise (Strictly suppressed during Common BID) */}
      <div className="lg:col-span-5 lg:pl-6 min-w-0">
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
      <div className="relative z-10 flex-1 flex flex-col lg:flex-row gap-5 lg:gap-8 items-stretch min-h-0 px-2 lg:px-6 pt-1">
        <div className="flex-1 min-w-0 flex flex-col justify-between py-2 min-h-0">
          <div className="space-y-3.5 my-auto min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <span className={`text-[11px] lg:text-xs font-extrabold uppercase tracking-[0.22em] ${theme.accentGoldText}`}>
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

            <h1 className={`text-5xl sm:text-6xl lg:text-7xl xl:text-[5.25rem] font-black uppercase tracking-tight leading-[0.98] break-words ${theme.headingText}`}>
              {meta.name}
            </h1>

            <div className="h-1 w-20 rounded-full bg-[#10B981]" />

            <PlayerAttributePills
              player={currentPlayer}
              theme={theme}
              variant="inline"
              size="lg"
            />
          </div>
        </div>

        {/* Studio Portrait Frame scaled by photoSize */}
        <div className={`${photoScale.columnWidthClass} shrink-0 flex items-stretch justify-center min-h-0`}>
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
