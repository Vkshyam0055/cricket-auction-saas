import { Award, CheckCircle2, Gavel, PauseCircle, Radio, Star, XCircle } from 'lucide-react';
import {
  BroadcastPlayerPhoto,
  CurrencyValue,
  TeamCrestBadge,
} from '../live-screen/BroadcastPrimitives';
import { getPlayerDisplayMeta } from '../live-screen/liveStageState';

/* ─────────────────────────────────────────────────────────────────────────────
   VerdictStamp
   Full-width verdict banner that appears above the player card on SOLD/UNSOLD.
───────────────────────────────────────────────────────────────────────────── */
function VerdictStamp({ status, winningTeam, liveBid, theme, compact = false }) {
  if (status === 'sold') {
    return (
      <div
        className={`
          inline-flex flex-wrap items-center justify-center gap-3.5
          rounded-2xl border-2 px-6 py-3 shadow-2xl animate-stamp-sold
          ${theme.emeraldPill}
        `}
      >
        <CheckCircle2 className="w-7 h-7 shrink-0" />
        <span className={`${compact ? 'text-2xl' : 'text-3xl'} font-black uppercase tracking-[0.14em] leading-none`}>
          SOLD
        </span>
        {winningTeam ? (
          <span
            className={`
              ${compact ? 'text-base' : 'text-xl'} font-black uppercase tracking-wider
              text-white border-l border-emerald-400/[0.40] pl-3.5
            `}
          >
            TO {winningTeam.fullName}
          </span>
        ) : null}
        <CurrencyValue
          value={liveBid}
          className={`${compact ? 'text-2xl' : 'text-3xl'} font-black text-[#FCD34D] border-l border-emerald-400/[0.40] pl-3.5`}
        />
      </div>
    );
  }

  if (status === 'unsold') {
    return (
      <div
        className={`
          inline-flex items-center gap-3
          rounded-2xl border-2 px-6 py-3 shadow-2xl animate-stamp-unsold
          ${theme.crimsonPill}
        `}
      >
        <XCircle className="w-7 h-7 shrink-0" />
        <span className={`${compact ? 'text-xl' : 'text-2xl'} font-black uppercase tracking-[0.16em] leading-none`}>
          REMAINED UNSOLD
        </span>
      </div>
    );
  }

  return null;
}

/* ─────────────────────────────────────────────────────────────────────────────
   Status icon + label resolver
───────────────────────────────────────────────────────────────────────────── */
const resolveStatusMeta = ({ isSold, isUnsold, isPausedMidBid, isIntroStage, theme }) => {
  if (isSold)         return { icon: Gavel,       label: 'SOLD',         cls: theme.emeraldText };
  if (isUnsold)       return { icon: XCircle,     label: 'UNSOLD',       cls: theme.crimsonText };
  if (isPausedMidBid) return { icon: PauseCircle, label: 'PAUSED',       cls: theme.goldAccent  };
  if (isIntroStage)   return { icon: Award,       label: 'ON STAGE',     cls: theme.goldAccent  };
  return               { icon: Radio,       label: 'LIVE BIDDING', cls: theme.emeraldText };
};

/* ─────────────────────────────────────────────────────────────────────────────
   Attribute pill  — small chip for role / category / age / city
───────────────────────────────────────────────────────────────────────────── */
function AttrPill({ label, theme }) {
  if (!label) return null;
  return (
    <span
      className={`
        inline-block rounded-full border px-2.5 py-0.5
        text-xs font-bold uppercase tracking-wide whitespace-nowrap shrink-0
        ${theme.surfaceChip}
      `}
    >
      {label}
    </span>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   BroadcastLowerThird
   Theme "Stage Broadcast" lower-third overlay.
   - Solid matte dark carbon surfaces (100% opaque against bright backgrounds)
   - Gold left-edge accent stripe on main card
   - Attribute pills instead of bullet-joined string
   - Larger bid readout with coloured glow label
   - Strictly hides leading team when isAwaitingTeam === true
   - Auto-adapts: 16:9 Landscape bar  ↔  9:16 Portrait bottom card
───────────────────────────────────────────────────────────────────────────── */
export default function BroadcastLowerThird({
  orientation = 'landscape',
  currentPlayer,
  liveBid = 0,
  isAwaitingTeam = false,
  playerStatus = 'bidding',
  stageState,
  leadingTeam = null,
  tournament,
  theme,
}) {
  const isPortrait = orientation === 'portrait';

  /* ── Standby / offline state ─────────────────────────────────────────── */
  if (!currentPlayer || stageState?.shouldShowStandby) {
    const label = stageState?.isOperatorOffline
      ? 'OPERATOR OFFLINE'
      : stageState?.isOrganizerPausedPreBid
        ? 'AUCTION PAUSED'
        : 'AUCTION STANDBY';

    return (
      <div className="w-full flex justify-center">
        <div
          className={`
            inline-flex items-center gap-4 rounded-2xl border-2 px-8 py-4 shadow-2xl
            overflow-hidden
            ${theme.surfaceBar} ${theme.goldBorder}
          `}
        >
          <span
            className={`
              w-3 h-3 rounded-full shrink-0
              ${stageState?.isOrganizerPausedPreBid ? 'bg-[#F59E0B]' : 'bg-[#10B981]'}
            `}
          />
          <span className={`text-xl font-black uppercase tracking-[0.18em] ${theme.goldAccent}`}>
            {label}
          </span>
          <span
            className={`text-lg font-bold border-l pl-4 truncate max-w-[680px] ${theme.dividerLine} ${theme.headingText}`}
          >
            {tournament?.name || 'Waiting for next player on stage'}
          </span>
        </div>
      </div>
    );
  }

  /* ── Computed values ─────────────────────────────────────────────────── */
  const meta              = getPlayerDisplayMeta(currentPlayer);
  const showLeadingTeam   = Boolean(
    stageState?.shouldShowLeadingTeam &&
    leadingTeam &&
    !isAwaitingTeam &&
    playerStatus !== 'unsold'
  );
  const isSold            = playerStatus === 'sold';
  const isUnsold          = playerStatus === 'unsold';
  const showNumericBasePrice = meta.basePrice > 0 || stageState?.hasBidActivity;

  const attributeParts = [
    meta.role,
    meta.category,
    meta.age ? meta.age.label : '',
    meta.city,
  ].filter(Boolean);

  const bidHeaderLabel = isSold
    ? 'FINAL HAMMER'
    : isUnsold
      ? 'FINAL STATUS'
      : isAwaitingTeam
        ? 'CURRENT BID'
        : 'CURRENT HIGHEST BID';

  const statusPill = resolveStatusMeta({
    isSold,
    isUnsold,
    isPausedMidBid: Boolean(stageState?.isBiddingPausedMidBid),
    isIntroStage:  Boolean(stageState?.isIntroStage),
    theme,
  });
  const StatusIcon = statusPill.icon;

  /* ── Player photo node ───────────────────────────────────────────────── */
  const photoSize   = isPortrait ? 'w-[188px] h-[188px]' : 'w-[180px] h-[180px]';
  const portraitNode = (
    <div
      className={`
        rounded-full p-[5px] border-[3px] shadow-[0_0_28px_4px_rgba(234,179,8,0.35)]
        ${photoSize} ${theme.photoRing}
      `}
    >
      <BroadcastPlayerPhoto
        src={meta.photoUrl}
        name={meta.name}
        alt={meta.name}
        theme={{
          surfaceMat:    'bg-[#111820]',
          surfaceElevated: 'bg-[#19222E]',
          border:        'border-transparent',
          mutedText:     'text-[#F1F5F9]',
          subtleText:    'text-[#CBD5E1]',
        }}
        fitMode="cover"
        objectPosition="50% 18%"
        compact
        roundedClass="rounded-full"
        fallbackTextClass="text-5xl"
        className="w-full h-full border-0"
      />
    </div>
  );

  /* ── Portrait layout ─────────────────────────────────────────────────── */
  if (isPortrait) {
    return (
      <div className="w-full relative flex flex-col items-center">
        {(isSold || isUnsold) ? (
          <div className="mb-3 z-30">
            <VerdictStamp
              status={playerStatus}
              winningTeam={showLeadingTeam ? leadingTeam : null}
              liveBid={liveBid}
              theme={theme}
              compact
            />
          </div>
        ) : null}

        <div className="w-full relative pt-[96px]">
          <div className="absolute left-1/2 -translate-x-1/2 top-0 z-20">{portraitNode}</div>

          {/* Main card */}
          <div
            className={`
              relative z-10 w-full rounded-3xl border-2 shadow-2xl overflow-hidden
              px-7 pt-24 pb-6
              ${theme.surfaceBar} ${theme.goldBorder}
            `}
          >
            {/* Gold top stripe */}
            <div className="absolute top-0 inset-x-0 h-1 bg-[#EAB308]" />

            <div className="flex flex-col items-center text-center">
              <div className="flex items-center justify-center gap-3 max-w-full flex-wrap">
                {meta.isIcon ? (
                  <span className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-sm font-black uppercase tracking-wider shrink-0 ${theme.goldPill}`}>
                    <Star className="w-4 h-4 fill-current" />
                    ICON
                  </span>
                ) : null}
                <h2
                  className={`
                    font-black uppercase tracking-tight leading-tight line-clamp-2
                    ${meta.name.length > 22 ? 'text-[2.8rem]' : 'text-[3.4rem]'}
                    ${theme.headingText}
                  `}
                >
                  {meta.name}
                </h2>
              </div>

              {attributeParts.length > 0 ? (
                <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
                  {attributeParts.map((part) => (
                    <AttrPill key={part} label={part} theme={theme} />
                  ))}
                </div>
              ) : null}
            </div>

            {/* Stats row */}
            <div className={`grid grid-cols-2 divide-x border-t pt-5 mt-5 ${theme.dividerLine}`}>
              {/* Base Price */}
              <div className="pr-5 flex flex-col justify-center">
                <span className={`text-sm font-black uppercase tracking-[0.16em] ${theme.mutedText}`}>
                  Base Price
                </span>
                {showNumericBasePrice ? (
                  <CurrencyValue
                    value={meta.basePrice}
                    className={`mt-1 text-[2.6rem] font-black tracking-tight tabular-nums ${theme.headingText}`}
                  />
                ) : (
                  <span className={`mt-1 text-3xl font-black uppercase ${theme.headingText}`}>
                    Open Start
                  </span>
                )}
              </div>

              {/* Bid column */}
              <div className="pl-5 text-right flex flex-col items-end justify-center">
                <div className="flex items-center gap-2 justify-end">
                  <StatusIcon className={`w-4 h-4 ${statusPill.cls}`} />
                  <span className={`text-sm font-black uppercase tracking-[0.14em] ${theme.mutedText}`}>
                    {bidHeaderLabel}
                  </span>
                </div>
                {isUnsold ? (
                  <span className={`mt-1 text-[2.6rem] font-black uppercase ${theme.crimsonText}`}>
                    UNSOLD
                  </span>
                ) : (
                  <CurrencyValue
                    value={liveBid}
                    animateOnChange
                    className={`mt-1 text-[3.2rem] font-black leading-none tabular-nums ${theme.emeraldText}`}
                  />
                )}
              </div>
            </div>

            {/* Leading team */}
            {showLeadingTeam ? (
              <div className={`mt-5 pt-4 border-t flex items-center justify-center gap-4 ${theme.dividerLine}`}>
                <TeamCrestBadge
                  logoUrl={leadingTeam.logoUrl}
                  teamName={leadingTeam.fullName}
                  shortName={leadingTeam.shortName}
                  theme={{
                    crestBacking:    theme.crestBacking,
                    surfaceRecessed: theme.surfaceElevated,
                    border:          theme.dividerLine,
                    accentGoldText:  theme.goldAccent,
                  }}
                  sizeClass="w-12 h-12"
                  roundedClass="rounded-xl"
                />
                <div className="min-w-0">
                  <span className={`block text-xs font-black uppercase tracking-[0.16em] ${theme.goldAccent}`}>
                    {isSold ? 'Acquired By' : 'Leading Team'}
                  </span>
                  <span className="block text-2xl font-black uppercase tracking-tight text-white truncate max-w-[680px]">
                    {leadingTeam.fullName}
                  </span>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  /* ── Landscape layout ────────────────────────────────────────────────── */
  return (
    <div className="w-full relative flex flex-col items-center">
      {(isSold || isUnsold) ? (
        <div className="mb-3 z-30">
          <VerdictStamp
            status={playerStatus}
            winningTeam={showLeadingTeam ? leadingTeam : null}
            liveBid={liveBid}
            theme={theme}
          />
        </div>
      ) : null}

      <div className="w-full relative pt-[92px]">
        <div className="absolute left-1/2 -translate-x-1/2 top-0 z-20">{portraitNode}</div>

        {/* Leading team badge — top-right floating */}
        {showLeadingTeam ? (
          <div className="absolute right-0 top-[14px] z-20">
            <div
              className={`
                flex items-center gap-3.5 rounded-2xl border-2 px-4 py-2.5 shadow-2xl
                overflow-hidden
                ${theme.goldPill}
              `}
            >
              {/* gold stripe */}
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#EAB308] rounded-l-2xl" />
              <div className="pl-1">
                <TeamCrestBadge
                  logoUrl={leadingTeam.logoUrl}
                  teamName={leadingTeam.fullName}
                  shortName={leadingTeam.shortName}
                  theme={{
                    crestBacking:    theme.crestBacking,
                    surfaceRecessed: theme.surfaceElevated,
                    border:          theme.dividerLine,
                    accentGoldText:  theme.goldAccent,
                  }}
                  sizeClass="w-12 h-12"
                  roundedClass="rounded-xl"
                  textClass="text-sm"
                />
              </div>
              <div className="min-w-0 pr-1">
                <span className={`block text-xs font-black uppercase tracking-[0.16em] ${theme.goldAccent}`}>
                  {isSold ? 'Acquired By' : 'Leading Team'}
                </span>
                <span className="block text-2xl font-black uppercase tracking-tight text-white truncate max-w-[300px]">
                  {leadingTeam.fullName}
                </span>
              </div>
            </div>
          </div>
        ) : null}

        {/* Main bar */}
        <div
          className={`
            relative z-10 w-full rounded-2xl border-2 shadow-2xl overflow-hidden
            ${theme.surfaceBar} ${theme.goldBorder}
          `}
        >
          {/* Gold top stripe */}
          <div className="absolute top-0 inset-x-0 h-1 bg-[#EAB308]" />

          <div className={`grid grid-cols-12 items-center divide-x ${theme.dividerLine}`}>
            {/* Base Price */}
            <div className="col-span-3 px-7 py-5 flex flex-col justify-center">
              <span className={`text-sm font-black uppercase tracking-[0.18em] ${theme.mutedText}`}>
                Base Price
              </span>
              {showNumericBasePrice ? (
                <CurrencyValue
                  value={meta.basePrice}
                  className={`mt-1 text-[3.5rem] font-black tracking-tight tabular-nums ${theme.headingText}`}
                />
              ) : (
                <span className={`mt-1 text-[2.8rem] font-black uppercase tracking-tight ${theme.headingText}`}>
                  Open Start
                </span>
              )}
            </div>

            {/* Player name + attributes */}
            <div className="col-span-6 px-8 pt-24 pb-5 text-center flex flex-col items-center justify-center min-w-0">
              <div className="flex items-center justify-center gap-3 max-w-full flex-wrap">
                {meta.isIcon ? (
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-3 py-1 text-sm font-black uppercase tracking-wider shrink-0 ${theme.goldPill}`}
                  >
                    <Star className="w-4 h-4 fill-current" />
                    ICON
                  </span>
                ) : null}
                <h2
                  className={`
                    font-black uppercase tracking-tight leading-none truncate max-w-[760px]
                    ${meta.name.length > 24 ? 'text-[2.8rem]' : 'text-[4rem]'}
                    ${theme.headingText}
                  `}
                >
                  {meta.name}
                </h2>
              </div>

              {attributeParts.length > 0 ? (
                <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
                  {attributeParts.map((part) => (
                    <AttrPill key={part} label={part} theme={theme} />
                  ))}
                </div>
              ) : null}
            </div>

            {/* Current bid */}
            <div className="col-span-3 px-7 py-5 text-right flex flex-col items-end justify-center">
              <div className="flex items-center gap-2 justify-end">
                <StatusIcon className={`w-4 h-4 ${statusPill.cls}`} />
                <span className={`text-sm font-black uppercase tracking-[0.16em] ${theme.mutedText}`}>
                  {bidHeaderLabel}
                </span>
              </div>
              {isUnsold ? (
                <span className={`mt-1 text-4xl font-black uppercase tracking-wider ${theme.crimsonText}`}>
                  UNSOLD
                </span>
              ) : (
                <CurrencyValue
                  value={liveBid}
                  animateOnChange
                  className={`mt-1 text-[4.2rem] font-black tracking-tight leading-none tabular-nums ${theme.emeraldText}`}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
