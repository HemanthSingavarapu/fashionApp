export interface User {
  id: number;
  name?: string | null;
  email: string;
  mobile?: string | null;
  role: 'USER' | 'ADMIN' | string;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface Category {
  id: number;
  name: string;
  description?: string | null;
  image?: string | null;
  active: boolean;
  createdAt?: string | null;
}

export interface Design {
  id: number;
  categoryId?: number | null;
  name: string;
  description?: string | null;
  price: number;
  imageUrl?: string | null;
  featured: boolean;
  active: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
  category?: Category | null;
}

export interface Measurement {
  id?: number | null;
  orderId?: number | null;
  userId?: number | null;
  bust?: number | string | null;
  waist?: number | string | null;
  shoulder?: number | string | null;
  blouseLength?: number | string | null;
  sleeveLength?: number | string | null;
  armhole?: number | string | null;
  frontNeck?: number | string | null;
  backNeck?: number | string | null;
  otherMeasurements?: string | null;
}

export interface OrderStatusHistory {
  id: number;
  orderId?: number | null;
  status: string;
  comment?: string | null;
  updatedBy?: string | null;
  createdAt?: string | null;
}

export type FittingMethod = 'SAVED' | 'CUSTOM' | 'SAMPLE_BLOUSE';
export type CourierOption = 'SELF' | 'BOUTIQUE';
export type PaymentType = 'FULL' | 'ADVANCE_20';

export interface Order {
  id: number;
  orderNumber: string;
  userId: number;
  designId?: number | null;
  customDesignName?: string | null;
  customDesignDetails?: string | null;
  amount: number;
  paidAmount?: number | null;
  balanceAmount?: number | null;
  courierOption?: string | null;
  paymentType?: string | null;
  transactionNumber?: string | null;
  paymentStatus: string;
  orderStatus: string;
  deliveryAddress?: string | null;
  specialInstructions?: string | null;
  measurementType?: string | null;
  sampleBlouseNotes?: string | null;
  refundStatus?: string | null;
  refundInitiatedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  user?: User | null;
  design?: Design | null;
  measurement?: Measurement | null;
  statusHistory?: OrderStatusHistory[];
}

export interface BannerSlide {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaRoute: 'Catalogue' | 'Studio' | 'TrackOrder';
  imageUrl?: string | null;
  localAsset?: number;
  accentColor: string;
}

export interface UpiPaymentInfo {
  upiId: string;
  payeeName: string;
  amount: number;
  orderNumber: string;
  upiUri: string;
  bankName: string;
  accountNo: string;
  ifsc: string;
  branch: string;
}

export interface CheckoutDraft {
  design?: Design | null;
  customDesignName?: string;
  customDesignDetails?: string;
  price: number;
  reorderFromOrder?: Order | null;
}

export interface SavedAddress {
  id: string;
  label: string; // Home, Work, Other, etc.
  recipientName?: string;
  phone?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

export interface SessionDevice {
  id: number;
  deviceInfo: string;
  lastActive: string;
}
