import {
  BroadcastCanvasBackdrop,
  BroadcastPlayerPhoto,
  BroadcastStatusBadge,
  CurrencyValue,
  LeadingTeamPanel,
  PlayerAttributePills,
  TeamCrestBadge
} from '../BroadcastPrimitives';
import { getPhotoSizeScale } from '../liveScreenConstants';
import { getInitialsLabel, getPlayerDisplayMeta } from '../liveStageState';

const matchesLeadingTeam = (team, leadingTeam) => {
  if (!team || !leadingTeam) return false;
  const full = String(team.teamName || '').trim().toLowerCase();
  const short = String(team.shortName || '').trim().toLowerCase();
  const leadFull = String(leadingTeam.fullName || '').trim().toLowerCase();
  const leadShort = String(leadingTeam.shortName || '').trim().toLowerCase();
  if (leadFull && full && leadFull === full) return true;
  if (leadShort && short && leadShort === short) return true;
  return false;
};

function ArenaTeamMedallion({ team, isLeading, sideCount, theme }) {
  const shortLabel = team.shortName || getInitialsLabel(team.teamName, 'TM');
  const isDense = sideCount > 5;
  const sizeClass = sideCount <= 3
    ? 'w-14 h-14 lg:w-16 lg:h-16 xl:w-[4.5rem] xl:h-[4.5rem]'
    : isDense
      ? 'w-11 h-11 lg:w-12 lg:h-12'
      : 'w-12 h-12 lg:w-14 lg:h-14';

  return (
    <div className="flex flex-col items-center text-center gap-1.5 min-w-0">
      <div
        className={`relative rounded-full p-1 transition-all ${
          isLeading
            ? `border-2 ${theme.leaderSurface || theme.strongPanel} ${theme.accentGoldRing || ''}`
            : `border ${theme.surface} ${theme.border}`
        }`}
      >
        <TeamCrestBadge
          logoUrl={team.logoUrl || team.logo}
          teamName={team.teamName}
          shortName={shortLabel}
          theme={theme}
          fallbackMode="crest"
          sizeClass={sizeClass}
          roundedClass="rounded-full"
          iconClass={isDense ? 'w-6 h-6 lg:w-7 lg:h-7' : 'w-7 h-7 lg:w-8 lg:h-8'}
          className="border-0"
        />
        {isLeading ? (
          <span
            className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider whitespace-nowrap shadow-sm ${
              theme.accentGoldPillSolid || theme.accentGoldBadge
            }`}
          >
            Leading
          </span>
        ) : null}
      </div>

      <div className="min-w-0 leading-tight">
        <span
          className={`block font-black uppercase tracking-wide truncate ${
            isDense ? 'text-xs lg:text-sm' : 'text-sm lg:text-base'
          } ${isLeading ? theme.bidderText : theme.headingText}`}
        >
          {shortLabel}
        </span>
        <CurrencyValue
          value={team.remainingPurse || 0}
          compact
          className={`block font-bold ${
            isDense ? 'text-[11px] lg:text-xs' : 'text-xs lg:text-sm'
          } ${isLeading ? theme.accentGoldText : theme.mutedText}`}
        />
      </div>
    </div>
  );
}

/**
 * 3. SPOTLIGHT (Circular Round Arena):
 * Keeps internal layout key `'spotlight'` intact while displaying enlarged circular
 * team medallions around a center circular hero and an open-canvas 3-part lower
 * scoreboard with generous width for Current Highest Bid and box-free Leading Team.
 * Omits the bottom purse ticker so franchises are never rendered twice on one screen.
 */
export default function SpotlightStageLayout({
  currentPlayer,
  liveBid = 0,
  isAwaitingTeam = false,
  photoSize = 'medium',
  theme,
  stageState,
  leadingTeam,
  teams = []
}) {
  const photoScale = getPhotoSizeScale(photoSize);
  const meta = getPlayerDisplayMeta(currentPlayer);

  const bidLabel = isAwaitingTeam ? 'Current Bid' : 'Current Highest Bid';
  const showNumericBasePrice = meta.basePrice > 0 || stageState.hasBidActivity;

  const teamList = Array.isArray(teams) ? teams : [];
  const half = Math.ceil(teamList.length / 2);
  const leftTeams = teamList.slice(0, half);
  const rightTeams = teamList.slice(half);
  const maxSideCount = Math.max(leftTeams.length, rightTeams.length, 1);

  const flankGridClass = maxSideCount <= 3
    ? 'grid-cols-3'
    : maxSideCount <= 6
      ? 'grid-cols-3'
      : 'grid-cols-4';

  const activeLeader = isAwaitingTeam ? null : leadingTeam;

  return (
    <div className="relative h-full w-full flex flex-col justify-between gap-3 min-h-0 overflow-hidden">
      <BroadcastCanvasBackdrop variant="beams" showArenaRings theme={theme} />

      {/* Circular Round Arena Centerpiece */}
      <div className="relative z-10 flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 items-center gap-4 px-2 lg:px-5 pt-1">
        {/* Left Arena Flank: Circular Franchise Medallions */}
        <div className={`${photoScale.spotlightGrid.left} flex items-center justify-center min-h-0`}>
          {leftTeams.length > 0 ? (
            <div className={`w-full grid gap-3 lg:gap-4 items-center justify-items-center ${flankGridClass}`}>
              {leftTeams.map((team) => (
                <ArenaTeamMedallion
                  key={team._id || team.teamName}
                  team={team}
                  isLeading={matchesLeadingTeam(team, activeLeader)}
                  sideCount={maxSideCount}
                  theme={theme}
                />
              ))}
            </div>
          ) : null}
        </div>

        {/* Center Hero: Circular Player Portrait inside Architectural Ring */}
        <div className={`${photoScale.spotlightGrid.center} flex flex-col items-center justify-center gap-2 min-h-0`}>
          {stageState.isBiddingPausedMidBid ? (
            <BroadcastStatusBadge
              variant="paused"
              label="PAUSED"
              theme={theme}
            />
          ) : null}

          <div
            className={`rounded-full p-2 lg:p-2.5 border transition-colors ${
              stageState.shouldShowLeadingTeam
                ? (theme.accentGoldRing || theme.borderStrong)
                : (theme.borderStrong || theme.border)
            }`}
          >
            <BroadcastPlayerPhoto
              src={meta.photoUrl}
              name={meta.name}
              alt={meta.name}
              theme={theme}
              fitMode="auto"
              objectPosition="50% 18%"
              roundedClass="rounded-full"
              fallbackTextClass="text-4xl lg:text-6xl"
              className={`shadow-2xl ${photoScale.arenaCircleClass}`}
            />
          </div>
        </div>

        {/* Right Arena Flank: Circular Franchise Medallions */}
        <div className={`${photoScale.spotlightGrid.right} flex items-center justify-center min-h-0`}>
          {rightTeams.length > 0 ? (
            <div className={`w-full grid gap-3 lg:gap-4 items-center justify-items-center ${flankGridClass}`}>
              {rightTeams.map((team) => (
                <ArenaTeamMedallion
                  key={team._id || team.teamName}
                  team={team}
                  isLeading={matchesLeadingTeam(team, activeLeader)}
                  sideCount={maxSideCount}
                  theme={theme}
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Lower Open-Canvas 3-Part Scoreboard (Generous Right Col Prevents Overlap) */}
      <div
        className={`relative z-10 shrink-0 border-t pt-3.5 pb-1 px-2 lg:px-5 grid grid-cols-1 lg:grid-cols-12 items-center gap-4 lg:gap-5 ${theme.dividerLine || theme.border}`}
      >
        {/* Left: Open Base Price */}
        <div className={`lg:col-span-2 min-w-0 text-center lg:text-left lg:border-r lg:pr-4 ${theme.dividerLine || theme.border}`}>
          <span className={`block text-[10px] lg:text-[11px] font-extrabold uppercase tracking-[0.2em] ${theme.mutedText}`}>
            Base Price
          </span>
          {showNumericBasePrice ? (
            <CurrencyValue
              value={meta.basePrice}
              className={`mt-0.5 text-2xl sm:text-3xl font-black tracking-tight ${theme.headingText}`}
            />
          ) : (
            <span className={`mt-0.5 block text-2xl sm:text-3xl font-black tracking-tight ${theme.headingText}`}>
              Open Start
            </span>
          )}
        </div>

        {/* Center: Borderless Player Name + Inline Metadata */}
        <div className="lg:col-span-4 min-w-0 text-center lg:text-left">
          <h1 className={`text-3xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight leading-[1.02] break-words ${theme.headingText}`}>
            {meta.name}
          </h1>
          <PlayerAttributePills
            player={currentPlayer}
            theme={theme}
            variant="inline"
            size="md"
            className="justify-center lg:justify-start mt-1"
          />
        </div>

        {/* Right: Generous Bid & Box-Free Leading Team Section */}
        <div className={`lg:col-span-6 min-w-0 lg:border-l lg:pl-5 flex flex-col sm:flex-row items-center justify-between gap-4 lg:gap-6 ${theme.dividerLine || theme.border}`}>
          <div className={`${isAwaitingTeam ? 'flex-1 text-center lg:text-right' : 'shrink-0'}`}>
            <span className={`block text-[10px] lg:text-[11px] font-extrabold uppercase tracking-[0.2em] ${theme.mutedText}`}>
              {bidLabel}
            </span>
            <CurrencyValue
              value={liveBid}
              animateOnChange
              className={`mt-0.5 text-4xl lg:text-5xl xl:text-6xl font-black tracking-tight leading-none ${theme.bidText}`}
            />
            <div className={`mt-1.5 h-1 w-20 rounded-full bg-[#10B981] ${isAwaitingTeam ? 'mx-auto lg:ml-auto lg:mr-0' : ''}`} />
          </div>

          <LeadingTeamPanel
            leadingTeam={leadingTeam}
            isAwaitingTeam={isAwaitingTeam}
            theme={theme}
            compact
            emptyLabel="Open for Opening Bid"
            className="w-full sm:flex-1 min-w-0"
          />
        </div>
      </div>
    </div>
  );
}
