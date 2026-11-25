const SoldUnsoldOverlay = ({
  screenView = 'live',
  playerStatus = 'bidding',
  liveTeam = '',
  liveBid = 0,
  activeBidderLogo = '',
  activeBidderFullName = ''
}) => {
  if (screenView !== 'live' || (playerStatus !== 'sold' && playerStatus !== 'unsold')) {
    return null;
  }

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none p-4 bg-black/10">
      {playerStatus === 'sold' ? (
        <div className="animate-stamp-sold border-4 sm:border-8 border-emerald-400 bg-slate-950/92 text-emerald-400 rounded-3xl p-6 sm:p-10 text-center shadow-[0_0_80px_rgba(16,185,129,0.55)] ring-4 ring-emerald-500/30 max-w-lg w-full flex flex-col items-center">
          <span className="text-[11px] sm:text-xs font-black uppercase tracking-[0.3em] text-emerald-300/90 mb-1">
            Official Auction Result
          </span>
          <h1 className="text-6xl sm:text-8xl lg:text-9xl font-black uppercase tracking-wider text-emerald-400 leading-none drop-shadow-[0_2px_15px_rgba(16,185,129,0.7)]">
            SOLD
          </h1>
          {liveTeam && (
            <div className="mt-4 sm:mt-5 bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 px-6 py-2.5 rounded-2xl flex items-center gap-4 sm:gap-6 shadow-2xl border-2 border-emerald-300">
              {activeBidderLogo ? (
                <img
                  src={activeBidderLogo}
                  alt={activeBidderFullName}
                  className="w-12 h-12 rounded-xl object-cover border-2 border-slate-900 shadow-md shrink-0 bg-white/20"
                />
              ) : null}
              <div className="text-left">
                <span className="text-[10px] uppercase font-black tracking-wider block text-slate-900/80">
                  Bought By
                </span>
                <p className="text-xl sm:text-2xl lg:text-3xl font-black uppercase leading-tight">
                  {activeBidderFullName}
                </p>
              </div>
              <div className="border-l-2 border-slate-900/30 pl-4 sm:pl-6 text-right">
                <span className="text-[10px] uppercase font-black tracking-wider block text-slate-900/80">
                  Sold Price
                </span>
                <p className="text-2xl sm:text-3xl lg:text-4xl font-black leading-tight text-slate-950">
                  ₹{Number(liveBid || 0).toLocaleString()}
                </p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="animate-stamp-unsold border-4 sm:border-8 border-rose-500 bg-slate-950/92 text-rose-500 rounded-3xl p-6 sm:p-10 text-center shadow-[0_0_80px_rgba(244,63,94,0.55)] ring-4 ring-rose-500/30 max-w-lg w-full flex flex-col items-center">
          <span className="text-[11px] sm:text-xs font-black uppercase tracking-[0.3em] text-rose-300/90 mb-1">
            Round 1 Concluded
          </span>
          <h1 className="text-6xl sm:text-8xl lg:text-9xl font-black uppercase tracking-wider text-rose-500 leading-none drop-shadow-[0_2px_15px_rgba(244,63,94,0.7)]">
            UNSOLD
          </h1>
          <div className="mt-4 sm:mt-5 bg-rose-500/20 border-2 border-rose-500/50 text-rose-200 px-6 py-2.5 rounded-2xl text-xs sm:text-sm font-black uppercase tracking-wider shadow-lg">
            Eligible for Round-2 Pool
          </div>
        </div>
      )}
    </div>
  );
};

export default SoldUnsoldOverlay;
