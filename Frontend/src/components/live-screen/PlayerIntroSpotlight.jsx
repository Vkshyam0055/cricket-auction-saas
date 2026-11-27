import {
  BroadcastCanvasBackdrop,
  BroadcastPlayerPhoto,
  BroadcastStatusBadge,
  CurrencyValue,
  PlayerAttributePills
} from './BroadcastPrimitives';
import {
  getDisplayTheme,
  getPhotoSizeScale
} from './liveScreenConstants';
import { getAdaptiveNameSizeClass, getPlayerDisplayMeta } from './liveStageState';

/**
 * Stage 1 — Open Studio Center Player Intro Spotlight.
 * Shown when a new player arrives on stage and bidding has not started yet.
 */
export default function PlayerIntroSpotlight({
  currentPlayer,
  displayMode = 'night',
  photoSize = 'medium',
  modeTheme: modeThemeProp
}) {
  if (!currentPlayer) return null;

  const theme = modeThemeProp || getDisplayTheme(displayMode);
  const photoScale = getPhotoSizeScale(photoSize);
  const meta = getPlayerDisplayMeta(currentPlayer);

  return (
    <section
      key={`intro-${currentPlayer._id || meta.name}`}
      aria-label="New Player Stage Introduction"
      className="relative h-full w-full flex items-center justify-center min-h-0 overflow-hidden px-4 sm:px-8 lg:px-14 py-4 transition-all duration-300 ease-out"
    >
      <BroadcastCanvasBackdrop variant="cubics" theme={theme} />

      <div className="relative z-10 w-full max-w-6xl max-h-full flex flex-col md:flex-row items-center justify-center gap-5 lg:gap-10 2xl:gap-12 min-h-0">
        {/* Prominent Framed Player Photo */}
        <div className="shrink-0 flex items-center justify-center min-h-0">
          <BroadcastPlayerPhoto
            src={meta.photoUrl}
            name={meta.name}
            alt={meta.name}
            theme={theme}
            fitMode="auto"
            objectPosition="50% 20%"
            roundedClass="rounded-2xl"
            fallbackTextClass="text-4xl lg:text-6xl"
            className={`shadow-2xl max-h-[38vh] md:max-h-[58vh] lg:max-h-[62vh] ${photoScale.introBoxClass} ${photoScale.maxHeightClass}`}
          />
        </div>

        {/* Borderless Open-Stage Player Identity & Opening Base Price */}
        <div className="flex-1 min-w-0 w-full flex flex-col justify-center gap-4 lg:gap-6 text-center md:text-left">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 lg:gap-3">
            <BroadcastStatusBadge
              variant="standby"
              label="ON STAGE • READY FOR BIDDING"
              theme={theme}
            />
            <span
              className={`text-xs lg:text-sm font-extrabold uppercase tracking-[0.2em] ${theme.accentGoldText || theme.mutedText}`}
            >
              Player Introduction
            </span>
          </div>

          <div className="space-y-2.5 lg:space-y-3 min-w-0">
            <h1
              className={`${getAdaptiveNameSizeClass(meta.name, 'stage')} font-black uppercase tracking-tight !leading-[1.12] break-words ${theme.headingText}`}
            >
              {meta.name}
            </h1>

            <PlayerAttributePills
              player={currentPlayer}
              theme={theme}
              variant="inline"
              size="lg"
              className="justify-center md:justify-start"
            />
          </div>

          {/* Open Borderless Opening Base Price Readout */}
          <div
            className={`pt-3.5 lg:pt-4 border-t flex flex-col items-center md:items-start gap-1.5 ${theme.dividerLine || theme.border}`}
          >
            <div className="flex flex-wrap items-baseline justify-center md:justify-start gap-x-3 gap-y-0.5">
              <span
                className={`text-xs lg:text-sm 2xl:text-base font-extrabold uppercase tracking-[0.18em] ${theme.mutedText}`}
              >
                Opening Base Price
              </span>
              <span className={`text-xs lg:text-sm font-semibold ${theme.subtleText || theme.mutedText}`}>
                {meta.basePrice > 0
                  ? '• Minimum opening call'
                  : '• Open start'}
              </span>
            </div>

            <CurrencyValue
              value={meta.basePrice}
              className={`text-4xl sm:text-5xl lg:text-6xl 2xl:text-[4.5rem] font-black tracking-tight leading-none ${theme.bidText}`}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
