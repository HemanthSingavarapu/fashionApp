export interface StudioOption {
  name: string;
  price: number;
  desc: string;
  icon: string;
}

export interface ColorSwatch {
  name: string;
  hex: string;
  darkHex: string;
  label: string;
}

export interface FabricSwatch {
  id: string;
  name: string;
  tag: string;
  feel: string;
  bestFor: string;
  baseHex: string;
  accentHex: string;
}

export const STUDIO_BASE_PRICE = 1200;
export const PADDING_PRICE = 250;
export const GOLD_PIPING_PRICE = 150;

export const COLOR_SWATCHES: ColorSwatch[] = [
  { name: 'Bridal Crimson', hex: '#9B2335', darkHex: '#6E1422', label: 'Crimson' },
  { name: 'Royal Emerald', hex: '#0F5132', darkHex: '#083320', label: 'Emerald' },
  { name: 'Peacock Blue', hex: '#1E3A8A', darkHex: '#122359', label: 'Peacock' },
  { name: 'Rani Magenta', hex: '#BE185D', darkHex: '#7E103E', label: 'Rani Pink' },
  { name: 'Imperial Gold', hex: '#B45309', darkHex: '#78350F', label: 'Mustard' },
  { name: 'Midnight Velvet', hex: '#1F2937', darkHex: '#111827', label: 'Black' },
  { name: 'Temple Rust', hex: '#C2410C', darkHex: '#7C2D12', label: 'Rust' },
  { name: 'Regal Purple', hex: '#6B21A8', darkHex: '#471470', label: 'Purple' },
];

export const FRONT_NECK_OPTIONS: StudioOption[] = [
  {
    name: 'Sweetheart Neck',
    price: 150,
    desc: 'Flattering heart curve ideal for bridal & silk sarees',
    icon: 'heart-outline',
  },
  {
    name: 'Royal Boat Neck',
    price: 120,
    desc: 'High elegant horizontal drop for Kanjeevaram pattu',
    icon: 'ribbon-outline',
  },
  {
    name: 'Classic Deep Round',
    price: 0,
    desc: 'Timeless traditional round cut with easy comfort',
    icon: 'ellipse-outline',
  },
  {
    name: 'Deep V Plunge',
    price: 100,
    desc: 'Modern sleek neckline that elongates the silhouette',
    icon: 'chevron-down-outline',
  },
  {
    name: 'Queen Anne Cut',
    price: 220,
    desc: 'Regal vintage neckline with sculpted shoulders',
    icon: 'diamond-outline',
  },
  {
    name: 'High Mandarin Collar',
    price: 250,
    desc: 'Contemporary bandhgala collar with concealed hooks',
    icon: 'shirt-outline',
  },
];

export const BACK_DESIGN_OPTIONS: StudioOption[] = [
  {
    name: 'Deep Back with Dori & Tassels',
    price: 200,
    desc: 'Dramatic deep U back tied with handmade latkans',
    icon: 'sparkles-outline',
  },
  {
    name: 'Backless with Multi-Strings',
    price: 350,
    desc: 'Bold crisscross dori strings with secure side boning',
    icon: 'git-compare-outline',
  },
  {
    name: 'Lotus / Drop Cutout',
    price: 300,
    desc: 'Artistic temple teardrop cutout at center back',
    icon: 'water-outline',
  },
  {
    name: 'Potli Button Row',
    price: 250,
    desc: 'Hand-sewn fabric potli buttons down the back seam',
    icon: 'ellipsis-vertical-circle-outline',
  },
  {
    name: 'Keyhole Window with Button',
    price: 180,
    desc: 'Chic oval keyhole opening with loop clasp',
    icon: 'key-outline',
  },
  {
    name: 'Classic Modest U',
    price: 0,
    desc: 'Comfortable 7–8 inch modest back drop',
    icon: 'moon-outline',
  },
];

export const SLEEVE_OPTIONS: StudioOption[] = [
  {
    name: 'Elbow Length with Border',
    price: 200,
    desc: '10–11 inch sleeve highlighting saree zari border',
    icon: 'resize-outline',
  },
  {
    name: 'Classic Short Sleeves (5")',
    price: 80,
    desc: 'Traditional short sleeve with clean hem finish',
    icon: 'cut-outline',
  },
  {
    name: 'Sleeveless / Wide Straps',
    price: 0,
    desc: 'Modern sleeveless finish with concealed piping',
    icon: 'sunny-outline',
  },
  {
    name: 'Puff / Princess Balloon Sleeves',
    price: 320,
    desc: 'Vintage pleated shoulder with snug zari cuff',
    icon: 'flower-outline',
  },
  {
    name: 'Full Length Sheer Sleeves',
    price: 400,
    desc: 'Translucent net/organza sleeve with wrist cuff',
    icon: 'hand-left-outline',
  },
];

export const FABRIC_SWATCHES: FabricSwatch[] = [
  {
    id: 'Kanjeevaram / Banarasi Silk',
    name: 'Kanjeevaram & Banarasi Silk',
    tag: 'Bridal Brocade',
    feel: 'Opulent woven gold zari buttas with metallic luster',
    bestFor: 'Grand weddings & heavy pattu sarees',
    baseHex: '#78350F',
    accentHex: '#F59E0B',
  },
  {
    id: 'Raw Silk / Chanderi',
    name: 'Raw Silk & Chanderi',
    tag: 'Crisp Slub Sheen',
    feel: 'Organic slub texture with rich satin sheen',
    bestFor: 'Festive occasions & temple drapes',
    baseHex: '#831843',
    accentHex: '#F472B6',
  },
  {
    id: 'Pure Organza / Tissue Silk',
    name: 'Organza & Tissue Silk',
    tag: 'Airy Shimmer',
    feel: 'Featherlight sheer weave with soft shimmer',
    bestFor: 'Receptions & pastel sarees',
    baseHex: '#312E81',
    accentHex: '#818CF8',
  },
  {
    id: 'Velvet with Zari Borders',
    name: 'Royal Velvet with Zari',
    tag: 'Plush Matte',
    feel: 'Deep light-absorbing pile with warm richness',
    bestFor: 'Winter weddings & grand lehengas',
    baseHex: '#18181B',
    accentHex: '#FBBF24',
  },
  {
    id: 'Handloom Cotton / Linen',
    name: 'Handloom Cotton & Linen',
    tag: 'Artisanal Weave',
    feel: 'Breathable structured cotton for daily comfort',
    bestFor: 'Workwear & summer silk-cotton sarees',
    baseHex: '#064E3B',
    accentHex: '#34D399',
  },
];

export const LINING_OPTIONS = [
  'Double Pre-Washed Cotton',
  'Pure Mulmul Cotton Lining',
  'Soft Satin Silk Lining',
];

export const PIPING_OPTIONS = [
  'Gold Zari Contrast Piping',
  'Matching Self-Fabric Piping',
];
