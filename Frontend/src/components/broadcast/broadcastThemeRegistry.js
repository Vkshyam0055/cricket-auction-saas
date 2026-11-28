export const DEFAULT_BROADCAST_THEME_ID = 'stage-classic';

export const BROADCAST_THEMES = {
  'stage-classic': {
    id: 'stage-classic',
    name: 'Stage Broadcast',

    // ── Core surfaces ──────────────────────────────────────────────────────────
    // All use bracketed arbitrary opacity to satisfy Tailwind v3.4 purge rules.
    surfaceBar:      'bg-[#0A0D12]/[0.97] border-white/[0.12] text-[#F8FAFC]',
    surfacePanel:    'bg-[#0A0D12]/[0.96] border-white/[0.12] text-[#F8FAFC]',
    surfaceElevated: 'bg-[#111820]/[0.97] border-white/[0.12] text-[#F8FAFC]',
    surfaceChip:     'bg-[#111820]/[0.96] border-white/[0.18] text-[#E2E8F0]',

    // ── Row alternation (TeamBudget table) ─────────────────────────────────────
    rowBase:    'bg-transparent',
    rowAlt:     'bg-white/[0.03]',

    // ── Accent tones ───────────────────────────────────────────────────────────
    goldAccent:  'text-[#F59E0B]',
    goldBorder:  'border-[#EAB308]',
    goldPill:    'bg-[#1A1200]/[0.97] border-[#EAB308]/[0.80] text-[#FCD34D]',
    // Gradient gold strip (left-edge accent stripe on panels)
    goldStripe:  'border-l-4 border-[#EAB308]',

    emeraldText: 'text-[#10B981]',
    emeraldPill: 'bg-[#061612]/[0.97] border-[#10B981]/[0.80] text-[#6EE7B7]',
    emeraldChip: 'bg-[#061612]/[0.97] border-[#10B981]/[0.60]',

    crimsonText: 'text-[#EF4444]',
    crimsonPill: 'bg-[#1E0A0A]/[0.97] border-[#EF4444]/[0.80] text-[#FCA5A5]',

    sapphireText: 'text-[#60A5FA]',

    // ── Typography ─────────────────────────────────────────────────────────────
    headingText: 'text-[#FFFFFF]',
    bodyText:    'text-[#E2E8F0]',
    mutedText:   'text-[#94A3B8]',

    // ── Structural ─────────────────────────────────────────────────────────────
    dividerLine: 'border-white/[0.10]',

    // ── KPI tile top-border accent map (by stat key, applied inline) ────────────
    // Values used as Tailwind classes on a top border
    kpiAccents: {
      total:         'border-t-[3px] border-t-white/[0.30]',
      iconRetained:  'border-t-[3px] border-t-[#F59E0B]',
      sold:          'border-t-[3px] border-t-[#10B981]',
      unsold:        'border-t-[3px] border-t-[#EF4444]',
      available:     'border-t-[3px] border-t-white/[0.30]',
      toPurchase:    'border-t-[3px] border-t-[#F59E0B]',
    },

    // ── Misc ────────────────────────────────────────────────────────────────────
    crestBacking: 'bg-[#FFFFFF] border-white/[0.25]',
    liveDot:      'bg-[#EF4444]',
    photoRing:    'border-[#EAB308] bg-[#0A0D12]',

    // ── Stat-pill background shading for TopBar stats ─────────────────────────
    // Keyed to toneKey in POOL_STAT_ITEMS
    statBg: {
      headingText: 'bg-white/[0.06]',
      goldAccent:  'bg-[#1A1200]/[0.60]',
      emeraldText: 'bg-[#061612]/[0.60]',
      crimsonText: 'bg-[#1E0A0A]/[0.60]',
      bodyText:    'bg-white/[0.04]',
    },
  }
};

export const getBroadcastTheme = (themeId) =>
  BROADCAST_THEMES[themeId] || BROADCAST_THEMES[DEFAULT_BROADCAST_THEME_ID];
