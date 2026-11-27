import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Gavel, Lock, Radio } from 'lucide-react';
import { TournamentContext } from '../context/TournamentContext';
import { fetchAndCachePlans, getEffectivePlanPolicy } from '../utils/planHelper';
import { useBroadcastStudio } from '../hooks/useBroadcastStudio';
import StudioLivePreview from '../components/broadcast-studio/StudioLivePreview';
import StudioUrlCard from '../components/broadcast-studio/StudioUrlCard';
import StudioSceneControls from '../components/broadcast-studio/StudioSceneControls';
import StudioSponsorManager from '../components/broadcast-studio/StudioSponsorManager';
import StudioSetupGuides from '../components/broadcast-studio/StudioSetupGuides';

export default function LiveStreamingStudio() {
  const navigate = useNavigate();
  const { tournament, loading: tournamentLoading } = useContext(TournamentContext);
  const [plansCacheKey, setPlansCacheKey] = useState(0);

  const organizerPlan = localStorage.getItem('organizerPlan') || 'Free';
  const organizerRole = localStorage.getItem('organizerRole') || 'Organizer';

  useEffect(() => {
    fetchAndCachePlans().then(() => setPlansCacheKey(Date.now()));
  }, []);

  void plansCacheKey;
  const activePolicy = getEffectivePlanPolicy(organizerPlan, organizerRole);
  const canLiveStreaming = Boolean(activePolicy.canLiveStreaming || organizerRole === 'SuperAdmin');

  const {
    loading,
    saving,
    errorCode,
    errorMessage,
    notice,
    isBroadcastEnabled,
    streamToken,
    broadcastConfig,
    sponsors,
    masterBroadcastUrl,
    updateConfig,
    toggleBroadcast,
    regenerateToken,
    addSponsor,
    updateSponsor,
    deleteSponsor,
    reorderSponsor
  } = useBroadcastStudio(tournament?._id, canLiveStreaming);

  if (tournamentLoading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin mr-3" />
        <span className="text-sm font-bold uppercase tracking-wider text-slate-300">
          Loading Live Streaming Studio...
        </span>
      </div>
    );
  }

  if (!tournament?._id) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-slate-800 bg-slate-900 p-7 text-center space-y-4">
          <Radio className="w-10 h-10 text-amber-400 mx-auto" />
          <h1 className="text-xl font-black">No Tournament Selected</h1>
          <p className="text-xs text-slate-400">
            Create or select a tournament first to configure your OBS / vMix / Prism Live broadcast overlay.
          </p>
          <button
            type="button"
            onClick={() => navigate('/setup')}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider cursor-pointer"
          >
            Go to Tournament Setup
          </button>
        </div>
      </div>
    );
  }

  const isPlanLocked = !canLiveStreaming || errorCode === 'PLAN_FEATURE_DISABLED';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-12">
      {/* Studio Top Bar */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-black uppercase tracking-wide text-white truncate">
                  Live Streaming Studio
                </h1>
                <span className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${
                  isBroadcastEnabled && !isPlanLocked
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                }`}>
                  {isPlanLocked ? 'Plan Locked' : isBroadcastEnabled ? 'Stream Active' : 'Stream Paused'}
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate">{tournament.name}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/control-panel')}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Gavel className="w-3.5 h-3.5" />
            <span>Control Panel</span>
          </button>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {notice ? (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-300">
            {notice}
          </div>
        ) : null}

        {errorMessage && !isPlanLocked ? (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-bold text-rose-300">
            {errorMessage}
          </div>
        ) : null}

        {isPlanLocked ? (
          <div className="rounded-2xl border border-amber-500/40 bg-slate-900 p-8 text-center max-w-xl mx-auto space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-black text-white">Live Streaming Studio Locked on Current Plan</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Your current <strong>{organizerPlan}</strong> plan does not include Live Streaming Studio (OBS / vMix / Prism overlay). Contact admin or upgrade your plan to enable live streaming graphics.
            </p>
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider cursor-pointer"
            >
              Return to Dashboard
            </button>
          </div>
        ) : loading ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-12 text-center text-sm font-bold text-slate-400">
            Loading broadcast token, scenes, and sponsors...
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7 space-y-5">
                <StudioLivePreview
                  tournamentId={tournament._id}
                  streamToken={streamToken}
                  isBroadcastEnabled={isBroadcastEnabled}
                  studioConfig={broadcastConfig}
                  studioSponsors={sponsors}
                />
                <StudioSceneControls
                  broadcastConfig={broadcastConfig}
                  saving={saving}
                  onUpdateConfig={updateConfig}
                />
              </div>

              <div className="lg:col-span-5 space-y-5">
                <StudioUrlCard
                  tournamentName={tournament.name}
                  masterBroadcastUrl={masterBroadcastUrl}
                  isBroadcastEnabled={isBroadcastEnabled}
                  saving={saving}
                  onToggleBroadcast={toggleBroadcast}
                  onRegenerateToken={regenerateToken}
                />
                <StudioSponsorManager
                  sponsors={sponsors}
                  saving={saving}
                  onAddSponsor={addSponsor}
                  onUpdateSponsor={updateSponsor}
                  onDeleteSponsor={deleteSponsor}
                  onReorderSponsor={reorderSponsor}
                />
              </div>
            </div>

            <StudioSetupGuides
              masterBroadcastUrl={masterBroadcastUrl}
              tournamentName={tournament.name}
            />
          </>
        )}
      </main>
    </div>
  );
}
