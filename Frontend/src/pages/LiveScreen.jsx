import { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { TournamentContext } from '../context/TournamentContext';

function LiveScreen() {
  const { tournament, loading } = useContext(TournamentContext);

  if (loading) {
    return (
      <div className="h-screen w-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="w-10 h-10 rounded-full border-4 border-emerald-400/30 border-t-emerald-400 animate-spin mb-4" />
        <p className="text-sm font-bold uppercase tracking-widest text-slate-300">
          Opening Live Projector Screen...
        </p>
      </div>
    );
  }

  if (tournament?._id) {
    return <Navigate to={`/live/${tournament._id}`} replace />;
  }

  return (
    <div className="h-screen w-screen bg-slate-950 text-white flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-3xl border border-slate-800 bg-slate-900/90 p-8 text-center shadow-2xl">
        <span className="inline-block text-xs font-black uppercase tracking-widest px-3 py-1 rounded-full border border-indigo-500/40 bg-indigo-500/10 text-indigo-300 mb-4">
          Direct Projector Link Required
        </span>
        <h1 className="text-2xl font-black text-white mb-3">
          No Active Tournament Selected
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed">
          Open the shareable <code className="text-emerald-300 font-mono">/live/&lt;tournamentId&gt;</code> projector link provided by the organizer, or sign in on the organizer device to open it from the Dashboard.
        </p>
      </div>
    </div>
  );
}

export default LiveScreen;
