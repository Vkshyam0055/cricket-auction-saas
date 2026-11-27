export const DEFAULT_BROADCAST_THEME_ID = 'stage-classic';

export const BROADCAST_THEMES = {
  'stage-classic': {
    id: 'stage-classic',
    name: 'Stage Broadcast',
    surfaceBar: 'bg-[#0B1018]/94 border-[#273246] text-[#F8FAFC]',
    surfacePanel: 'bg-[#0E141F]/92 border-[#273246] text-[#F8FAFC]',
    surfaceElevated: 'bg-[#151E2E]/95 border-[#334155] text-[#F8FAFC]',
    surfaceChip: 'bg-[#0B1018]/90 border-[#2D384D] text-[#E2E8F0]',
    goldAccent: 'text-[#F2B84B]',
    goldBorder: 'border-[#E5A93C]',
    goldPill: 'bg-[#1D170B]/95 border-[#E5A93C]/70 text-[#F7C96E]',
    emeraldText: 'text-[#34D399]',
    emeraldPill: 'bg-[#08241C]/95 border-[#10B981]/75 text-[#6EE7B7]',
    crimsonText: 'text-[#F87171]',
    crimsonPill: 'bg-[#280D12]/95 border-[#EF4444]/75 text-[#FCA5A5]',
    headingText: 'text-[#FFFFFF]',
    bodyText: 'text-[#E2E8F0]',
    mutedText: 'text-[#94A3B8]',
    dividerLine: 'border-[#273246]',
    crestBacking: 'bg-[#FFFFFF] border-[#334155]',
    liveDot: 'bg-[#EF4444]',
    photoRing: 'border-[#E5A93C] bg-[#0B1018]'
  }
};

export const getBroadcastTheme = (themeId) =>
  BROADCAST_THEMES[themeId] || BROADCAST_THEMES[DEFAULT_BROADCAST_THEME_ID];
