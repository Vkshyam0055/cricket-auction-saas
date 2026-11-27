export const DEFAULT_BROADCAST_THEME_ID = 'stage-classic';

export const BROADCAST_THEMES = {
  'stage-classic': {
    id: 'stage-classic',
    name: 'Stage Broadcast',
    surfaceBar: 'bg-[#0B0F14]/[0.96] border-white/15 text-[#F8FAFC]',
    surfacePanel: 'bg-[#0B0F14]/[0.96] border-white/15 text-[#F8FAFC]',
    surfaceElevated: 'bg-[#121820]/[0.97] border-white/15 text-[#F8FAFC]',
    surfaceChip: 'bg-[#121820]/[0.96] border-white/20 text-[#F1F5F9]',
    goldAccent: 'text-[#F59E0B]',
    goldBorder: 'border-[#EAB308]',
    goldPill: 'bg-[#17130A]/[0.97] border-[#EAB308]/85 text-[#FCD34D]',
    emeraldText: 'text-[#10B981]',
    emeraldPill: 'bg-[#071E17]/[0.97] border-[#10B981]/85 text-[#6EE7B7]',
    crimsonText: 'text-[#EF4444]',
    crimsonPill: 'bg-[#230B0F]/[0.97] border-[#EF4444]/85 text-[#FCA5A5]',
    headingText: 'text-[#FFFFFF]',
    bodyText: 'text-[#E2E8F0]',
    mutedText: 'text-[#CBD5E1]',
    dividerLine: 'border-white/15',
    crestBacking: 'bg-[#FFFFFF] border-white/25',
    liveDot: 'bg-[#EF4444]',
    photoRing: 'border-[#EAB308] bg-[#0B0F14]'
  }
};

export const getBroadcastTheme = (themeId) =>
  BROADCAST_THEMES[themeId] || BROADCAST_THEMES[DEFAULT_BROADCAST_THEME_ID];
