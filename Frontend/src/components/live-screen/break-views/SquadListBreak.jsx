import { Shield, Star, Users } from 'lucide-react';
import {
  BroadcastCanvasBackdrop,
  BroadcastPlayerPhoto,
  CurrencyValue,
  TeamCrestBadge
} from '../BroadcastPrimitives';
import { getDisplayTheme } from '../liveScreenConstants';
import {
  computeSingleSectionDensity,
  getPlayerDisplayMeta,
  isIconPlayer
} from '../liveStageState';

const normalizeRoleBucket = (role = '') => {
  const lower = String(role || '').trim().toLowerCase();
  if (!lower) return 'Other';
  if (lower.includes('wicket') || lower === 'wk' || lower.includes('keep')) return 'WK';
  if (lower.includes('all')) return 'AR';
  if (lower.includes('bat')) return 'Bat';
  if (lower.includes('bowl')) return 'Bowl';
  return role;
};

/**
 * Break View 2: Team Squad Roster (`squad-list`).
 * Renders ALL acquired players (including pre-assigned Icon players tagged with ICON)
 * inside ONE single unified auto-adjustable roster section via `computeSingleSectionDensity`.
 * Never silently slices/truncates at 16 players.
 */
export default function SquadListBreak({
  displayMode = 'night',
  modeTheme,
  teams = [],
  squadsByTeam = {},
  selectedSquadTeam = '',
  resolveTeam,
  tournament = null
}) {
  const theme = modeTheme || getDisplayTheme(displayMode);
  const teamList = Array.isArray(teams) ? teams : [];
  const currentTeamObj = (typeof resolveTeam === 'function' ? resolveTeam(selectedSquadTeam) : null) || teamList[0] || null;
  const activeTeamName = currentTeamObj?.teamName || '';

  if (!currentTeamObj || !activeTeamName) {
    return (
      <div className="relative h-full w-full flex items-center justify-center min-h-0 overflow-hidden">
        <BroadcastCanvasBackdrop variant="dots" theme={theme} />
        <div
          className={`relative z-10 rounded-2xl border p-8 flex flex-col items-center gap-3 text-center ${theme.surface} ${theme.border}`}
        >
          <Shield className={`w-10 h-10 ${theme.mutedText}`} />
          <p className={`text-base lg:text-lg font-bold ${theme.mutedText}`}>
            No team squad data available.
          </p>
        </div>
      </div>
    );
  }

  const teamIdStr = currentTeamObj._id ? String(currentTeamObj._id) : '';
  const teamSquadPlayers = (teamIdStr && squadsByTeam[teamIdStr]) || squadsByTeam[activeTeamName] || [];
  const boughtCount = teamSquadPlayers.length;
  const minSquad = Number(tournament?.minPlayersPerTeam || 15);
  const totalTeamSpent = teamSquadPlayers.reduce((sum, p) => sum + Number(p?.soldPrice || 0), 0);
  const remainingPurse = Number(currentTeamObj.remainingPurse || 0);
  const maxBid = Number(currentTeamObj.maxBid || 0);
  const density = computeSingleSectionDensity(boughtCount, 'squad-list');

  const roleCounts = teamSquadPlayers.reduce((acc, p) => {
    const key = normalizeRoleBucket(p?.role);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const orderedRoleTags = ['Bat', 'Bowl', 'AR', 'WK']
    .map((key) => ({ label: key, count: roleCounts[key] || 0 }))
    .filter((entry) => entry.count > 0);
  if (roleCounts.Other > 0) {
    orderedRoleTags.push({ label: 'Other', count: roleCounts.Other });
  }

  return (
    <div className="relative h-full w-full flex flex-col gap-3 min-h-0 overflow-hidden">
      <BroadcastCanvasBackdrop variant="dots" theme={theme} />

      {/* Clean Franchise Header + Financials & Role Breakdown */}
      <div
        className={`relative z-10 border-b flex flex-wrap items-center justify-between gap-4 shrink-0 ${
          boughtCount >= 14 ? 'pb-2' : 'pb-3'
        } ${theme.dividerLine || theme.border}`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <TeamCrestBadge
            logoUrl={currentTeamObj.logoUrl || currentTeamObj.logo}
            teamName={activeTeamName}
            shortName={currentTeamObj.shortName}
            theme={theme}
            fallbackMode="crest"
            sizeClass="w-12 h-12 lg:w-14 lg:h-14"
            roundedClass="rounded-2xl"
            iconClass="w-6 h-6"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className={`text-xs font-extrabold uppercase tracking-[0.2em] ${theme.accentGoldText}`}>
                Franchise Squad
              </span>
              {currentTeamObj.shortName ? (
                <span className={`px-2 py-0.5 rounded text-xs font-black uppercase border ${theme.accentNeutralBadge}`}>
                  {currentTeamObj.shortName}
                </span>
              ) : null}
            </div>
            <h1 className={`text-xl sm:text-2xl lg:text-3xl font-black uppercase tracking-tight leading-tight truncate ${theme.headingText}`}>
              {activeTeamName}
            </h1>
            {orderedRoleTags.length > 0 ? (
              <div className={`mt-0.5 flex flex-wrap items-center gap-x-2.5 text-xs lg:text-sm font-bold tabular-nums ${theme.mutedText}`}>
                {orderedRoleTags.map((tag, idx) => (
                  <span key={tag.label} className="inline-flex items-center gap-1.5">
                    {idx > 0 ? <span className={theme.subtleText}>|</span> : null}
                    <span>{tag.label} {tag.count}</span>
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <div className={`flex flex-wrap items-center gap-4 lg:gap-6 divide-x shrink-0 ${theme.divider}`}>
          <div>
            <span className={`block text-xs font-extrabold uppercase tracking-wider ${theme.mutedText}`}>Purse Left</span>
            <CurrencyValue value={remainingPurse} className={`text-lg lg:text-xl 2xl:text-2xl font-black ${theme.bidText}`} />
          </div>
          <div className="pl-4 lg:pl-6">
            <span className={`block text-xs font-extrabold uppercase tracking-wider ${theme.mutedText}`}>Spent</span>
            <CurrencyValue value={totalTeamSpent} className={`text-lg lg:text-xl 2xl:text-2xl font-black ${theme.bidderText}`} />
          </div>
          <div className="pl-4 lg:pl-6">
            <span className={`block text-xs font-extrabold uppercase tracking-wider ${theme.mutedText}`}>Max Bid</span>
            <CurrencyValue value={maxBid} className={`text-lg lg:text-xl 2xl:text-2xl font-black ${theme.headingText}`} />
          </div>
          <div className="pl-4 lg:pl-6">
            <span className={`block text-xs font-extrabold uppercase tracking-wider ${theme.mutedText}`}>Squad</span>
            <span className={`text-lg lg:text-xl 2xl:text-2xl font-black tabular-nums ${theme.headingText}`}>
              {boughtCount} <span className={`text-xs lg:text-sm font-bold ${theme.mutedText}`}>/ {minSquad} min</span>
            </span>
          </div>
        </div>
      </div>

      {/* ONE Single Unified Auto-Adjustable Roster Section */}
      <section
        aria-label="Unified Team Squad Roster"
        className={`relative z-10 flex-1 min-h-0 rounded-2xl border overflow-hidden flex flex-col ${theme.surface} ${theme.borderStrong || theme.border}`}
      >
        <div className={`px-4 py-2 border-b flex items-center justify-between gap-3 shrink-0 ${theme.surfaceElevated} ${theme.border}`}>
          <div className="flex items-center gap-2">
            <Users className={`w-4 h-4 shrink-0 ${theme.accentEmeraldText}`} />
            <span className={`${density.headerTextClass} ${theme.headingText}`}>
              Acquired Roster ({boughtCount})
            </span>
          </div>
          <span className={`text-xs font-semibold ${theme.mutedText}`}>
            Includes pre-assigned Icon players tagged with ICON
          </span>
        </div>

        {boughtCount === 0 ? (
          <div className="flex-1 flex items-center justify-center p-8 text-center">
            <p className={`text-base lg:text-lg font-bold ${theme.mutedText}`}>
              No players have been acquired by {activeTeamName} yet.
            </p>
          </div>
        ) : (
          <div className={`flex-1 min-h-0 p-2.5 grid auto-rows-fr overflow-hidden ${density.gridColsClass} ${density.rowGapClass}`}>
            {teamSquadPlayers.map((player, idx) => {
              const meta = getPlayerDisplayMeta(player);
              const iconFlag = isIconPlayer(player);

              return (
                <div
                  key={player._id || `${meta.name}-${idx}`}
                  className={`min-h-0 rounded-xl border min-w-0 overflow-hidden ${density.rowPaddingClass} ${
                    boughtCount >= 14
                      ? 'flex flex-col justify-between gap-1'
                      : 'flex items-center justify-between gap-2'
                  } ${
                    iconFlag
                      ? theme.leaderSurface
                      : `${theme.surfaceElevated} ${theme.border}`
                  }`}
                >
                  {boughtCount >= 14 ? (
                    <>
                      <div className="flex items-center gap-1.5 min-w-0 w-full">
                        <span className={`min-w-[1.05rem] text-center font-black tabular-nums shrink-0 ${density.secondaryTextClass} ${theme.mutedText}`}>
                          {idx + 1}
                        </span>

                        <BroadcastPlayerPhoto
                          src={meta.photoUrl}
                          name={meta.name}
                          alt={meta.name}
                          theme={theme}
                          compact
                          fitMode="auto"
                          objectPosition="50% 20%"
                          roundedClass="rounded-lg"
                          fallbackTextClass="text-xs"
                          className={`shrink-0 ${density.avatarSizeClass}`}
                        />

                        <p
                          className={`flex-1 min-w-0 line-clamp-2 break-words leading-[1.15] ${density.primaryTextClass} ${
                            iconFlag ? theme.bidderText : theme.headingText
                          }`}
                          title={meta.name}
                        >
                          {meta.name}
                        </p>
                      </div>

                      <div className="flex items-end justify-between gap-2 min-w-0 w-full pt-0.5">
                        <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden">
                          {iconFlag ? (
                            <span
                              className={`inline-flex items-center gap-0.5 rounded border uppercase shrink-0 ${density.badgeClass} ${theme.accentGoldBadge}`}
                            >
                              <Star className="w-2.5 h-2.5 fill-current" />
                              <span>ICON</span>
                            </span>
                          ) : null}
                          <span
                            className={`line-clamp-2 break-words leading-[1.15] ${
                              boughtCount > 18 ? 'text-[10.5px] xl:text-[11px] 2xl:text-xs font-semibold' : density.secondaryTextClass
                            } ${theme.mutedText}`}
                          >
                            {[meta.role, meta.category].filter((v) => v && v !== 'Icon').join(' • ')}
                          </span>
                        </div>

                        <CurrencyValue
                          value={player.soldPrice || 0}
                          compact={boughtCount > 18}
                          className={`shrink-0 whitespace-nowrap pl-1 ${density.valueTextClass} ${theme.bidText}`}
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
                        <span className={`min-w-[1.15rem] text-center font-black tabular-nums shrink-0 ${density.secondaryTextClass} ${theme.mutedText}`}>
                          {idx + 1}
                        </span>

                        <BroadcastPlayerPhoto
                          src={meta.photoUrl}
                          name={meta.name}
                          alt={meta.name}
                          theme={theme}
                          compact
                          fitMode="auto"
                          objectPosition="50% 20%"
                          roundedClass="rounded-lg"
                          fallbackTextClass="text-xs"
                          className={`shrink-0 ${density.avatarSizeClass}`}
                        />

                        <div className="min-w-0 flex-1 overflow-hidden">
                          <p
                            className={`line-clamp-2 break-words ${density.primaryTextClass} ${iconFlag ? theme.bidderText : theme.headingText}`}
                            title={meta.name}
                          >
                            {meta.name}
                          </p>
                          <div className="flex items-center gap-1.5 min-w-0 mt-0.5">
                            {iconFlag ? (
                              <span
                                className={`inline-flex items-center gap-0.5 rounded border uppercase shrink-0 ${density.badgeClass} ${theme.accentGoldBadge}`}
                              >
                                <Star className="w-2.5 h-2.5 fill-current" />
                                <span>ICON</span>
                              </span>
                            ) : null}
                            <span className={`line-clamp-2 break-words leading-snug ${density.secondaryTextClass} ${theme.mutedText}`}>
                              {[meta.role, meta.category].filter((v) => v && v !== 'Icon').join(' • ')}
                            </span>
                          </div>
                        </div>
                      </div>

                      <CurrencyValue
                        value={player.soldPrice || 0}
                        compact={boughtCount > 18}
                        className={`shrink-0 whitespace-nowrap pl-1 ${density.valueTextClass} ${theme.bidText}`}
                      />
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
