import { DISPLAY_MODES, PHOTO_SIZE_CLASS } from './liveScreenConstants';

const FALLBACK_PLAYER_PHOTO = 'https://via.placeholder.com/700x900?text=No+Player+Photo';
const FALLBACK_ERROR_PHOTO = 'https://via.placeholder.com/700x900?text=No+Photo';

const handlePhotoError = (e) => {
  e.target.src = FALLBACK_ERROR_PHOTO;
};

const LiveAuctionStage = ({
  currentPlayer,
  liveBid = 0,
  liveTeam = '',
  isAwaitingTeam = false,
  layout = 'classic',
  photoSize = 'medium',
  displayMode = 'night',
  modeTheme: modeThemeProp,
  activeBidderLogo = '',
  activeBidderShortName = '',
  activeBidderFullName = ''
}) => {
  const modeTheme = modeThemeProp || DISPLAY_MODES[displayMode] || DISPLAY_MODES.night;
  const photoWidthClass = PHOTO_SIZE_CLASS[photoSize] || PHOTO_SIZE_CLASS.medium;
  const formattedBid = Number(liveBid || 0).toLocaleString();
  const formattedBasePrice = Number(currentPlayer?.basePrice || 0).toLocaleString();
  const playerPhoto = currentPlayer?.photoUrl || FALLBACK_PLAYER_PHOTO;

  if (!currentPlayer) {
    return (
      <div className={`h-full flex items-center justify-center rounded-2xl border p-6 text-center ${modeTheme.panel}`}>
        <p className={`text-lg lg:text-2xl font-bold uppercase ${modeTheme.mutedText}`}>
          Waiting for Auctioneer to start...
        </p>
      </div>
    );
  }

  // 1. CLASSIC: Balanced 2-column layout
  if (layout === 'classic' || !['split', 'spotlight', 'broadcast'].includes(layout)) {
    return (
      <div className="h-full flex flex-col lg:flex-row gap-4 items-stretch min-h-0">
        {/* Player Photo Card */}
        <div className={`${photoWidthClass} order-1 lg:order-2 p-3 rounded-2xl border shadow-xl relative flex items-center justify-center min-h-0 overflow-hidden ${modeTheme.panel}`}>
          <img
            src={playerPhoto}
            alt={currentPlayer?.name || 'Player'}
            className="w-full h-full max-h-full object-contain rounded-xl"
            onError={handlePhotoError}
          />
        </div>

        {/* Player Info & Bidding Details */}
        <div className="flex-1 order-2 lg:order-1 flex flex-col justify-between gap-3 min-h-0">
          <div className={`p-4 lg:p-6 rounded-2xl border-l-8 shadow-xl flex-1 flex flex-col justify-center ${modeTheme.strongPanel}`}>
            <h2 className={`text-xs lg:text-sm font-bold uppercase tracking-widest mb-1 ${modeTheme.mutedText}`}>
              Current Player
            </h2>
            <h1 className={`text-2xl lg:text-5xl xl:text-6xl font-black capitalize leading-tight ${modeTheme.headingText}`}>
              {currentPlayer?.name || 'Unknown'}
            </h1>
            <p className="text-base lg:text-xl font-bold mt-1 text-slate-300">
              📍 {currentPlayer?.city || 'Location Unknown'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className={`p-3 lg:p-4 rounded-xl border ${modeTheme.panel}`}>
              <p className={`font-bold text-xs uppercase tracking-wider mb-0.5 ${modeTheme.mutedText}`}>Role</p>
              <p className="text-lg lg:text-2xl font-black truncate">{currentPlayer?.role || 'Unspecified'}</p>
            </div>
            <div className={`p-3 lg:p-4 rounded-xl border ${modeTheme.panel}`}>
              <p className={`font-bold text-xs uppercase tracking-wider mb-0.5 ${modeTheme.mutedText}`}>Base Price</p>
              <p className="text-lg lg:text-2xl font-black">₹{formattedBasePrice}</p>
            </div>
          </div>

          <div className={`p-4 lg:p-6 rounded-2xl border-l-8 shadow-xl flex-1 flex flex-col justify-center ${liveTeam ? modeTheme.strongPanel : modeTheme.panel}`}>
            <p className={`font-bold text-xs lg:text-sm uppercase tracking-wider mb-1 ${modeTheme.mutedText}`}>
              {liveTeam ? 'Current Highest Bid' : isAwaitingTeam ? '' : 'Waiting for Opening Bid...'}
            </p>
            <p className={`text-3xl lg:text-5xl xl:text-6xl font-black ${modeTheme.bidText}`}>
              ₹{formattedBid}
            </p>
            {liveTeam && !isAwaitingTeam && (
              <div className="mt-2 flex justify-between items-center border-t pt-2">
                <span className={`text-xs lg:text-sm font-bold uppercase ${modeTheme.mutedText}`}>
                  Highest Bidder
                </span>
                <div className="flex items-center gap-2 min-w-0">
                  {activeBidderLogo ? (
                    <img src={activeBidderLogo} alt={activeBidderFullName} className="w-8 h-8 rounded-lg object-cover border border-amber-400/60 shadow-sm shrink-0" />
                  ) : activeBidderShortName ? (
                    <span className="text-xs font-black px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/40 shrink-0">{activeBidderShortName}</span>
                  ) : null}
                  <span className={`text-xl lg:text-2xl font-black capitalize truncate ${modeTheme.bidderText}`}>
                    {activeBidderFullName}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 2. SPLIT: 50/50 Symmetrical Split Stage
  if (layout === 'split') {
    return (
      <div className="h-full grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch min-h-0">
        <div className="lg:col-span-6 rounded-2xl border shadow-2xl relative flex flex-col min-h-0 overflow-hidden bg-slate-950/60 p-3">
          <div className="flex-1 min-h-0 relative rounded-xl overflow-hidden flex items-center justify-center bg-black/30">
            <img
              src={playerPhoto}
              alt={currentPlayer?.name || 'Player'}
              className="w-full h-full max-h-full object-contain"
              onError={handlePhotoError}
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent p-4 pt-12 flex flex-col justify-end">
              <span className="text-[11px] font-black uppercase tracking-widest text-amber-400">
                {currentPlayer?.category || 'General'} • {currentPlayer?.role || 'All-Rounder'}
              </span>
              <h1 className="text-3xl lg:text-5xl font-black text-white capitalize leading-tight truncate">
                {currentPlayer?.name || 'Unknown'}
              </h1>
              <p className="text-sm font-bold text-slate-300 mt-0.5">
                📍 {currentPlayer?.city || 'Location Unknown'}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col justify-between gap-3 min-h-0">
          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className={`p-3.5 rounded-xl border flex flex-col justify-center ${modeTheme.panel}`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block mb-0.5 ${modeTheme.mutedText}`}>
                Player Role
              </span>
              <span className="text-xl font-black truncate">{currentPlayer?.role || 'Unspecified'}</span>
            </div>
            <div className={`p-3.5 rounded-xl border flex flex-col justify-center ${modeTheme.panel}`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block mb-0.5 ${modeTheme.mutedText}`}>
                Opening Base Price
              </span>
              <span className="text-xl font-black">₹{formattedBasePrice}</span>
            </div>
          </div>

          <div className={`p-6 lg:p-8 rounded-2xl border-2 shadow-2xl flex-1 flex flex-col justify-center items-center text-center ${modeTheme.strongPanel}`}>
            {!isAwaitingTeam && (
              <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 mb-3 animate-pulse">
                {liveTeam ? '⚡ Live Bidding In Progress' : '⏳ Awaiting First Bid'}
              </span>
            )}
            <span className={`text-xs lg:text-sm font-bold uppercase tracking-widest block mb-1 ${modeTheme.mutedText}`}>
              Current Highest Bid
            </span>
            <h2 className={`text-4xl lg:text-6xl xl:text-7xl font-black ${modeTheme.bidText} tracking-tight`}>
              ₹{formattedBid}
            </h2>
          </div>

          <div className={`p-4 lg:p-5 rounded-2xl border shadow-lg flex items-center justify-between gap-4 shrink-0 ${liveTeam ? modeTheme.strongPanel : modeTheme.panel}`}>
            <div className="flex items-center gap-3 min-w-0">
              {activeBidderLogo ? (
                <img src={activeBidderLogo} alt={activeBidderFullName} className="w-12 h-12 rounded-xl object-cover border-2 border-amber-400 shadow-md shrink-0" />
              ) : null}
              <div className="min-w-0">
                {!isAwaitingTeam && (
                  <span className={`text-[10px] uppercase font-black tracking-widest block ${modeTheme.mutedText}`}>
                    Current Leader
                  </span>
                )}
                <span className={`text-2xl lg:text-3xl font-black uppercase truncate block ${liveTeam ? modeTheme.bidderText : 'text-slate-400'}`}>
                  {liveTeam ? (activeBidderFullName || '') : (isAwaitingTeam ? '' : 'No Active Bidder')}
                </span>
              </div>
            </div>
            {liveTeam && !isAwaitingTeam && (
              <span className="px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/40 font-black text-xs uppercase tracking-wider shrink-0">
                👑 Top Bidder
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 3. SPOTLIGHT: Centerpiece Hero Portrait Showcase
  if (layout === 'spotlight') {
    return (
      <div className="h-full flex flex-col justify-between gap-3 min-h-0">
        <div className={`p-3 lg:p-4 rounded-2xl border shadow-md flex items-center justify-between gap-4 shrink-0 ${modeTheme.strongPanel}`}>
          <div className="min-w-0">
            <span className="text-[10px] uppercase font-black tracking-[0.2em] text-indigo-400 block">
              Player Spotlight
            </span>
            <h1 className="text-2xl lg:text-4xl font-black uppercase tracking-wide truncate">
              {currentPlayer?.name || 'Unknown'}
            </h1>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-sm font-bold text-slate-300">
              📍 {currentPlayer?.city || 'Location Unknown'}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-black uppercase bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              {currentPlayer?.category || 'General'}
            </span>
          </div>
        </div>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-0 items-stretch">
          <div className="lg:col-span-3 flex flex-col justify-between gap-2.5 min-h-0">
            <div className={`p-4 rounded-xl border flex-1 flex flex-col justify-center ${modeTheme.panel}`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${modeTheme.mutedText}`}>
                Primary Role
              </span>
              <p className="text-xl lg:text-2xl font-black truncate">{currentPlayer?.role || 'Unspecified'}</p>
            </div>
            <div className={`p-4 rounded-xl border flex-1 flex flex-col justify-center ${modeTheme.panel}`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${modeTheme.mutedText}`}>
                Base Price
              </span>
              <p className="text-xl lg:text-2xl font-black">₹{formattedBasePrice}</p>
            </div>
            <div className={`p-4 rounded-xl border flex-1 flex flex-col justify-center ${modeTheme.panel}`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${modeTheme.mutedText}`}>
                Registration City
              </span>
              <p className="text-base lg:text-lg font-black truncate">{currentPlayer?.city || 'Not Specified'}</p>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border-2 border-indigo-500/30 shadow-2xl relative flex items-center justify-center min-h-0 overflow-hidden bg-black/40 p-3">
            <img
              src={playerPhoto}
              alt={currentPlayer?.name || 'Player'}
              className="w-full h-full max-h-full object-contain rounded-xl"
              onError={handlePhotoError}
            />
          </div>

          <div className="lg:col-span-4 flex flex-col justify-between gap-3 min-h-0">
            <div className={`p-5 lg:p-6 rounded-2xl border-l-8 shadow-xl flex-1 flex flex-col justify-center items-center text-center ${modeTheme.strongPanel}`}>
              <span className={`text-xs font-bold uppercase tracking-widest block mb-1 ${modeTheme.mutedText}`}>
                Current Highest Bid
              </span>
              <p className={`text-4xl lg:text-6xl font-black ${modeTheme.bidText} tracking-tight`}>
                ₹{formattedBid}
              </p>
            </div>

            <div className={`p-4 lg:p-5 rounded-xl border shadow-md flex items-center gap-3.5 shrink-0 ${liveTeam ? modeTheme.strongPanel : modeTheme.panel}`}>
              {activeBidderLogo ? (
                <img src={activeBidderLogo} alt={activeBidderFullName} className="w-11 h-11 rounded-xl object-cover border-2 border-amber-400/70 shadow-sm shrink-0" />
              ) : null}
              <div className="min-w-0">
                {!isAwaitingTeam && (
                  <span className={`text-[10px] uppercase font-bold tracking-widest block mb-0.5 ${modeTheme.mutedText}`}>
                    Highest Bidder Team
                  </span>
                )}
                <span className={`text-2xl font-black uppercase truncate block ${liveTeam ? modeTheme.bidderText : 'text-slate-400'}`}>
                  {liveTeam ? (activeBidderFullName || '') : (isAwaitingTeam ? '' : 'Waiting for Bids')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 4. BROADCAST: Television Broadcast Lower-Third Studio Style
  return (
    <div className="h-full flex flex-col justify-between gap-3 min-h-0">
      <div className="flex-1 flex flex-col lg:flex-row gap-4 items-stretch min-h-0">
        <div className={`flex-1 p-5 lg:p-8 rounded-2xl border shadow-xl flex flex-col justify-center min-h-0 ${modeTheme.strongPanel}`}>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" />
            <span className="text-xs font-black uppercase tracking-[0.25em] text-amber-400">
              LIVE AUCTION BROADCAST
            </span>
          </div>
          <h1 className="text-3xl lg:text-6xl xl:text-7xl font-black uppercase tracking-tight leading-none truncate">
            {currentPlayer?.name || 'Unknown'}
          </h1>
          <div className="mt-4 flex items-center gap-3 flex-wrap">
            <span className="px-3.5 py-1 rounded-xl text-sm font-bold bg-white/10 border border-white/20">
              🏏 {currentPlayer?.role || 'Unspecified'}
            </span>
            <span className="px-3.5 py-1 rounded-xl text-sm font-bold bg-white/10 border border-white/20">
              📍 {currentPlayer?.city || 'Location Unknown'}
            </span>
            <span className="px-3.5 py-1 rounded-xl text-sm font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              🏷️ {currentPlayer?.category || 'Category A'}
            </span>
          </div>
        </div>

        <div className={`${photoWidthClass} p-3 rounded-2xl border shadow-xl relative flex items-center justify-center min-h-0 overflow-hidden ${modeTheme.panel}`}>
          <img
            src={playerPhoto}
            alt={currentPlayer?.name || 'Player'}
            className="w-full h-full max-h-full object-contain rounded-xl"
            onError={handlePhotoError}
          />
        </div>
      </div>

      <div className={`p-3 lg:p-4 rounded-2xl border-2 shadow-2xl flex flex-wrap lg:flex-nowrap items-center justify-between gap-3 shrink-0 ${modeTheme.panel}`}>
        <div className="flex items-center gap-3 pr-4 lg:border-r border-slate-700/60 shrink-0">
          <span className="text-2xl">🏷️</span>
          <div>
            <span className={`text-[10px] font-bold uppercase tracking-wider block ${modeTheme.mutedText}`}>
              Base Price
            </span>
            <span className="text-lg lg:text-xl font-black">₹{formattedBasePrice}</span>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center gap-3 px-4 min-w-[200px]">
          <span className="w-3 h-3 rounded-full bg-emerald-500 animate-ping shrink-0" />
          <div className="text-center">
            <span className={`text-[10px] font-black uppercase tracking-widest block ${modeTheme.mutedText}`}>
              Current High Bid
            </span>
            <span className={`text-3xl lg:text-5xl font-black tracking-tight ${modeTheme.bidText}`}>
              ₹{formattedBid}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 pl-4 lg:border-l border-slate-700/60 shrink-0">
          {activeBidderLogo ? (
            <img src={activeBidderLogo} alt={activeBidderFullName} className="w-10 h-10 rounded-xl object-cover border border-amber-400 shadow-sm shrink-0" />
          ) : !isAwaitingTeam ? (
            <span className="text-2xl">👑</span>
          ) : null}
          <div className="text-right">
            {!isAwaitingTeam && (
              <span className={`text-[10px] font-bold uppercase tracking-wider block ${modeTheme.mutedText}`}>
                Leading Bidder
              </span>
            )}
            <span className={`text-xl lg:text-2xl font-black uppercase ${liveTeam ? modeTheme.bidderText : 'text-slate-400'}`}>
              {liveTeam ? (activeBidderFullName || '') : (isAwaitingTeam ? '' : 'No Bids')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveAuctionStage;
