export const LIGHT_COLORS = {
  // Heritage Indian couture palette — deep wine, silk ivory & antique brass
  primary: '#6E1D33', // Deep Sindoor Wine
  primaryLight: '#944157', // Muted Rose Wine
  primaryDark: '#4F1324', // Deep Oxblood
  primaryFill: '#6E1D33', // Solid button/chip fill with crisp white text
  primarySoft: '#F5ECEE', // Whisper Wine Tint

  secondary: '#B5924C', // Antique Zari Brass
  secondaryLight: '#E6D4AE', // Pale Brass
  secondaryBorder: '#E6D4AE', // Subtle Brass Card Border
  secondaryDark: '#84652A', // Deep Antique Gold (high contrast on light)
  secondarySoft: '#F6F1E6', // Parchment Gold Tint

  background: '#FAF7F2', // Unbleached Silk Ivory
  surface: '#FFFFFF', // Crisp Paper White
  surfaceElevated: '#F2ECE4', // Warm Stone Linen
  surfaceWarm: '#F6F2EC', // Subtle Alabaster Fill

  text: '#1F1918', // Deep Espresso Ink
  textMuted: '#665B57', // Warm Umber Gray
  textLight: '#9A8E89', // Muted Stone
  textInverse: '#FFFFFF',

  border: '#E5DDD4', // Hairline Sand
  borderLight: '#EEE8E0', // Subtle Divider

  success: '#256F4B', // Forest Emerald
  successFill: '#256F4B',
  successSoft: '#ECF5F0',
  warning: '#9A6316', // Burnished Amber
  warningSoft: '#FBF4E7',
  error: '#A63434', // Muted Vermilion
  errorFill: '#A63434',
  errorBorder: '#E5C5C5',
  errorSoft: '#FBEFEF',
  info: '#2E5E8E', // Slate Indigo
  infoSoft: '#EDF3F9',

  whatsapp: '#1E8A4C',
  whatsappDark: '#166F3B',

  overlay: 'rgba(26, 18, 17, 0.45)',
} as const;

export const DARK_COLORS: { [K in keyof typeof LIGHT_COLORS]: string } = {
  // Atelier Midnight Couture — warm obsidian, velvet espresso, antique gold & rose wine
  primary: '#C96882', // Luminous Rose Wine (high contrast on dark)
  primaryLight: '#DE8EA3', // Soft Petal Rose
  primaryDark: '#4F1324', // Deep Oxblood (featured cards keep heritage depth)
  primaryFill: '#9E334E', // Rich Sindoor Wine fill (6.9:1 contrast with white text)
  primarySoft: '#2E1B21', // Deep Velvet Rose Tint

  secondary: '#D4B46A', // Warm Antique Gold
  secondaryLight: '#EBD59E', // Pale Champagne Gold
  secondaryBorder: '#4A3C26', // Muted Antique Gold Card Border
  secondaryDark: '#E0BE73', // Crisp Gold Text on dark
  secondarySoft: '#2C2418', // Burnished Dark Gold Tint

  background: '#130E0F', // Warm Obsidian Espresso
  surface: '#1C1516', // Velvet Charcoal Card
  surfaceElevated: '#271E20', // Elevated Stone Plum
  surfaceWarm: '#221A1C', // Subtle Input Fill

  text: '#F4EDE5', // Warm Silk Ivory Ink
  textMuted: '#B7A9A2', // Warm Taupe
  textLight: '#877872', // Muted Stone
  textInverse: '#FFFFFF',

  border: '#35292C', // Hairline Velvet Border
  borderLight: '#2B2022', // Subtle Divider

  success: '#56B881', // Luminous Sage Emerald
  successFill: '#27764A', // Deep Emerald fill (5.5:1 contrast with white text)
  successSoft: '#162920',
  warning: '#E0A44D', // Warm Honey Gold
  warningSoft: '#2C2214',
  error: '#E06C6C', // Soft Coral Vermilion
  errorFill: '#B83D3D', // Deep Vermilion fill (5.5:1 contrast with white text)
  errorBorder: '#5C3131', // Muted Velvet Red Border
  errorSoft: '#2E1A1A',
  info: '#6CA6DC', // Soft Slate Sky
  infoSoft: '#172330',

  whatsapp: '#2BB664',
  whatsappDark: '#1F9550',

  overlay: 'rgba(6, 4, 4, 0.68)',
};

export type ThemeColors = { [K in keyof typeof LIGHT_COLORS]: string };

// Active mutable palette kept in sync by ThemeProvider so legacy imports also stay consistent
export const COLORS: ThemeColors = { ...LIGHT_COLORS };

export function applyPalette(mode: 'light' | 'dark') {
  Object.assign(COLORS, mode === 'dark' ? DARK_COLORS : LIGHT_COLORS);
}

export const FONTS = {
  // Clean, simple sans-serif typography across the whole app
  serif: 'Outfit_700Bold',
  serifMedium: 'Outfit_600SemiBold',
  serifRegular: 'Outfit_500Medium',
  serifItalic: 'Outfit_600SemiBold',

  sansLight: 'Outfit_300Light',
  sans: 'Outfit_400Regular',
  sansMedium: 'Outfit_500Medium',
  sansSemiBold: 'Outfit_600SemiBold',
  sansBold: 'Outfit_700Bold',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const RADIUS = {
  sm: 10,
  md: 14,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const SHADOWS = {
  sm: {
    shadowColor: '#1F1918',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  md: {
    shadowColor: '#1F1918',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 3,
  },
  lg: {
    shadowColor: '#1F1918',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 18,
    elevation: 6,
  },
} as const;
