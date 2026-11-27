import { Award, CheckCircle2, Gavel, PauseCircle, Radio, Star, XCircle } from 'lucide-react';
import {
  BroadcastPlayerPhoto,
  CurrencyValue,
  TeamCrestBadge
} from '../live-screen/BroadcastPrimitives';
import { getPlayerDisplayMeta } from '../live-screen/liveStageState';

function VerdictStamp({ status, winningTeam, liveBid, theme }) {
  if (status === 'sold') {
    return (
      <div className={`inline-flex items-center gap-4 rounded-2xl border-2 px-6 py-2.5 shadow-2xl animate-stamp-sold ${theme.emeraldPill}`}>
        <CheckCircle2 className="w-7 h-7 shrink-0" />
        <span className="text-3xl font-black uppercase tracking-[0.14em] leading-none">SOLD</span>
        {winningTeam ? (
          <span className="text-lg font-black uppercase tracking-wider text-white border-l border-emerald-400/40 pl-4">
            TO {winningTeam.fullName}
          </span>
        ) : null}
        <CurrencyValue
          value={liveBid}
          className="text-2xl font-black text-[#F7C96E] border-l border-emerald-400/40 pl-4"
        />
      </div>
    );
  }

  if (status === 'unsold') {
    return (
      <div className={`inline-flex items-center gap-3 rounded-2xl border-2 px-6 py-2.5 shadow-2xl animate-stamp-unsold ${theme.crimsonPill}`}>
        <XCircle className="w-7 h-7 shrink-0" />
        <span className="text-2xl font-black uppercase tracking-[0.16em] leading-none">
          REMAINED UNSOLD
        </span>
      </div>
    );
  }

  return null;
}

/**
 * Theme 1 ("Stage Broadcast") lower-third overlay:
 * - Centered circular portrait rising cleanly above the 3-segment lower-third bar
 * - Floating leading team badge above the right bid block (strictly hidden on Common BID / unsold)
 * - Strictly renders only existing safe player fields (zero serial/lot number, zero fake hand tags)
 */
export default function BroadcastLowerThird({
  currentPlayer,
  liveBid = 0,
  isAwaitingTeam = false,
  playerStatus = 'bidding',
  stageState,
  leadingTeam = null,
  tournament,
  theme
}) {
  if (!currentPlayer || stageState?.shouldShowStandby) {
    const label = stageState?.isOperatorOffline
      ? 'OPERATOR OFFLINE'
      : stageState?.isOrganizerPausedPreBid
        ? 'AUCTION PAUSED'
        : 'AUCTION STANDBY';

    return (
      <div className="w-full flex justify-center">
        <div className={`inline-flex items-center gap-4 rounded-2xl border px-7 py-3.5 shadow-2xl ${theme.surfaceBar}`}>
          <span className={`w-2.5 h-2.5 rounded-full ${stageState?.isOrganizerPausedPreBid ? 'bg-[#E5A93C]' : 'bg-[#10B981]'}`} />
          <span className={`text-lg font-black uppercase tracking-[0.2em] ${theme.goldAccent}`}>
            {label}
          </span>
          <span className={`text-base font-bold border-l pl-4 ${theme.dividerLine} ${theme.bodyText}`}>
            {tournament?.name || 'Waiting for next player on stage'}
          </span>
        </div>
      </div>
    );
  }

  const meta = getPlayerDisplayMeta(currentPlayer);
  const showLeadingTeam = Boolean(stageState?.shouldShowLeadingTeam && leadingTeam && !isAwaitingTeam && playerStatus !== 'unsold');
  const isSold = playerStatus === 'sold';
  const isUnsold = playerStatus === 'unsold';
  const isPausedMidBid = Boolean(stageState?.isBiddingPausedMidBid);
  const showNumericBasePrice = meta.basePrice > 0 || stageState?.hasBidActivity;

  const attributeParts = [
    meta.role,
    meta.category,
    meta.age ? meta.age.label : '',
    meta.city
  ].filter(Boolean);

  const bidHeaderLabel = isSold
    ? 'FINAL HAMMER'
    : isUnsold
      ? 'FINAL STATUS'
      : isAwaitingTeam
        ? 'CURRENT BID'
        : 'CURRENT HIGHEST BID';

  const statusPill = isSold
    ? { icon: Gavel, label: 'SOLD', cls: theme.emeraldText }
    : isUnsold
      ? { icon: XCircle, label: 'UNSOLD', cls: theme.crimsonText }
      : isPausedMidBid
        ? { icon: PauseCircle, label: 'PAUSED', cls: theme.goldAccent }
        : stageState?.isIntroStage
          ? { icon: Award, label: 'ON STAGE', cls: theme.goldAccent }
          : { icon: Radio, label: 'LIVE BIDDING', cls: theme.emeraldText };

  const StatusIcon = statusPill.icon;

  return (
    <div className="w-full relative flex flex-col items-center">
      {/* Verdict Stamp Banner above bar on SOLD / UNSOLD */}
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

      {/* Main Lower-Third Anchor Area */}
      <div className="w-full relative pt-[96px]">
        {/* Centered Circular Portrait Rising Above Lower-Third */}
        <div className="absolute left-1/2 -translate-x-1/2 top-0 z-20">
          <div className={`w-[176px] h-[176px] rounded-full p-1.5 border-[3px] shadow-2xl ${theme.photoRing}`}>
            <BroadcastPlayerPhoto
              src={meta.photoUrl}
              name={meta.name}
              alt={meta.name}
              theme={{
                surfaceMat: 'bg-[#0F1624]',
                surfaceElevated: 'bg-[#172033]',
                border: 'border-transparent',
                mutedText: 'text-[#CBD5E1]',
                subtleText: 'text-[#94A3B8]'
              }}
              fitMode="cover"
              objectPosition="50% 18%"
              compact
              roundedClass="rounded-full"
              fallbackTextClass="text-5xl"
              className="w-full h-full border-0"
            />
          </div>
        </div>

        {/* Floating Leading Team Pill Above Right Bid Block (Suppressed on Common BID / Unsold) */}
        {showLeadingTeam ? (
          <div className="absolute right-0 top-[26px] z-20">
            <div className={`flex items-center gap-3.5 rounded-2xl border px-4 py-2 shadow-2xl ${theme.goldPill}`}>
              <TeamCrestBadge
                logoUrl={leadingTeam.logoUrl}
                teamName={leadingTeam.fullName}
                shortName={leadingTeam.shortName}
                theme={{
                  crestBacking: theme.crestBacking,
                  surfaceRecessed: theme.surfaceElevated,
                  border: theme.dividerLine,
                  accentGoldText: theme.goldAccent
                }}
                sizeClass="w-11 h-11"
                roundedClass="rounded-xl"
                textClass="text-xs"
              />
              <div className="min-w-0 pr-1">
                <span className="block text-[11px] font-black uppercase tracking-[0.16em] text-[#E5A93C]">
                  {isSold ? 'Acquired By' : 'Leading Team'}
                </span>
                <span className="block text-xl font-black uppercase tracking-tight text-white truncate max-w-[290px]">
                  {leadingTeam.fullName}
                </span>
              </div>
            </div>
          </div>
        ) : null}

        {/* 3-Segment Full-Width Lower-Third Bar */}
        <div className={`relative z-10 w-full rounded-2xl border-2 shadow-2xl overflow-hidden ${theme.surfaceBar} ${theme.goldBorder}`}>
          <div className={`grid grid-cols-12 items-center divide-x ${theme.dividerLine}`}>
            {/* Left Segment: Base Price */}
            <div className="col-span-3 px-7 py-5 flex flex-col justify-center">
              <span className={`text-xs font-black uppercase tracking-[0.2em] ${theme.mutedText}`}>
                Base Price
              </span>
              {showNumericBasePrice ? (
                <CurrencyValue
                  value={meta.basePrice}
                  className={`mt-1 text-4xl font-black tracking-tight ${theme.headingText}`}
                />
              ) : (
                <span className={`mt-1 text-3xl font-black uppercase tracking-tight ${theme.headingText}`}>
                  Open Start
                </span>
              )}
            </div>

            {/* Center Segment: Safe Player Identity & Attributes (pt clears circular portrait) */}
            <div className="col-span-6 px-8 pt-20 pb-5 text-center flex flex-col items-center justify-center min-w-0">
              <div className="flex items-center justify-center gap-2.5 max-w-full">
                {meta.isIcon ? (
                  <span className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-xs font-black uppercase tracking-wider shrink-0 ${theme.goldPill}`}>
                    <Star className="w-3.5 h-3.5 fill-current" />
                    ICON
                  </span>
                ) : null}
                <h2 className={`font-black uppercase tracking-tight leading-none truncate max-w-[740px] ${
                  meta.name.length > 26 ? 'text-3xl' : 'text-[2.6rem]'
                } ${theme.headingText}`}>
                  {meta.name}
                </h2>
              </div>

              {attributeParts.length > 0 ? (
                <p className={`mt-2 text-lg font-bold tracking-wide truncate max-w-full ${theme.bodyText}`}>
                  {attributeParts.join('  •  ')}
                </p>
              ) : null}
            </div>

            {/* Right Segment: Current Bid */}
            <div className="col-span-3 px-7 py-5 text-right flex flex-col items-end justify-center">
              <div className="flex items-center gap-2">
                <StatusIcon className={`w-4 h-4 ${statusPill.cls}`} />
                <span className={`text-xs font-black uppercase tracking-[0.18em] ${theme.mutedText}`}>
                  {bidHeaderLabel}
                </span>
              </div>
              {isUnsold ? (
                <span className={`mt-1 text-3xl font-black uppercase tracking-wider ${theme.crimsonText}`}>
                  UNSOLD
                </span>
              ) : (
                <CurrencyValue
                  value={liveBid}
                  animateOnChange
                  className={`mt-1 text-5xl font-black tracking-tight leading-none ${
                    isSold ? theme.emeraldText : theme.emeraldText
                  }`}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
