export const DISPLAY_MODES = {
  day: {
    mode: 'day',
    // Warm Architectural Daylight — crisp neutral ink, warm paper & gallery surfaces (zero blue/purple)
    page: 'bg-[#F3F4F6] text-[#111827]',
    gradient: 'from-[#FFFFFF] via-[#F3F4F6] to-[#E5E7EB] opacity-90',
    panel: 'bg-[#FFFFFF] border-[#D1D5DB] text-[#111827]',
    strongPanel: 'bg-[#FFFFFF] border-[#B45309] text-[#111827]',
    tableHeader: 'bg-[#E5E7EB] text-[#374151] border-[#D1D5DB]',
    tableRowHover: 'hover:bg-[#F9FAFB]',
    tableDivider: 'divide-[#E5E7EB]',
    mutedText: 'text-[#374151]',
    headingText: 'text-[#111827]',
    bidText: 'text-[#047857]',
    bidderText: 'text-[#92400E]',

    // Broadcast Design System v2 semantic tokens
    surface: 'bg-[#FFFFFF]',
    surfaceElevated: 'bg-[#F9FAFB]',
    surfaceRecessed: 'bg-[#E5E7EB]/65',
    surfaceMat: 'bg-[#EAECEF]',
    border: 'border-[#D1D5DB]',
    borderStrong: 'border-[#9CA3AF]',
    dividerLine: 'border-[#D1D5DB]',
    divider: 'divide-[#E5E7EB]',
    bodyText: 'text-[#1F2937]',
    subtleText: 'text-[#4B5563]',
    bidSurface: 'bg-[#ECFDF5] border-[#047857]',
    leaderSurface: 'bg-[#FFFBEB] border-[#B45309]',
    accentGoldText: 'text-[#92400E]',
    accentGoldBadge: 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]',
    accentGoldRing: 'border-[#B45309] ring-2 ring-[#B45309]/25',
    accentGoldPillSolid: 'bg-[#B45309] text-[#FFFFFF]',
    accentEmeraldText: 'text-[#047857]',
    accentEmeraldBadge: 'bg-[#D1FAE5] text-[#065F46] border-[#10B981]',
    accentRoseBadge: 'bg-rose-100 text-rose-800 border-rose-300',
    accentNeutralBadge: 'bg-[#E5E7EB] text-[#111827] border-[#D1D5DB]',
    liveDot: 'bg-rose-600',
    crestBacking: 'bg-[#FFFFFF] border-[#D1D5DB]',
    trackBg: 'bg-[#D1D5DB]',
    ringTrackStroke: 'stroke-[#D1D5DB]',
    ringFillStroke: 'stroke-[#047857]',
    watermark: 'bg-[#FFFFFF]/95 border-[#D1D5DB] text-[#374151]',
    photoScrim: 'linear-gradient(to top, #F3F4F6 0%, rgba(243,244,246,0.97) 64%, rgba(243,244,246,0.82) 84%, rgba(243,244,246,0) 100%)',
    patternColor: '#111827',
    patternOpacity: 0.11,
    beamPrimary: 'rgba(180, 83, 9, 0.08)',
    beamSecondary: 'rgba(4, 120, 87, 0.07)'
  },
  night: {
    mode: 'night',
    // True Neutral Matte Carbon & Obsidian (zero dark blue, zero navy, zero purple)
    page: 'bg-[#0A0C0F] text-[#F5F7FA]',
    gradient: 'from-[#181C24] via-[#12151B] to-[#0A0C0F] opacity-95',
    panel: 'bg-[#12151B] border-[#262B36] text-[#F5F7FA]',
    strongPanel: 'bg-[#181C24] border-[#D99B26]/75 text-[#F5F7FA]',
    tableHeader: 'bg-[#12151B] text-[#9CA3AF] border-[#262B36]',
    tableRowHover: 'hover:bg-[#181C24]',
    tableDivider: 'divide-[#262B36]',
    mutedText: 'text-[#B4BCC8]',
    headingText: 'text-[#F5F7FA]',
    bidText: 'text-[#10B981]',
    bidderText: 'text-[#F3B94B]',

    // Broadcast Design System v2 semantic tokens
    surface: 'bg-[#12151B]',
    surfaceElevated: 'bg-[#181C24]',
    surfaceRecessed: 'bg-[#0E1015]',
    surfaceMat: 'bg-[#0F1217]',
    border: 'border-[#262B36]',
    borderStrong: 'border-[#383F4E]',
    dividerLine: 'border-[#262B36]',
    divider: 'divide-[#262B36]',
    bodyText: 'text-[#E5E7EB]',
    subtleText: 'text-[#949CA9]',
    bidSurface: 'bg-[#0D1A15] border-[#10B981]/60',
    leaderSurface: 'bg-[#1A150B] border-[#D99B26]/65',
    accentGoldText: 'text-[#F3B94B]',
    accentGoldBadge: 'bg-[#D99B26]/15 text-[#F3B94B] border-[#D99B26]/45',
    accentGoldRing: 'border-[#D99B26] ring-2 ring-[#D99B26]/35',
    accentGoldPillSolid: 'bg-[#D99B26] text-[#0A0C0F]',
    accentEmeraldText: 'text-[#10B981]',
    accentEmeraldBadge: 'bg-[#10B981]/15 text-[#34D399] border-[#10B981]/40',
    accentRoseBadge: 'bg-rose-950/60 text-rose-300 border-rose-800/60',
    accentNeutralBadge: 'bg-[#181C24] text-[#E5E7EB] border-[#262B36]',
    liveDot: 'bg-rose-500',
    crestBacking: 'bg-[#FFFFFF] border-[#383F4E]',
    trackBg: 'bg-[#262B36]',
    ringTrackStroke: 'stroke-[#262B36]',
    ringFillStroke: 'stroke-[#10B981]',
    watermark: 'bg-[#12151B]/90 border-[#262B36] text-[#B4BCC8]',
    photoScrim: 'linear-gradient(to top, #0A0C0F 0%, rgba(10,12,15,0.96) 64%, rgba(10,12,15,0.8) 84%, rgba(10,12,15,0) 100%)',
    patternColor: '#F5F7FA',
    patternOpacity: 0.13,
    beamPrimary: 'rgba(217, 155, 38, 0.09)',
    beamSecondary: 'rgba(16, 185, 129, 0.08)'
  },
  projector: {
    mode: 'projector',
    // High-Gain Stark White projection contrast (resists bright hall ambient washout)
    page: 'bg-[#FFFFFF] text-[#090B0E]',
    gradient: 'from-[#FFFFFF] via-[#F9FAFB] to-[#F3F4F6] opacity-95',
    panel: 'bg-[#FFFFFF] border-[#9CA3AF] text-[#090B0E]',
    strongPanel: 'bg-[#FFFFFF] border-[#111827] text-[#090B0E]',
    tableHeader: 'bg-[#E5E7EB] text-[#090B0E] border-[#111827]',
    tableRowHover: 'hover:bg-[#F3F4F6]',
    tableDivider: 'divide-[#D1D5DB]',
    mutedText: 'text-[#1F2937]',
    headingText: 'text-[#090B0E]',
    bidText: 'text-[#065F46]',
    bidderText: 'text-[#92400E]',

    // Broadcast Design System v2 semantic tokens
    surface: 'bg-[#FFFFFF]',
    surfaceElevated: 'bg-[#F3F4F6]',
    surfaceRecessed: 'bg-[#E5E7EB]',
    surfaceMat: 'bg-[#F3F4F6]',
    border: 'border-[#9CA3AF]',
    borderStrong: 'border-[#111827]',
    dividerLine: 'border-[#9CA3AF]',
    divider: 'divide-[#9CA3AF]/75',
    bodyText: 'text-[#090B0E]',
    subtleText: 'text-[#374151]',
    bidSurface: 'bg-[#ECFDF5] border-[#065F46]',
    leaderSurface: 'bg-[#FFFBEB] border-[#92400E]',
    accentGoldText: 'text-[#92400E]',
    accentGoldBadge: 'bg-[#FEF3C7] text-[#78350F] border-[#92400E]',
    accentGoldRing: 'border-[#92400E] ring-2 ring-[#92400E]/30',
    accentGoldPillSolid: 'bg-[#92400E] text-[#FFFFFF]',
    accentEmeraldText: 'text-[#065F46]',
    accentEmeraldBadge: 'bg-[#D1FAE5] text-[#064E3B] border-[#065F46]',
    accentRoseBadge: 'bg-rose-100 text-rose-950 border-rose-700',
    accentNeutralBadge: 'bg-[#E5E7EB] text-[#090B0E] border-[#9CA3AF]',
    liveDot: 'bg-red-700',
    crestBacking: 'bg-[#FFFFFF] border-[#111827]',
    trackBg: 'bg-[#D1D5DB]',
    ringTrackStroke: 'stroke-[#D1D5DB]',
    ringFillStroke: 'stroke-[#065F46]',
    watermark: 'bg-[#FFFFFF]/95 border-[#9CA3AF] text-[#090B0E]',
    photoScrim: 'linear-gradient(to top, #FFFFFF 0%, rgba(255,255,255,0.98) 64%, rgba(255,255,255,0.86) 84%, rgba(255,255,255,0) 100%)',
    patternColor: '#090B0E',
    patternOpacity: 0.115,
    beamPrimary: 'rgba(146, 64, 14, 0.075)',
    beamSecondary: 'rgba(6, 95, 70, 0.065)'
  }
};

export const PHOTO_SIZE_CLASS = {
  small: 'lg:w-[26%]',
  medium: 'lg:w-[32%]',
  large: 'lg:w-[38%]'
};

export const PHOTO_SIZE_SCALE = {
  small: {
    columnWidthClass: 'lg:w-[25%]',
    splitGrid: { photo: 'lg:col-span-4', info: 'lg:col-span-8' },
    spotlightGrid: { left: 'lg:col-span-4', center: 'lg:col-span-4', right: 'lg:col-span-4' },
    introBoxClass: 'w-56 h-56 lg:w-64 lg:h-64 xl:w-72 xl:h-72',
    broadcastBoxClass: 'w-44 h-44 lg:w-56 lg:h-56 xl:w-64 xl:h-64',
    arenaCircleClass: 'w-44 h-44 lg:w-52 lg:h-52 xl:w-60 xl:h-60',
    maxHeightClass: 'max-h-[300px] lg:max-h-[340px] xl:max-h-[400px]'
  },
  medium: {
    columnWidthClass: 'lg:w-[32%]',
    splitGrid: { photo: 'lg:col-span-6', info: 'lg:col-span-6' },
    spotlightGrid: { left: 'lg:col-span-4', center: 'lg:col-span-4', right: 'lg:col-span-4' },
    introBoxClass: 'w-64 h-64 lg:w-80 lg:h-80 xl:w-[22rem] xl:h-[22rem]',
    broadcastBoxClass: 'w-52 h-52 lg:w-72 lg:h-72 xl:w-80 xl:h-80',
    arenaCircleClass: 'w-52 h-52 lg:w-64 lg:h-64 xl:w-[19rem] xl:h-[19rem]',
    maxHeightClass: 'max-h-[360px] lg:max-h-[430px] xl:max-h-[500px]'
  },
  large: {
    columnWidthClass: 'lg:w-[39%]',
    splitGrid: { photo: 'lg:col-span-7', info: 'lg:col-span-5' },
    spotlightGrid: { left: 'lg:col-span-3', center: 'lg:col-span-6', right: 'lg:col-span-3' },
    introBoxClass: 'w-72 h-72 lg:w-[24rem] lg:h-[24rem] xl:w-[27rem] xl:h-[27rem]',
    broadcastBoxClass: 'w-60 h-60 lg:w-80 lg:h-80 xl:w-[24rem] xl:h-[24rem]',
    arenaCircleClass: 'w-60 h-60 lg:w-72 lg:h-72 xl:w-[22rem] xl:h-[22rem]',
    maxHeightClass: 'max-h-[420px] lg:max-h-[520px] xl:max-h-[600px]'
  }
};

export const getDisplayTheme = (displayMode) =>
  DISPLAY_MODES[displayMode] || DISPLAY_MODES.night;

export const getPhotoSizeScale = (photoSize) =>
  PHOTO_SIZE_SCALE[photoSize] || PHOTO_SIZE_SCALE.medium;

export const formatBroadcastRupees = (value) => {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return '₹0';
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
};

export const formatBroadcastCompact = (value) => {
  const num = Number(value || 0);
  if (!Number.isFinite(num) || num <= 0) return '₹0';
  if (num >= 10000000) {
    const cr = num / 10000000;
    return `₹${cr % 1 === 0 ? cr.toFixed(0) : cr.toFixed(2)} Cr`;
  }
  if (num >= 100000) {
    const lakhs = num / 100000;
    return `₹${lakhs % 1 === 0 ? lakhs.toFixed(0) : lakhs.toFixed(2)} L`;
  }
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
};
