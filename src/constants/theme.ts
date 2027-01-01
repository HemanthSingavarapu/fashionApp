export const LIGHT_COLORS = {
  // Classic Minimal — pure white, soft charcoal & muted warm taupe
  primary: '#1C1C1C', // Soft Charcoal
  primaryLight: '#4F4D4A', // Warm Slate
  primaryDark: '#1A1A1A', // Deep Charcoal Card
  primaryFill: '#1C1C1C', // Solid button/chip fill with crisp white text
  primarySoft: '#F2F1EE', // Whisper Stone Tint

  secondary: '#8C7B6B', // Muted Warm Taupe
  secondaryLight: '#D8CFC5', // Soft Warm Sand
  secondaryBorder: '#E3DDD5', // Delicate Taupe Hairline
  secondaryDark: '#6F6052', // Warm Taupe Text (6.05:1 on white)
  secondarySoft: '#F8F6F2', // Warm Off-White Tint

  background: '#FFFFFF', // Pure Crisp White
  surface: '#FFFFFF', // Clean Card White
  surfaceElevated: '#F4F2EE', // Soft Stone Fill
  surfaceWarm: '#F7F6F3', // Alabaster Input Fill

  text: '#1A1A1A', // Soft Charcoal Ink
  textMuted: '#666460', // Balanced Warm Gray
  textLight: '#9A9691', // Subtle Mist Gray
  textInverse: '#FFFFFF',

  border: '#E6E4DF', // Hairline Stone Border
  borderLight: '#F0EEEA', // Whisper Divider

  success: '#2E6F4E', // Muted Botanical Green
  successFill: '#2E6F4E',
  successSoft: '#EFF5F1',
  warning: '#8E6A32', // Muted Warm Ochre
  warningSoft: '#F9F5EE',
  error: '#9E4040', // Soft Muted Clay Red
  errorFill: '#9E4040',
  errorBorder: '#E4D2D2',
  errorSoft: '#F8F1F1',
  info: '#3E5E7A', // Muted Steel Blue
  infoSoft: '#F0F4F7',

  whatsapp: '#1E874B',
  whatsappDark: '#166D3B',

  overlay: 'rgba(18, 18, 18, 0.44)',
} as const;

export const DARK_COLORS: { [K in keyof typeof LIGHT_COLORS]: string } = {
  // Classic Minimal Dark — true graphite, charcoal & warm taupe
  primary: '#EBE7E0', // Warm Soft Off-White (14.27:1 on surface)
  primaryLight: '#D2CBC1', // Soft Warm Sand
  primaryDark: '#222120', // Sleek Matte Charcoal Card
  primaryFill: '#3E3A35', // Warm Taupe-Charcoal fill (11.28:1 with white text)
  primarySoft: '#242321', // Subtle Elevated Taupe Tint

  secondary: '#B8A896', // Muted Warm Taupe
  secondaryLight: '#DDD3C7', // Pale Warm Linen
  secondaryBorder: '#36332F', // Hairline Taupe-Gray
  secondaryDark: '#CBBBA8', // Crisp Warm Taupe Text (9.39:1 on surface)
  secondarySoft: '#201E1C', // Soft Dark Warm Tint

  background: '#101010', // Calm True Graphite
  surface: '#191919', // Clean Charcoal Card
  surfaceElevated: '#232323', // Elevated Graphite
  surfaceWarm: '#1F1F1F', // Subtle Input Fill

  text: '#F2F1EE', // Crisp Soft White (16.85:1 on bg)
  textMuted: '#A3A09A', // Balanced Neutral Gray
  textLight: '#74716C', // Muted Gray
  textInverse: '#FFFFFF',

  border: '#2A2927', // Delicate Hairline Border
  borderLight: '#21201E', // Subtle Divider

  success: '#68B48B', // Soft Muted Mint
  successFill: '#2E6A4A', // Deep Botanical fill
  successSoft: '#19261F',
  warning: '#D4AC6E', // Soft Warm Ochre
  warningSoft: '#262118',
  error: '#D97E7E', // Soft Clay Rose
  errorFill: '#8F3E3E', // Muted Clay fill
  errorBorder: '#473131', // Subtle Border
  errorSoft: '#261C1C',
  info: '#84AAC9', // Soft Steel Blue
  infoSoft: '#192229',

  whatsapp: '#2EA861',
  whatsappDark: '#238A4E',

  overlay: 'rgba(0, 0, 0, 0.68)',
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
