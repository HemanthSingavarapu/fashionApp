export const LIGHT_COLORS = {
  // Serene Boutique Palette — deep eucalyptus sage, warm linen ivory & soft sand
  primary: '#2F5D50', // Calm Deep Sage
  primaryLight: '#528274', // Muted Eucalyptus
  primaryDark: '#1F4037', // Deep Forest Slate
  primaryFill: '#2F5D50', // Solid button/chip fill with crisp white text
  primarySoft: '#EAF1EE', // Whisper Sage Tint

  secondary: '#B08E62', // Soft Warm Sand
  secondaryLight: '#E4D5BF', // Pale Champagne Linen
  secondaryBorder: '#DDD2C3', // Soft Sand Card Border
  secondaryDark: '#7A5E3A', // Warm Walnut Bronze (high contrast on light)
  secondarySoft: '#F5F1EA', // Soft Cream Tint

  background: '#F7F5F0', // Soft Warm Linen Ivory
  surface: '#FFFFFF', // Crisp Paper White
  surfaceElevated: '#EFECE5', // Gentle Stone Linen
  surfaceWarm: '#F2EFE9', // Subtle Alabaster Input Fill

  text: '#1E2421', // Soft Charcoal Ink
  textMuted: '#5E6862', // Muted Sage Gray
  textLight: '#8D9690', // Mist Gray
  textInverse: '#FFFFFF',

  border: '#E2DFD8', // Hairline Warm Stone
  borderLight: '#ECE9E2', // Subtle Divider

  success: '#2E7D5B', // Calm Forest Green
  successFill: '#2E7D5B',
  successSoft: '#EBF4F0',
  warning: '#9A6B25', // Soft Warm Amber
  warningSoft: '#FBF5E9',
  error: '#A84444', // Soft Terracotta Red
  errorFill: '#A84444',
  errorBorder: '#E4CECE',
  errorSoft: '#F9EFEF',
  info: '#35668C', // Calm Slate Blue
  infoSoft: '#EDF3F8',

  whatsapp: '#228B4E',
  whatsappDark: '#1A6F3E',

  overlay: 'rgba(20, 26, 23, 0.42)',
} as const;

export const DARK_COLORS: { [K in keyof typeof LIGHT_COLORS]: string } = {
  // Serene Slate Forest Dark — calm pine charcoal, soft sea-sage & warm sand
  primary: '#7CB8A6', // Soft Sea-Sage (high contrast on dark)
  primaryLight: '#A3CFC2', // Mist Sage
  primaryDark: '#203B34', // Calm Deep Forest Card
  primaryFill: '#366B5C', // Rich Calm Sage fill (6.1:1 contrast with white text)
  primarySoft: '#1D2E29', // Muted Pine Tint

  secondary: '#CBB086', // Soft Warm Champagne
  secondaryLight: '#E8D9C1', // Pale Linen Gold
  secondaryBorder: '#3D372E', // Muted Sand Border
  secondaryDark: '#D8BF98', // Crisp Sand Text on dark
  secondarySoft: '#29251F', // Soft Warm Dark Tint

  background: '#111514', // Calm Deep Slate-Charcoal
  surface: '#191F1D', // Soft Pine Charcoal Card
  surfaceElevated: '#222A28', // Elevated Mist Slate
  surfaceWarm: '#1E2624', // Subtle Input Fill

  text: '#EEF2F0', // Soft Warm Off-White
  textMuted: '#A4B0AA', // Calm Silver-Sage
  textLight: '#76837D', // Muted Slate
  textInverse: '#FFFFFF',

  border: '#2B3532', // Delicate Hairline Border
  borderLight: '#242C2A', // Subtle Divider

  success: '#63BA93', // Calm Luminous Mint-Sage
  successFill: '#2E7656', // Deep Calm Green fill (5.4:1 contrast with white text)
  successSoft: '#172922',
  warning: '#DBAC63', // Soft Honey Sand
  warningSoft: '#2B2418',
  error: '#DD7B7B', // Soft Muted Coral
  errorFill: '#A84848', // Calm Terracotta fill (5.3:1 contrast with white text)
  errorBorder: '#503232', // Muted Rose-Slate Border
  errorSoft: '#2B1D1D',
  info: '#78ADDA', // Soft Slate Sky
  infoSoft: '#18242F',

  whatsapp: '#2EA861',
  whatsappDark: '#238A4E',

  overlay: 'rgba(8, 12, 10, 0.65)',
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
