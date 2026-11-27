import { useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useBroadcastStream } from '../hooks/useBroadcastStream';
import { createTeamResolver } from '../components/live-screen/teamResolver';
import { deriveLiveStageState } from '../components/live-screen/liveStageState';
import { getBroadcastTheme } from '../components/broadcast/broadcastThemeRegistry';
import BroadcastViewportShell from '../components/broadcast/BroadcastViewportShell';
import BroadcastSceneRenderer from '../components/broadcast/BroadcastSceneRenderer';

export default function BroadcastOverlayScreen() {
  const { tournamentId } = useParams();
  const [searchParams] = useSearchParams();
  const streamToken = searchParams.get('token') || '';

  const {
    loading,
    errorCode,
    errorMessage,
    tournament,
    teams,
    players,
    currentPlayer,
    liveBid,
    liveTeam,
    liveTeamData,
    playerStatus,
    isAwaitingTeam,
    biddingActive,
    biddingPaused,
    isOperatorOnline,
    broadcastConfig,
    sponsors,
    broadcastStats,
    broadcastTeams,
    breakSnapshot
  } = useBroadcastStream(tournamentId, streamToken);

  const { resolveTeam, getTeamFullName, getTeamShortName, getTeamLogo } = useMemo(
    () => createTeamResolver(teams),
    [teams]
  );

  const activeBidderTeam = !isAwaitingTeam && (liveTeam || liveTeamData)
    ? (resolveTeam(liveTeamData) || resolveTeam(liveTeam) || liveTeamData)
    : null;

  const leadingTeam = activeBidderTeam
    ? {
        fullName: getTeamFullName(activeBidderTeam) || liveTeam || '',
        shortName: getTeamShortName(activeBidderTeam),
        logoUrl: getTeamLogo(activeBidderTeam)
      }
    : null;

  const stageState = useMemo(
    () =>
      deriveLiveStageState({
        currentPlayer,
        liveBid,
        liveTeam,
        isAwaitingTeam,
        biddingActive,
        biddingPaused,
        playerStatus,
        isOperatorOnline
      }),
    [currentPlayer, liveBid, liveTeam, isAwaitingTeam, biddingActive, biddingPaused, playerStatus, isOperatorOnline]
  );

  const theme = getBroadcastTheme(broadcastConfig?.themeId);

  if (loading) {
    return <BroadcastViewportShell>{null}</BroadcastViewportShell>;
  }

  if (errorCode) {
    return (
      <BroadcastViewportShell>
        <div className="w-full h-full flex items-end justify-center pb-6">
          <div className={`rounded-2xl border px-6 py-3.5 shadow-2xl ${theme.surfaceBar}`}>
            <span className={`text-sm font-black uppercase tracking-[0.18em] mr-3 ${theme.goldAccent}`}>
              {errorCode}
            </span>
            <span className={`text-base font-bold ${theme.bodyText}`}>
              {errorMessage}
            </span>
          </div>
        </div>
      </BroadcastViewportShell>
    );
  }

  return (
    <BroadcastViewportShell>
      {(orientation) => (
        <BroadcastSceneRenderer
          orientation={orientation}
          broadcastConfig={broadcastConfig}
          tournament={tournament}
          sponsors={sponsors}
          broadcastStats={broadcastStats}
          broadcastTeams={broadcastTeams}
          currentPlayer={currentPlayer}
          liveBid={liveBid}
          isAwaitingTeam={isAwaitingTeam}
          playerStatus={playerStatus}
          stageState={stageState}
          leadingTeam={leadingTeam}
          teams={teams}
          players={players}
          breakSnapshot={breakSnapshot}
          theme={theme}
        />
      )}
    </BroadcastViewportShell>
  );
}
