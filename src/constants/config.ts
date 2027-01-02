export const APP_CONFIG = {
  brandName: 'Ammaji Fashions',
  tagline: 'Bespoke Bridal & Silk Blouse Atelier',
  location: 'Visakhapatnam, Andhra Pradesh',
  address: 'Dwaraka Nagar, Main Road, Visakhapatnam - 530016',
  apiUrl: process.env.EXPO_PUBLIC_API_URL || 'https://ammaji-backend.onrender.com/api',
  boutiquePhone: '918341085629',
  supportEmail: 'hello@ammajifashions.in',
  // Set EXPO_PUBLIC_PIXABAY_KEY in .env to enable live Pixabay image search inside Admin Portal
  pixabayApiKey: process.env.EXPO_PUBLIC_PIXABAY_KEY || '',

  // Free Merchant UPI (PhonePe / GPay for Business) & Bank Details
  // Update these values once you share your live merchant UPI ID / bank details
  upiVpa: 'ammajifashions@upi',
  upiPayeeName: 'Ammaji Fashions',
  bankName: 'Federal Bank',
  bankAccountNo: '77770113307348',
  bankIfsc: 'FDRL0007777',
  bankBranch: 'Visakhapatnam Main Branch',

  // Fast silent sync fallback (WebSocket pushes updates in <1s; polling covers dropped sockets)
  realtimeSyncIntervalMs: 4000,

  // Payment screen timeout (seconds)
  paymentTimeoutSeconds: 300, // 5 minutes
} as const;

export interface OrderStageDef {
  key: string;
  label: string;
  shortLabel: string;
  desc: string;
  icon: string;
}

export const ORDER_STAGES: OrderStageDef[] = [
  {
    key: 'PAYMENT_CONFIRMED',
    label: 'Order Confirmed & Payment Verified',
    shortLabel: 'Confirmed',
    desc: 'Payment verified & tailoring slot reserved',
    icon: 'checkmark-circle-outline',
  },
  {
    key: 'MATERIAL_AWAITING',
    label: 'Awaiting Saree Cloth',
    shortLabel: 'Awaiting Cloth',
    desc: 'Please courier or hand over fabric via pickup slot',
    icon: 'time-outline',
  },
  {
    key: 'MATERIAL_RECEIVED',
    label: 'Fabric Received at Workshop',
    shortLabel: 'Cloth Received',
    desc: 'Saree fabric inspected, steam-pressed & logged',
    icon: 'cube-outline',
  },
  {
    key: 'DESIGNING_IN_PROGRESS',
    label: 'Embroidery & Pattern Designing',
    shortLabel: 'Designing',
    desc: 'Precision neck tracing & Maggam/Aari marking',
    icon: 'color-palette-outline',
  },
  {
    key: 'STITCHING_IN_PROGRESS',
    label: 'Stitching & Handwork',
    shortLabel: 'Stitching',
    desc: 'Master artisans crafting your custom fit',
    icon: 'cut-outline',
  },
  {
    key: 'QUALITY_CHECK',
    label: 'Quality & Fit Inspection',
    shortLabel: 'QC Check',
    desc: 'Seam strength, lining & embroidery inspection',
    icon: 'shield-checkmark-outline',
  },
  {
    key: 'READY_FOR_DELIVERY',
    label: 'Ready for Delivery / Dispatch',
    shortLabel: 'Ready',
    desc: 'Packed in signature Ammaji Fashions gift box',
    icon: 'gift-outline',
  },
  {
    key: 'SHIPPED',
    label: 'Shipped / Out for Delivery',
    shortLabel: 'Shipped',
    desc: 'Dispatched with live courier or valet delivery',
    icon: 'bicycle-outline',
  },
  {
    key: 'DELIVERED',
    label: 'Delivered to Doorstep',
    shortLabel: 'Delivered',
    desc: 'Completed — thank you for choosing Ammaji Fashions!',
    icon: 'home-outline',
  },
];

export const STATUS_RANK: Record<string, number> = {
  ORDER_PLACED: 0,
  PAYMENT_UNDER_REVIEW: 0,
  PAYMENT_REJECTED: -1,
  PAYMENT_CONFIRMED: 0,
  MATERIAL_AWAITING: 1,
  MATERIAL_RECEIVED: 2,
  DESIGNING_IN_PROGRESS: 3,
  STITCHING_IN_PROGRESS: 4,
  QUALITY_CHECK: 5,
  READY_FOR_DELIVERY: 6,
  SHIPPED: 7,
  OUT_FOR_DELIVERY: 7,
  DELIVERED: 8,
  CANCELLED: -2,
};

export const PICKUP_TIME_SLOTS = [
  '10:00 AM - 12:00 PM',
  '12:00 PM - 02:00 PM',
  '03:00 PM - 05:00 PM',
  '05:00 PM - 07:00 PM',
];

export const PRICE_FILTERS = [
  { key: 'ALL', label: 'All Prices', min: 0, max: Infinity },
  { key: 'UNDER_1500', label: 'Under ₹1,500', min: 0, max: 1500 },
  { key: '1500_3000', label: '₹1,500 – ₹3,000', min: 1500, max: 3000 },
  { key: 'ABOVE_3000', label: '₹3,000+', min: 3000, max: Infinity },
] as const;

export interface CheckoutAddon {
  id: string;
  label: string;
  desc: string;
  price: number;
  icon: string;
}

export const CHECKOUT_ADDONS: CheckoutAddon[] = [
  {
    id: 'tassels',
    label: 'Handmade Silk Tassels (Latkans)',
    desc: 'Custom color-matched beaded back latkans',
    price: 250,
    icon: 'sparkles-outline',
  },
  {
    id: 'fall_pico',
    label: 'Saree Fall & Pico',
    desc: 'Pre-shrunk cotton fall with neat edge pico',
    price: 200,
    icon: 'cut-outline',
  },
  {
    id: 'concealed_zip',
    label: 'Concealed Side Zip',
    desc: 'Invisible side seam zipper for smooth drape',
    price: 150,
    icon: 'lock-closed-outline',
  },
  {
    id: 'matching_potli',
    label: 'Matching Fabric Potli Bag',
    desc: 'Drawstring bridal pouch stitched from leftover zari',
    price: 450,
    icon: 'bag-handle-outline',
  },
];

export const ALTERATION_AREAS = [
  'Bust tight / loose',
  'Waist tight / loose',
  'Sleeve length / tightness',
  'Shoulder slipping',
  'Neck depth adjustment',
  'Hooks / Dori / Zip',
] as const;

export function formatINR(amount?: number | null): string {
  const val = Number(amount || 0);
  return `₹${Math.round(val).toLocaleString('en-IN')}`;
}

export function formatStatusLabel(status?: string | null): string {
  if (!status) return 'Pending';
  return status
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (l) => l.toUpperCase());
}
