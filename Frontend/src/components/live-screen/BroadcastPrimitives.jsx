import { useEffect, useId, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  PauseCircle,
  Radio,
  Shield,
  Star,
  User,
  WifiOff,
  XCircle
} from 'lucide-react';
import {
  DISPLAY_MODES,
  formatBroadcastCompact,
  formatBroadcastRupees
} from './liveScreenConstants';
import {
  getAdaptiveNameSizeClass,
  getInitialsLabel,
  getPlayerDisplayMeta,
  isPlaceholderPhotoUrl
} from './liveStageState';

/**
 * Subtle geometric broadcast canvas backdrop (pure inline SVG patterns & CSS gradients).
 * Zero external assets, zero blur filters, ultra-refined opacity (0.04–0.09).
 */
export function BroadcastCanvasBackdrop({
  variant = 'dots',
  theme = DISPLAY_MODES.night,
  showArenaRings = false,
  className = ''
}) {
  const uid = useId().replace(/:/g, '');
  const patternId = `broadcast-${variant}-${uid}`;
  const ink = theme.patternColor || '#F5F7FA';
  const baseOpacity = Number(theme.patternOpacity || 0.12);
  const beamPrimary = theme.beamPrimary || 'rgba(217, 155, 38, 0.09)';
  const beamSecondary = theme.beamSecondary || 'rgba(16, 185, 129, 0.08)';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 overflow-hidden z-0 ${className}`}
    >
      {variant === 'beams' ? (
        <>
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: [
                `linear-gradient(118deg, transparent 14%, ${beamPrimary} 34%, transparent 56%)`,
                `linear-gradient(242deg, transparent 16%, ${beamSecondary} 36%, transparent 58%)`,
                `radial-gradient(ellipse 68% 58% at 50% 42%, ${beamPrimary} 0%, transparent 72%)`
              ].join(', ')
            }}
          />
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id={patternId} width="28" height="28" patternUnits="userSpaceOnUse">
                <circle cx="3" cy="3" r="1.8" fill={ink} fillOpacity={Math.max(0.06, baseOpacity * 0.78)} />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${patternId})`} />
            {showArenaRings ? (
              <g fill="none" stroke={ink} strokeOpacity={Math.min(0.15, baseOpacity * 1.1)} strokeWidth="1.2">
                <circle cx="50%" cy="46%" r="18%" />
                <circle cx="50%" cy="46%" r="30%" strokeDasharray="5 6" />
                <circle cx="50%" cy="46%" r="43%" strokeOpacity={Math.max(0.05, baseOpacity * 0.7)} />
              </g>
            ) : null}
          </svg>
        </>
      ) : (
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            {variant === 'dots' ? (
              <pattern id={patternId} width="28" height="28" patternUnits="userSpaceOnUse">
                <circle cx="3" cy="3" r="2.2" fill={ink} fillOpacity={baseOpacity} />
              </pattern>
            ) : null}

            {variant === 'cubics' ? (
              <pattern id={patternId} width="48" height="56" patternUnits="userSpaceOnUse">
                <path
                  d="M24 0 L48 14 L48 42 L24 56 L0 42 L0 14 Z M24 0 L24 28 M0 14 L24 28 L48 14"
                  fill="none"
                  stroke={ink}
                  strokeOpacity={Math.min(0.16, baseOpacity * 0.95)}
                  strokeWidth="1.15"
                />
              </pattern>
            ) : null}

            {variant === 'grid' ? (
              <pattern id={patternId} width="48" height="48" patternUnits="userSpaceOnUse">
                <path
                  d="M48 0 H0 V48"
                  fill="none"
                  stroke={ink}
                  strokeOpacity={Math.min(0.14, baseOpacity * 0.85)}
                  strokeWidth="1"
                />
                <circle cx="0" cy="0" r="1.6" fill={ink} fillOpacity={Math.min(0.16, baseOpacity * 1.2)} />
              </pattern>
            ) : null}
          </defs>
          <rect width="100%" height="100%" fill={`url(#${patternId})`} />
        </svg>
      )}
    </div>
  );
}

/**
 * Adaptive Broadcast Player Photo Frame (NO background removal).
 * Automatically chooses `cover` (face-safe upper focus) for square/portrait photos
 * and `contain` inside a recessed studio mat for wide or tall ratios so faces
 * and full-body shots are never clipped or awkwardly letterboxed.
 */
export function BroadcastPlayerPhoto({
  src = '',
  name = '',
  alt,
  theme = DISPLAY_MODES.night,
  fitMode = 'auto',
  objectPosition = '50% 20%',
  compact = false,
  className = '',
  imgClassName = '',
  roundedClass = 'rounded-2xl',
  fallbackTextClass = 'text-3xl lg:text-5xl'
}) {
  const normalizedSrc = isPlaceholderPhotoUrl(src) ? '' : String(src || '').trim();
  const [imageState, setImageState] = useState({
    src: normalizedSrc,
    failed: false,
    width: 0,
    height: 0
  });

  const activeState = imageState.src === normalizedSrc
    ? imageState
    : { src: normalizedSrc, failed: false, width: 0, height: 0 };

  const hasValidDimensions = activeState.width > 0 && activeState.height > 0;
  const aspectRatio = hasValidDimensions ? activeState.width / activeState.height : 1;

  let resolvedFit = 'cover';
  if (fitMode === 'contain') {
    resolvedFit = 'contain';
  } else if (fitMode === 'cover') {
    resolvedFit = 'cover';
  } else if (hasValidDimensions && (aspectRatio > 1.28 || aspectRatio < 0.58)) {
    resolvedFit = 'contain';
  }

  const showImage = Boolean(normalizedSrc && !activeState.failed);
  const initials = getInitialsLabel(name, 'PL');
  const isCircular = roundedClass.includes('rounded-full');

  const handleLoad = (event) => {
    const img = event.currentTarget;
    setImageState({
      src: normalizedSrc,
      failed: false,
      width: img.naturalWidth || 0,
      height: img.naturalHeight || 0
    });
  };

  const handleError = () => {
    setImageState({
      src: normalizedSrc,
      failed: true,
      width: 0,
      height: 0
    });
  };

  return (
    <div
      className={`relative min-h-0 overflow-hidden border flex items-center justify-center ${roundedClass} ${theme.surfaceMat || theme.surfaceRecessed || theme.panel} ${theme.border || ''} ${className}`}
    >
      {showImage ? (
        <img
          src={normalizedSrc}
          alt={alt || name || 'Player'}
          onLoad={handleLoad}
          onError={handleError}
          className={`max-w-full max-h-full w-full h-full ${
            resolvedFit === 'contain' ? `object-contain ${compact ? 'p-0.5' : (isCircular ? 'p-3' : 'p-2')}` : 'object-cover'
          } ${imgClassName}`}
          style={resolvedFit === 'cover' ? { objectPosition } : undefined}
        />
      ) : compact ? (
        <span className={`font-black uppercase tracking-wider select-none ${fallbackTextClass} ${theme.mutedText}`}>
          {initials}
        </span>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 select-none px-4">
          <div
            className={`w-16 h-16 lg:w-20 lg:h-20 border flex items-center justify-center ${
              isCircular ? 'rounded-full' : 'rounded-2xl'
            } ${theme.surfaceElevated || theme.panel} ${theme.border || ''}`}
          >
            <span className={`font-black tracking-wider ${fallbackTextClass} ${theme.mutedText}`}>
              {initials}
            </span>
          </div>
          <span className={`inline-flex items-center gap-1.5 text-xs lg:text-sm font-bold uppercase tracking-widest ${theme.subtleText || theme.mutedText}`}>
            <User className="w-4 h-4" />
            <span>No Photo</span>
          </span>
        </div>
      )}
    </div>
  );
}

export function TeamCrestBadge({
  logoUrl = '',
  teamName = '',
  shortName = '',
  theme = DISPLAY_MODES.night,
  sizeClass = 'w-11 h-11',
  roundedClass = 'rounded-xl',
  textClass = 'text-xs',
  iconClass = 'w-4 h-4',
  fallbackMode = 'text',
  className = ''
}) {
  const normalizedLogo = String(logoUrl || '').trim();
  const [failedSrc, setFailedSrc] = useState('');
  const showLogo = Boolean(normalizedLogo && failedSrc !== normalizedLogo);
  const badgeText = shortName || getInitialsLabel(teamName, 'TM');

  return (
    <div
      className={`border flex items-center justify-center overflow-hidden shrink-0 ${sizeClass} ${roundedClass} ${
        showLogo
          ? (theme.crestBacking || 'bg-white border-[#D1D5DB]')
          : `${theme.surfaceRecessed || theme.panel} ${theme.border || ''}`
      } ${className}`}
    >
      {showLogo ? (
        <img
          src={normalizedLogo}
          alt={teamName || shortName || 'Team'}
          onError={() => setFailedSrc(normalizedLogo)}
          className="w-full h-full object-contain p-1"
        />
      ) : fallbackMode === 'crest' ? (
        <div
          className={`relative w-full h-full flex items-center justify-center ${
            roundedClass
          } ${theme.surfaceElevated || theme.panel}`}
        >
          <span
            aria-hidden="true"
            className={`absolute inset-1 border border-dashed opacity-70 ${roundedClass} ${
              theme.borderStrong || theme.border
            }`}
          />
          <Shield
            strokeWidth={1.9}
            fill="currentColor"
            fillOpacity={0.16}
            className={`relative z-10 ${iconClass} shrink-0 ${
              theme.accentGoldText || theme.headingText
            }`}
          />
        </div>
      ) : fallbackMode === 'icon' ? (
        <Shield className={`${iconClass} shrink-0 ${theme.accentGoldText || theme.mutedText}`} />
      ) : (
        <span className={`font-black uppercase tracking-wide ${textClass} ${theme.accentGoldText || theme.bidderText}`}>
          {badgeText}
        </span>
      )}
    </div>
  );
}

export function CurrencyValue({
  value = 0,
  compact = false,
  prefix = '',
  animateOnChange = false,
  className = ''
}) {
  const formatted = compact ? formatBroadcastCompact(value) : formatBroadcastRupees(value);
  const prevValueRef = useRef(value);
  const [isPulsing, setIsPulsing] = useState(false);

  useEffect(() => {
    if (!animateOnChange) {
      prevValueRef.current = value;
      return undefined;
    }
    if (prevValueRef.current === value) return undefined;
    prevValueRef.current = value;
    const startTimer = setTimeout(() => setIsPulsing(true), 0);
    const stopTimer = setTimeout(() => setIsPulsing(false), 360);
    return () => {
      clearTimeout(startTimer);
      clearTimeout(stopTimer);
    };
  }, [value, animateOnChange]);

  return (
    <span
      className={`inline-block tabular-nums transition-transform duration-300 ease-out ${
        animateOnChange && isPulsing ? 'scale-[1.03]' : 'scale-100'
      } ${className}`}
    >
      {prefix ? `${prefix}${formatted}` : formatted}
    </span>
  );
}

export function LeadingTeamPanel({
  leadingTeam = null,
  isAwaitingTeam = false,
  theme = DISPLAY_MODES.night,
  compact = false,
  emptyLabel = 'Open for Opening Call',
  className = ''
}) {
  if (isAwaitingTeam) {
    return null;
  }

  if (!leadingTeam) {
    return (
      <div className={`flex items-center gap-3 py-1 min-w-0 ${className}`}>
        <span className="w-1 h-5 rounded-full bg-[#D99B26]/70 shrink-0" />
        <span className={`text-xs lg:text-sm font-extrabold uppercase tracking-[0.2em] ${theme.mutedText}`}>
          {emptyLabel}
        </span>
      </div>
    );
  }

  const teamNameSizeClass = getAdaptiveNameSizeClass(leadingTeam.fullName, 'leadingTeam', { compact });

  return (
    <div
      className={`flex items-center justify-between gap-2 lg:gap-3 2xl:gap-4 min-w-0 border-l-4 border-[#D99B26] pl-2.5 lg:pl-3.5 py-0.5 ${className}`}
    >
      <div className="flex items-center gap-2 lg:gap-3 min-w-0 flex-1 overflow-hidden">
        <TeamCrestBadge
          logoUrl={leadingTeam.logoUrl}
          teamName={leadingTeam.fullName}
          shortName={leadingTeam.shortName}
          theme={theme}
          fallbackMode="icon"
          sizeClass={compact ? 'hidden lg:flex w-10 h-10 xl:w-11 xl:h-11 2xl:w-12 2xl:h-12' : 'w-11 h-11 lg:w-14 lg:h-14 2xl:w-16 2xl:h-16'}
          roundedClass="rounded-xl"
          iconClass={compact ? 'w-4 h-4 lg:w-5 lg:h-5' : 'w-6 h-6'}
        />
        <div className="min-w-0 flex-1 overflow-hidden">
          <div className="flex items-center gap-1 min-w-0 overflow-hidden">
            <span className={`text-[10px] xl:text-[11px] 2xl:text-xs font-extrabold uppercase tracking-wider truncate ${theme.mutedText}`}>
              Leading
            </span>
            {leadingTeam.shortName ? (
              <span className={`text-[10px] xl:text-[11px] 2xl:text-xs font-black uppercase tracking-wider shrink-0 ${theme.accentGoldText || theme.bidderText}`}>
                • {leadingTeam.shortName}
              </span>
            ) : null}
          </div>
          <p
            className={`font-black !leading-[1.15] line-clamp-2 break-words ${teamNameSizeClass} ${theme.bidderText}`}
          >
            {leadingTeam.fullName}
          </p>
        </div>
      </div>

      {(leadingTeam.remainingPurse !== null || leadingTeam.squadCount !== null) ? (
        <div className={`shrink-0 text-right border-l pl-2 lg:pl-3.5 2xl:pl-5 space-y-0.5 whitespace-nowrap ${theme.dividerLine || theme.border || ''}`}>
          {leadingTeam.remainingPurse !== null ? (
            <div>
              <span className={`block text-[10px] xl:text-[11px] 2xl:text-xs font-extrabold uppercase tracking-wider ${theme.mutedText}`}>
                Purse Left
              </span>
              <CurrencyValue
                value={leadingTeam.remainingPurse}
                compact
                className={`text-sm sm:text-base lg:text-lg 2xl:text-xl font-black ${theme.accentEmeraldText || theme.bidText}`}
              />
            </div>
          ) : null}
          {leadingTeam.squadCount !== null ? (
            <div className={`text-[11px] lg:text-xs 2xl:text-sm font-bold tabular-nums ${theme.bodyText || theme.mutedText}`}>
              Squad {leadingTeam.squadCount}/{leadingTeam.minSquad}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

const isTeamLeadingMatch = (team, leadingTeam) => {
  if (!team || !leadingTeam) return false;
  const teamFull = String(team.teamName || '').trim().toLowerCase();
  const teamShort = String(team.shortName || '').trim().toLowerCase();
  const leadFull = String(leadingTeam.fullName || '').trim().toLowerCase();
  const leadShort = String(leadingTeam.shortName || '').trim().toLowerCase();
  if (leadFull && teamFull && leadFull === teamFull) return true;
  if (leadShort && teamShort && leadShort === teamShort) return true;
  return false;
};

const MAX_SINGLE_ROW_TEAMS = 6;

/**
 * Crisp single-line bottom broadcast purse ticker.
 * Never wraps onto multiple rows; pins any active leading team in gold and
 * cleanly cycles remaining franchises across single-row horizontal windows when > 6 teams.
 */
export function BottomTeamsPurseStrip({
  teams = [],
  leadingTeam = null,
  isAwaitingTeam = false,
  breakSnapshot = null,
  tournament = null,
  theme = DISPLAY_MODES.night,
  className = ''
}) {
  const list = Array.isArray(teams) ? teams : [];
  const activeLeader = isAwaitingTeam ? null : leadingTeam;
  const pinnedTeam = activeLeader
    ? list.find((team) => isTeamLeadingMatch(team, activeLeader)) || null
    : null;
  const cyclingPool = pinnedTeam
    ? list.filter((team) => team !== pinnedTeam)
    : list;

  const windowSize = pinnedTeam ? MAX_SINGLE_ROW_TEAMS - 1 : MAX_SINGLE_ROW_TEAMS;
  const needsCycle = list.length > MAX_SINGLE_ROW_TEAMS && cyclingPool.length > windowSize;
  const totalPages = needsCycle ? Math.ceil(cyclingPool.length / windowSize) : 1;

  const [pageIdx, setPageIdx] = useState(0);

  useEffect(() => {
    if (!needsCycle) return undefined;
    const timer = setInterval(() => {
      setPageIdx((prev) => (prev + 1) % totalPages);
    }, 4500);
    return () => clearInterval(timer);
  }, [needsCycle, totalPages]);

  if (list.length === 0) return null;

  const safePage = needsCycle ? pageIdx % totalPages : 0;
  const start = safePage * windowSize;
  const slicedCycle = needsCycle
    ? cyclingPool.slice(start, start + windowSize)
    : cyclingPool;
  const visibleTeams = pinnedTeam ? [pinnedTeam, ...slicedCycle] : slicedCycle;

  const squadsByTeam = breakSnapshot?.squadsByTeam || {};
  const minSquad = Number(tournament?.minPlayersPerTeam || 15);
  const slotCount = needsCycle
    ? MAX_SINGLE_ROW_TEAMS
    : Math.max(1, visibleTeams.length);

  return (
    <div
      className={`rounded-xl border px-3 lg:px-4 py-1.5 flex items-center flex-nowrap gap-2.5 lg:gap-3 min-w-0 shrink-0 overflow-hidden ${theme.surface} ${theme.border} ${className}`}
    >
      <div className={`hidden sm:flex items-center gap-2 border-r pr-3 shrink-0 whitespace-nowrap ${theme.dividerLine || theme.border}`}>
        <span className={`text-xs 2xl:text-sm font-black uppercase tracking-[0.18em] ${theme.accentGoldText || theme.mutedText}`}>
          Purses
        </span>
        {totalPages > 1 ? (
          <span className={`text-xs font-extrabold tabular-nums ${theme.subtleText || theme.mutedText}`}>
            {safePage + 1}/{totalPages}
          </span>
        ) : null}
      </div>

      <div
        className={`flex-1 min-w-0 grid items-center divide-x ${theme.divider || ''}`}
        style={{ gridTemplateColumns: `repeat(${slotCount}, minmax(0, 1fr))` }}
      >
        {visibleTeams.map((team) => {
          const teamIdStr = team?._id ? String(team._id) : '';
          const squadList = (teamIdStr && squadsByTeam[teamIdStr]) || squadsByTeam[team.teamName] || [];
          const boughtCount = Math.max(Number(team.squadCount || 0), squadList.length);
          const isLeading = isTeamLeadingMatch(team, activeLeader);
          const shortLabel = team.shortName || getInitialsLabel(team.teamName, 'TM');

          return (
            <div
              key={team._id || team.teamName}
              className={`px-1.5 xl:px-2.5 py-1 flex items-center justify-between gap-1.5 xl:gap-2 min-w-0 overflow-hidden transition-colors ${
                isLeading ? 'border-b-2 border-[#D99B26]' : ''
              }`}
            >
              <div className="flex items-center gap-1.5 xl:gap-2 min-w-0 flex-1 overflow-hidden">
                <TeamCrestBadge
                  logoUrl={team.logoUrl || team.logo}
                  teamName={team.teamName}
                  shortName={shortLabel}
                  theme={theme}
                  fallbackMode="icon"
                  sizeClass="w-6 h-6 2xl:w-7 2xl:h-7"
                  roundedClass="rounded-md"
                  iconClass="w-3.5 h-3.5"
                  className="hidden xl:flex"
                />
                <div className="min-w-0 leading-tight">
                  <span
                    className={`block font-black uppercase truncate text-xs xl:text-sm 2xl:text-base leading-tight ${
                      isLeading ? theme.bidderText : theme.headingText
                    }`}
                  >
                    {shortLabel}
                  </span>
                  <span className={`block text-[11px] 2xl:text-xs font-bold tabular-nums leading-tight ${theme.mutedText}`}>
                    {boughtCount}/{minSquad}
                  </span>
                </div>
              </div>

              <CurrencyValue
                value={team.remainingPurse || 0}
                compact
                className={`font-black shrink-0 text-xs xl:text-sm 2xl:text-base leading-none ${
                  isLeading ? theme.bidderText : theme.bidText
                }`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

const STATUS_ICON_MAP = {
  live: Radio,
  standby: Clock,
  paused: PauseCircle,
  offline: WifiOff,
  break: Clock,
  sold: CheckCircle2,
  unsold: XCircle,
  icon: Award,
  reconnecting: WifiOff
};

export function BroadcastStatusBadge({
  variant = 'live',
  label,
  theme = DISPLAY_MODES.night,
  pulseDot = false,
  className = ''
}) {
  const Icon = STATUS_ICON_MAP[variant] || Radio;

  let toneClass = theme.accentNeutralBadge || theme.panel;
  if (variant === 'live' || variant === 'offline') {
    toneClass = theme.accentRoseBadge || theme.strongPanel;
  } else if (variant === 'sold') {
    toneClass = theme.accentEmeraldBadge || theme.strongPanel;
  } else if (variant === 'unsold') {
    toneClass = theme.accentRoseBadge || theme.panel;
  } else if (variant === 'break' || variant === 'paused' || variant === 'icon' || variant === 'reconnecting') {
    toneClass = theme.accentGoldBadge || theme.strongPanel;
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs lg:text-sm font-black uppercase tracking-wider shrink-0 ${toneClass} ${className}`}
    >
      {pulseDot ? (
        <span className={`w-2 h-2 rounded-full animate-pulse shrink-0 ${theme.liveDot || 'bg-rose-500'}`} />
      ) : (
        <Icon className="w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0" />
      )}
      <span>{label}</span>
    </span>
  );
}

export function PlayerAttributePills({
  player,
  theme = DISPLAY_MODES.night,
  size = 'md',
  variant = 'inline',
  showRole = true,
  showCategory = true,
  showAge = true,
  showCity = true,
  showIcon = true,
  className = ''
}) {
  const meta = getPlayerDisplayMeta(player);
  const textSize =
    size === 'lg'
      ? 'text-sm sm:text-base lg:text-lg xl:text-xl 2xl:text-[1.45rem]'
      : 'text-xs sm:text-sm lg:text-base xl:text-[1.05rem] 2xl:text-lg';
  const iconSize = size === 'lg' ? 'w-4 h-4 lg:w-5 lg:h-5' : 'w-3.5 h-3.5 lg:w-4 lg:h-4';

  const segments = [];
  if (showRole && meta.role) segments.push({ key: 'role', text: meta.role, emphasis: true });
  if (showCategory && meta.category) segments.push({ key: 'category', text: meta.category, emphasis: false });
  if (showAge && meta.age) segments.push({ key: 'age', text: meta.age.label, tabular: true });
  if (showCity && meta.city) segments.push({ key: 'city', text: meta.city, emphasis: false });

  if (variant === 'inline') {
    const showIconPrefix = Boolean(showIcon && meta.isIcon);
    const isCenteredMobile = className.includes('justify-center');
    const outerClipClass = isCenteredMobile ? 'max-w-full md:overflow-hidden' : 'max-w-full overflow-hidden';
    const innerFlexClass = isCenteredMobile
      ? `flex flex-wrap items-center gap-y-1 gap-x-2.5 md:gap-x-0 md:-ml-[18px] font-bold ${textSize} ${className}`
      : `flex flex-wrap items-center gap-y-1 -ml-[18px] font-bold ${textSize} ${className}`;
    const firstItemPadClass = isCenteredMobile ? 'md:pl-[18px]' : 'pl-[18px]';
    const sepClass = isCenteredMobile
      ? `hidden md:inline-block w-[18px] text-center font-light select-none shrink-0 ${theme.subtleText || theme.mutedText}`
      : `inline-block w-[18px] text-center font-light select-none shrink-0 ${theme.subtleText || theme.mutedText}`;

    return (
      <div className={outerClipClass}>
        <div className={innerFlexClass}>
          {showIconPrefix ? (
            <div className={`inline-flex items-center gap-1.5 ${firstItemPadClass} font-black uppercase tracking-wider ${theme.accentGoldText || theme.bidderText}`}>
              <Star className={`${iconSize} fill-current shrink-0`} />
              <span>ICON</span>
            </div>
          ) : null}

          {segments.map((seg, idx) => {
            const isFirst = !showIconPrefix && idx === 0;
            return (
              <div
                key={seg.key}
                className={`inline-flex items-center ${isFirst ? firstItemPadClass : ''}`}
              >
                {!isFirst ? (
                  <span aria-hidden="true" className={sepClass}>
                    |
                  </span>
                ) : null}
                <span
                  className={`${seg.tabular ? 'tabular-nums' : ''} ${
                    seg.emphasis ? (theme.headingText || theme.bodyText) : (theme.bodyText || theme.mutedText)
                  }`}
                >
                  {seg.text}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 font-bold ${textSize} ${className}`}>
      {segments.map((seg) => (
        <span key={seg.key} className={theme.bodyText || theme.mutedText}>
          {seg.text}
        </span>
      ))}
    </div>
  );
}
