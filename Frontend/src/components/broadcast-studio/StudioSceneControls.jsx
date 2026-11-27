import { Layers, Palette, Sliders } from 'lucide-react';
import { BROADCAST_THEMES, DEFAULT_BROADCAST_THEME_ID } from '../broadcast/broadcastThemeRegistry';

const SCENE_OPTIONS = [
  {
    id: 'live',
    title: 'Live Auction',
    hint: 'Auto Player / Bid / SOLD / UNSOLD'
  },
  {
    id: 'team-budget',
    title: 'Team Budget Table',
    hint: 'ICON / RETAINED, Purse & Max Bid'
  },
  {
    id: 'summary',
    title: 'Auction Summary',
    hint: 'Pool Stats & Top Buys'
  },
  {
    id: 'break',
    title: 'Auction Break',
    hint: 'Intermission Slate + Sponsors'
  },
  {
    id: 'clean-camera',
    title: 'Clean Camera',
    hint: 'Hide All Graphics'
  }
];

const OVERLAY_TOGGLES = [
  { key: 'showLowerThird', label: 'Lower-Third Bar' },
  { key: 'showTicker', label: 'Team Purses Strip' },
  { key: 'showPoolStats', label: 'Pool Stats' },
  { key: 'showSponsors', label: 'Sponsor Badge' }
];

const ROTATION_SECONDS = [5, 8, 12, 15];

export default function StudioSceneControls({
  broadcastConfig = {},
  saving = false,
  onUpdateConfig
}) {
  const activeScene = broadcastConfig.activeScene || 'live';
  const activeTheme = BROADCAST_THEMES[broadcastConfig.themeId || DEFAULT_BROADCAST_THEME_ID]
    || BROADCAST_THEMES[DEFAULT_BROADCAST_THEME_ID];
  const rotationSec = Number(broadcastConfig.sponsorRotationSec || 8);

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5 space-y-5 shadow-xl">
      {/* Scene Switcher */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-black uppercase tracking-wider text-white">
              Broadcast Scene Switcher
            </h2>
          </div>
          <span className="text-[11px] font-semibold text-slate-400">
            Updates OBS / Prism instantly
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {SCENE_OPTIONS.map((scene) => {
            const isSelected = activeScene === scene.id;
            return (
              <button
                key={scene.id}
                type="button"
                disabled={saving}
                onClick={() => onUpdateConfig({ activeScene: scene.id })}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  isSelected
                    ? 'bg-amber-500/15 border-amber-400 text-white shadow-sm'
                    : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-800/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase tracking-wide">
                    {scene.title}
                  </span>
                  {isSelected ? (
                    <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                  ) : null}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{scene.hint}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Overlay Visibility Toggles + Sponsor Rotation */}
      <div className="pt-4 border-t border-slate-800 space-y-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-emerald-400" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-200">
            Overlay Elements &amp; Timing
          </h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {OVERLAY_TOGGLES.map((item) => {
            const enabled = broadcastConfig[item.key] !== false;
            return (
              <button
                key={item.key}
                type="button"
                disabled={saving}
                onClick={() => onUpdateConfig({ [item.key]: !enabled })}
                className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 transition cursor-pointer ${
                  enabled
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="truncate">{item.label}</span>
                <span className="text-[10px] font-black uppercase shrink-0">
                  {enabled ? 'ON' : 'OFF'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs font-bold text-slate-400">
            Sponsor Logo Rotation Interval
          </span>
          <div className="flex items-center gap-1.5">
            {ROTATION_SECONDS.map((sec) => (
              <button
                key={sec}
                type="button"
                disabled={saving}
                onClick={() => onUpdateConfig({ sponsorRotationSec: sec })}
                className={`px-2.5 py-1 rounded-lg border text-xs font-black tabular-nums transition cursor-pointer ${
                  rotationSec === sec
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Broadcast Theme Info */}
      <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Palette className="w-4 h-4 text-amber-400" />
          <div>
            <div className="text-xs font-black uppercase tracking-wider text-white">
              Active Theme: {activeTheme.name}
            </div>
            <p className="text-[11px] text-slate-400">
              More broadcast themes &amp; color customization coming soon.
            </p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[10px] font-black uppercase tracking-wider text-amber-300">
          Theme 1
        </span>
      </div>
    </section>
  );
}
