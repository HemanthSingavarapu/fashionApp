import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { extractApiError } from '../services/api';
import { APP_CONFIG, formatStatusLabel } from '../constants/config';
import {
  FALLBACK_BANNERS,
  FALLBACK_CATEGORIES,
  FALLBACK_DESIGNS,
} from '../constants/fallbackData';
import {
  BannerSlide,
  Category,
  Design,
  Measurement,
  Order,
  SavedAddress,
} from '../types';
import { useAuth } from './AuthContext';
import {
  initNotifications,
  requestNotificationPermission,
  scheduleOrderStatusNotification,
} from '../services/notifications';
import type { OrderToastData } from '../components/OrderStatusToast';

const LOCAL_WISHLIST_KEY = '@ammaji_wishlist';
const LOCAL_MEASUREMENTS_KEY = '@ammaji_measurements';
const LOCAL_ORDERS_KEY = '@ammaji_demo_orders';
const LOCAL_BANNERS_KEY = '@ammaji_banners';
const LOCAL_ADDRESSES_KEY = '@ammaji_saved_addresses';
const LOCAL_NOTIF_PREF_KEY = '@ammaji_notifications_enabled';

interface CreateOrderInput {
  designId?: number | null;
  design?: Design | null;
  customDesignName?: string;
  customDesignDetails?: string;
  deliveryAddress: string;
  specialInstructions?: string;
  measurementType: 'CUSTOM' | 'SAMPLE_BLOUSE';
  sampleBlouseNotes?: string;
  measurement?: Measurement | null;
  courierOption: 'SELF' | 'BOUTIQUE';
  amount: number;
  paymentType: 'FULL' | 'ADVANCE_20';
  pickupSlot?: string;
}

interface StoreContextValue {
  categories: Category[];
  designs: Design[];
  banners: BannerSlide[];
  wishlistIds: number[];
  savedMeasurement: Measurement | null;
  savedAddresses: SavedAddress[];
  myOrders: Order[];
  allOrders: Order[];
  syncing: boolean;
  refreshingOrders: boolean;
  lastSyncedAt: Date | null;
  isLiveBackend: boolean;
  orderToast: OrderToastData | null;
  dismissOrderToast: () => void;
  notificationsEnabled: boolean;
  notifPrefLoaded: boolean;
  setNotificationsEnabled: (enabled: boolean) => Promise<void>;
  dismissedPillKey: string | null;
  dismissActivePill: (key: string) => void;
  refreshCatalogue: (silent?: boolean) => Promise<void>;
  refreshOrders: (showSpinner?: boolean) => Promise<void>;
  refreshAllAdminOrders: () => Promise<void>;
  toggleWishlist: (design: Design) => Promise<void>;
  saveMeasurements: (data: Measurement) => Promise<{ success: boolean; error?: string }>;
  addOrUpdateAddress: (
    addr: Omit<SavedAddress, 'id'> & { id?: string }
  ) => Promise<SavedAddress>;
  deleteAddress: (id: string) => Promise<void>;
  setDefaultAddress: (id: string) => Promise<void>;
  createOrder: (input: CreateOrderInput) => Promise<{ order?: Order; error?: string }>;
  recordDemoPayment: (
    orderId: number,
    txnRef: string,
    paymentType: 'FULL' | 'ADVANCE_20',
    paidAmount: number,
    balanceAmount: number
  ) => Promise<Order | null>;
  submitUtr: (
    orderId: number,
    utrNumber: string,
    paymentType: 'FULL' | 'ADVANCE_20'
  ) => Promise<{ success: boolean; error?: string }>;
  payOrderBalance: (
    orderId: number,
    txnRef: string
  ) => Promise<{ success: boolean; error?: string }>;
  requestOrderAlteration: (
    orderId: number,
    areas: string[],
    transit: 'PICKUP' | 'DROP',
    notes?: string
  ) => Promise<{ success: boolean; error?: string }>;
  cancelOrder: (orderId: number) => Promise<{ success: boolean; error?: string }>;
  trackOrderByNumber: (orderNumber: string) => Promise<{ order?: Order; error?: string }>;
  // Admin actions
  adminVerifyPayment: (orderId: number) => Promise<{ success: boolean; error?: string }>;
  adminRejectPayment: (
    orderId: number,
    reason: string
  ) => Promise<{ success: boolean; error?: string }>;
  adminUpdateOrderStatus: (
    orderId: number,
    status: string,
    comment: string
  ) => Promise<{ success: boolean; error?: string }>;
  adminAddCategory: (
    name: string,
    description: string
  ) => Promise<{ success: boolean; error?: string }>;
  adminUpdateCategory: (
    id: number,
    name: string,
    description: string
  ) => Promise<{ success: boolean; error?: string }>;
  adminDeleteCategory: (id: number) => Promise<{ success: boolean; error?: string }>;
  adminAddDesign: (design: {
    name: string;
    price: number;
    description: string;
    imageUrl: string;
    categoryId: number | null;
    featured: boolean;
  }) => Promise<{ success: boolean; error?: string }>;
  adminUpdateDesign: (
    id: number,
    design: {
      name: string;
      price: number;
      description: string;
      imageUrl: string;
      categoryId: number | null;
      featured: boolean;
    }
  ) => Promise<{ success: boolean; error?: string }>;
  adminDeleteDesign: (id: number) => Promise<{ success: boolean; error?: string }>;
  adminAddBanner: (banner: Omit<BannerSlide, 'id'>) => Promise<{ success: boolean; error?: string }>;
  adminDeleteBanner: (id: string) => Promise<{ success: boolean; error?: string }>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function makeDemoOrderNumber(): string {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(
    d.getDate()
  ).padStart(2, '0')}`;
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `BL${ymd}${rand}`;
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, token, isDemoSession, updateLocalProfile } = useAuth();

  const [categories, setCategories] = useState<Category[]>(FALLBACK_CATEGORIES);
  const [designs, setDesigns] = useState<Design[]>(FALLBACK_DESIGNS);
  const [banners, setBanners] = useState<BannerSlide[]>(FALLBACK_BANNERS);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [savedMeasurement, setSavedMeasurement] = useState<Measurement | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [refreshingOrders, setRefreshingOrders] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [isLiveBackend, setIsLiveBackend] = useState(false);
  const [orderToast, setOrderToast] = useState<OrderToastData | null>(null);
  const [notificationsEnabled, setNotificationsEnabledState] = useState(true);
  const [notifPrefLoaded, setNotifPrefLoaded] = useState(false);
  const [dismissedPillKey, setDismissedPillKey] = useState<string | null>(null);

  const notificationsEnabledRef = useRef(true);
  const prevOrderStatuses = useRef<Record<string, string>>({});
  const lastUserIdRef = useRef<number | null>(null);
  const appStateRef = useRef(AppState.currentState);

  const lastDesignSig = useRef('');
  const lastCatSig = useRef('');
  const lastBannerSig = useRef('');

  const setNotificationsEnabled = useCallback(async (enabled: boolean) => {
    notificationsEnabledRef.current = enabled;
    setNotificationsEnabledState(enabled);
    if (!enabled) {
      setOrderToast(null);
    } else {
      setDismissedPillKey(null);
      requestNotificationPermission().catch(() => {});
    }
    try {
      await AsyncStorage.setItem(LOCAL_NOTIF_PREF_KEY, enabled ? '1' : '0');
    } catch {
      // non-fatal
    }
  }, []);

  const dismissActivePill = useCallback((key: string) => {
    setDismissedPillKey(key);
  }, []);

  const checkOrderStatusChanges = useCallback((list: Order[]) => {
    const prev = prevOrderStatuses.current;
    const hadBaseline = Object.keys(prev).length > 0;
    const next: Record<string, string> = {};
    for (const o of list) {
      next[o.orderNumber] = o.orderStatus;

      if (o.orderStatus === 'DELIVERED') {
        setOrderToast((curr) => (curr?.orderNumber === o.orderNumber ? null : curr));
        continue;
      }

      if (
        notificationsEnabledRef.current &&
        hadBaseline &&
        prev[o.orderNumber] &&
        prev[o.orderNumber] !== o.orderStatus
      ) {
        const label = formatStatusLabel(o.orderStatus);
        setOrderToast({
          orderNumber: o.orderNumber,
          statusLabel: label,
        });
        scheduleOrderStatusNotification(o.orderNumber, label).catch(() => {});
      }
    }
    prevOrderStatuses.current = next;
  }, []);

  // Load app-level preferences & initial local cache
  useEffect(() => {
    initNotifications();
    const hydrate = async () => {
      try {
        const [bn, notif] = await AsyncStorage.multiGet([
          LOCAL_BANNERS_KEY,
          LOCAL_NOTIF_PREF_KEY,
        ]);
        if (notif[1] === '0') {
          notificationsEnabledRef.current = false;
          setNotificationsEnabledState(false);
        }
        if (bn[1]) {
          const customBanners = JSON.parse(bn[1]) as BannerSlide[];
          if (Array.isArray(customBanners) && customBanners.length > 0) {
            setBanners([...customBanners, ...FALLBACK_BANNERS]);
          }
        }
      } catch {
        // ignore storage errors
      } finally {
        setNotifPrefLoaded(true);
      }
    };
    hydrate();
  }, []);

  // Reset and re-hydrate user-scoped state whenever the signed-in user changes or logs out
  useEffect(() => {
    const currentId = user?.id ?? null;
    if (lastUserIdRef.current !== currentId) {
      lastUserIdRef.current = currentId;
      prevOrderStatuses.current = {};
      setOrderToast(null);
      setDismissedPillKey(null);
      setWishlistIds([]);
      setSavedMeasurement(null);
      setSavedAddresses([]);
      setMyOrders([]);
      setAllOrders([]);
    }

    if (!user) return;

    const hydrateUserScoped = async () => {
      try {
        const [wl, ms, ord, addr] = await AsyncStorage.multiGet([
          LOCAL_WISHLIST_KEY,
          LOCAL_MEASUREMENTS_KEY,
          LOCAL_ORDERS_KEY,
          LOCAL_ADDRESSES_KEY,
        ]);
        if (wl[1]) setWishlistIds(JSON.parse(wl[1]));
        if (ms[1]) setSavedMeasurement(JSON.parse(ms[1]));
        if (addr[1]) setSavedAddresses(JSON.parse(addr[1]));
        if (ord[1] && isDemoSession) {
          const parsed = JSON.parse(ord[1]) as Order[];
          setMyOrders(parsed);
          setAllOrders(parsed);
        }
      } catch {
        // ignore corrupted storage
      }
    };
    hydrateUserScoped();
  }, [user, isDemoSession]);

  const refreshCatalogue = useCallback(async (silent = false) => {
    if (!silent) setSyncing(true);
    try {
      const bust = { _t: Date.now() };
      const [catRes, desRes, banRes] = await Promise.allSettled([
        api.get<Category[]>('/categories', { timeout: 10000, params: bust }),
        api.get<Design[]>('/designs', { timeout: 10000, params: bust }),
        api.get<
          Array<{
            id: number;
            badge?: string;
            title: string;
            subtitle?: string;
            ctaLabel?: string;
            ctaRoute?: string;
            imageUrl?: string;
          }>
        >('/banners', { timeout: 10000, params: bust }),
      ]);

      const anySuccess =
        catRes.status === 'fulfilled' ||
        desRes.status === 'fulfilled' ||
        banRes.status === 'fulfilled';
      setIsLiveBackend(anySuccess);

      if (
        catRes.status === 'fulfilled' &&
        Array.isArray(catRes.value.data) &&
        catRes.value.data.length > 0
      ) {
        const sig = catRes.value.data.map((c) => `${c.id}:${c.name}:${c.active}`).join('|');
        if (sig !== lastCatSig.current) {
          lastCatSig.current = sig;
          setCategories(catRes.value.data);
        }
      }
      if (
        desRes.status === 'fulfilled' &&
        Array.isArray(desRes.value.data) &&
        desRes.value.data.length > 0
      ) {
        const sig = desRes.value.data
          .map(
            (d) =>
              `${d.id}:${d.name}:${d.price}:${d.categoryId}:${d.imageUrl || ''}:${d.featured}`
          )
          .join('|');
        if (sig !== lastDesignSig.current) {
          lastDesignSig.current = sig;
          setDesigns(desRes.value.data);
        }
      }
      if (
        banRes.status === 'fulfilled' &&
        Array.isArray(banRes.value.data) &&
        banRes.value.data.length > 0
      ) {
        const sig = banRes.value.data
          .map((b) => `${b.id}:${b.title}:${b.imageUrl || ''}`)
          .join('|');
        if (sig !== lastBannerSig.current) {
          lastBannerSig.current = sig;
          const mapped: BannerSlide[] = banRes.value.data.map((b) => ({
            id: String(b.id),
            badge: b.badge || 'New Collection',
            title: b.title,
            subtitle: b.subtitle || '',
            ctaLabel: b.ctaLabel || 'Explore Designs',
            ctaRoute:
              b.ctaRoute === 'Studio' || b.ctaRoute === 'TrackOrder' ? b.ctaRoute : 'Catalogue',
            imageUrl: b.imageUrl || null,
            accentColor: '#B5924C',
          }));
          setBanners(mapped);
        }
      }
      if (anySuccess) setLastSyncedAt(new Date());
    } finally {
      if (!silent) setSyncing(false);
    }
  }, []);

  const refreshOrders = useCallback(
    async (showSpinner = false) => {
      if (!user) {
        setMyOrders([]);
        return;
      }
      if (showSpinner) setRefreshingOrders(true);
      try {
        if (isDemoSession) {
          const stored = await AsyncStorage.getItem(LOCAL_ORDERS_KEY);
          if (stored) {
            const parsed = JSON.parse(stored) as Order[];
            checkOrderStatusChanges(parsed);
            setMyOrders(parsed);
          }
          return;
        }
        const res = await api.get<Order[]>('/orders/my-orders');
        checkOrderStatusChanges(res.data);
        setMyOrders(res.data);
      } catch {
        // Keep existing orders
      } finally {
        if (showSpinner) setRefreshingOrders(false);
      }
    },
    [user, isDemoSession, checkOrderStatusChanges]
  );

  const refreshAllAdminOrders = useCallback(async () => {
    if (!user) {
      setAllOrders([]);
      return;
    }
    if (isDemoSession) {
      const stored = await AsyncStorage.getItem(LOCAL_ORDERS_KEY);
      if (stored) setAllOrders(JSON.parse(stored));
      return;
    }
    try {
      const res = await api.get<Order[]>('/admin/orders');
      setAllOrders(res.data);
    } catch {
      // keep existing orders
    }
  }, [user, isDemoSession]);

  const refreshUserData = useCallback(async () => {
    if (!user || !token || isDemoSession) return;
    try {
      const [wlRes, msRes] = await Promise.allSettled([
        api.get<Design[]>('/wishlist'),
        api.get<Measurement | null>('/users/me/measurements'),
      ]);
      if (wlRes.status === 'fulfilled' && Array.isArray(wlRes.value.data)) {
        const ids = wlRes.value.data.map((d) => d.id);
        setWishlistIds(ids);
        await AsyncStorage.setItem(LOCAL_WISHLIST_KEY, JSON.stringify(ids));
      }
      if (msRes.status === 'fulfilled' && msRes.value.data) {
        setSavedMeasurement(msRes.value.data);
        await AsyncStorage.setItem(LOCAL_MEASUREMENTS_KEY, JSON.stringify(msRes.value.data));
      }
    } catch {
      // silent
    }
  }, [user, token, isDemoSession]);

  // Refs so WebSocket + polling interval stay stable without tearing down on every render
  const userRef = useRef(user);
  const refreshOrdersRef = useRef(refreshOrders);
  const refreshAdminRef = useRef(refreshAllAdminOrders);
  useEffect(() => {
    userRef.current = user;
    refreshOrdersRef.current = refreshOrders;
    refreshAdminRef.current = refreshAllAdminOrders;
  }, [user, refreshOrders, refreshAllAdminOrders]);

  // Initial sync + stable WebSocket push + foreground-only polling
  useEffect(() => {
    refreshCatalogue(false);

    const interval = setInterval(() => {
      if (appStateRef.current !== 'active') return;
      refreshCatalogue(true);
      if (userRef.current) refreshOrdersRef.current(false);
    }, APP_CONFIG.realtimeSyncIntervalMs);

    const baseWs = APP_CONFIG.apiUrl.replace(/\/+$/, '').replace(/\/api$/, '').replace(/^http/, 'ws');
    const wsUrl = `${baseWs}/ws/live`;
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let unmounted = false;

    const connectWs = () => {
      if (unmounted) return;
      try {
        ws = new WebSocket(wsUrl);
        ws.onmessage = (e) => {
          try {
            const msg = JSON.parse(e.data as string);
            const ev = msg?.event;
            if (
              ev === 'designs_updated' ||
              ev === 'categories_updated' ||
              ev === 'banners_updated'
            ) {
              refreshCatalogue(true);
            } else if (ev === 'order_updated' && userRef.current) {
              refreshOrdersRef.current(false);
              if (userRef.current.role === 'ADMIN') refreshAdminRef.current();
            }
          } catch {
            // ignore non-JSON frames
          }
        };
        ws.onclose = () => {
          if (!unmounted) reconnectTimer = setTimeout(connectWs, 4500);
        };
        ws.onerror = () => {
          try {
            ws?.close();
          } catch {
            // ignore
          }
        };
      } catch {
        if (!unmounted) reconnectTimer = setTimeout(connectWs, 6000);
      }
    };
    connectWs();

    const appSub = AppState.addEventListener('change', (state) => {
      appStateRef.current = state;
      if (state === 'active') {
        refreshCatalogue(true);
        if (userRef.current) refreshOrdersRef.current(false);
      }
    });

    return () => {
      unmounted = true;
      clearInterval(interval);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      appSub.remove();
      try {
        ws?.close();
      } catch {
        // ignore
      }
    };
  }, [refreshCatalogue]);

  useEffect(() => {
    if (user) {
      refreshUserData();
      refreshOrders(false);
      if (user.role === 'ADMIN') refreshAllAdminOrders();
    }
  }, [user, refreshUserData, refreshOrders, refreshAllAdminOrders]);

  const persistDemoOrders = useCallback(async (next: Order[]) => {
    setMyOrders(next);
    setAllOrders(next);
    await AsyncStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(next));
  }, []);

  const toggleWishlist = useCallback(
    async (design: Design) => {
      const exists = wishlistIds.includes(design.id);
      const next = exists
        ? wishlistIds.filter((id) => id !== design.id)
        : [design.id, ...wishlistIds];
      setWishlistIds(next);
      await AsyncStorage.setItem(LOCAL_WISHLIST_KEY, JSON.stringify(next));

      if (user && !isDemoSession) {
        try {
          if (exists) {
            await api.delete(`/wishlist/${design.id}`);
          } else {
            await api.post(`/wishlist/${design.id}`);
          }
        } catch {
          // Keep optimistic state if offline
        }
      }
    },
    [wishlistIds, user, isDemoSession]
  );

  const saveMeasurements = useCallback(
    async (data: Measurement): Promise<{ success: boolean; error?: string }> => {
      if (user && !isDemoSession) {
        try {
          const res = await api.post<Measurement>('/users/me/measurements', data);
          setSavedMeasurement(res.data);
          await AsyncStorage.setItem(LOCAL_MEASUREMENTS_KEY, JSON.stringify(res.data));
          return { success: true };
        } catch (err) {
          return {
            success: false,
            error: extractApiError(err, 'Could not save measurements to server.'),
          };
        }
      }
      setSavedMeasurement(data);
      await AsyncStorage.setItem(LOCAL_MEASUREMENTS_KEY, JSON.stringify(data));
      return { success: true };
    },
    [user, isDemoSession]
  );

  const createOrder = useCallback(
    async (input: CreateOrderInput): Promise<{ order?: Order; error?: string }> => {
      const expectedPaid =
        input.paymentType === 'ADVANCE_20' ? Math.round(input.amount * 0.2) : input.amount;
      const expectedBalance = Math.max(0, input.amount - expectedPaid);

      const notesCombined = [
        input.pickupSlot ? `[Pickup Slot: ${input.pickupSlot}]` : '',
        input.specialInstructions || '',
      ]
        .filter(Boolean)
        .join('\n');

      if (!isDemoSession) {
        try {
          const res = await api.post<Order>('/orders', {
            designId: input.designId ?? null,
            customDesignName: input.customDesignName ?? null,
            customDesignDetails: input.customDesignDetails ?? null,
            deliveryAddress: input.deliveryAddress,
            specialInstructions: notesCombined,
            measurementType: input.measurementType,
            sampleBlouseNotes: input.sampleBlouseNotes || '',
            measurement: input.measurementType === 'CUSTOM' ? input.measurement : null,
            courierOption: input.courierOption,
            amount: input.amount,
            paymentType: input.paymentType,
            paidAmount: expectedPaid,
            balanceAmount: expectedBalance,
          });
          await refreshOrders(false);
          return { order: res.data };
        } catch (err) {
          return {
            error: extractApiError(
              err,
              'Could not place your order right now. Please check your connection and try again.'
            ),
          };
        }
      }

      const nowIso = new Date().toISOString();
      const newOrder: Order = {
        id: Date.now(),
        orderNumber: makeDemoOrderNumber(),
        userId: user?.id || 9002,
        designId: input.designId ?? null,
        design: input.design ?? null,
        customDesignName: input.customDesignName ?? null,
        customDesignDetails: input.customDesignDetails ?? null,
        amount: input.amount,
        paidAmount: expectedPaid,
        balanceAmount: expectedBalance,
        courierOption: input.courierOption,
        paymentType: input.paymentType,
        paymentStatus: 'PENDING',
        orderStatus: 'ORDER_PLACED',
        deliveryAddress: input.deliveryAddress,
        specialInstructions: notesCombined,
        measurementType: input.measurementType,
        sampleBlouseNotes: input.sampleBlouseNotes,
        measurement: input.measurementType === 'CUSTOM' ? input.measurement : null,
        user: user ?? undefined,
        createdAt: nowIso,
        updatedAt: nowIso,
        statusHistory: [
          {
            id: Date.now(),
            status: 'ORDER_PLACED',
            comment: 'Order created. Awaiting payment confirmation.',
            updatedBy: user?.name || 'Customer',
            createdAt: nowIso,
          },
        ],
      };

      const next = [newOrder, ...myOrders];
      await persistDemoOrders(next);
      return { order: newOrder };
    },
    [isDemoSession, user, myOrders, refreshOrders, persistDemoOrders]
  );

  const recordDemoPayment = useCallback(
    async (
      orderId: number,
      txnRef: string,
      paymentType: 'FULL' | 'ADVANCE_20',
      paidAmount: number,
      balanceAmount: number
    ): Promise<Order | null> => {
      const nowIso = new Date().toISOString();
      let updatedOrder: Order | null = null;
      const next = myOrders.map((o) => {
        if (o.id !== orderId) return o;
        updatedOrder = {
          ...o,
          paymentType,
          paidAmount,
          balanceAmount,
          transactionNumber: txnRef,
          paymentStatus: 'SUCCESS',
          orderStatus: 'PAYMENT_CONFIRMED',
          updatedAt: nowIso,
          statusHistory: [
            {
              id: Date.now(),
              orderId: o.id,
              status: 'PAYMENT_CONFIRMED',
              comment: `Payment received (Ref: ${txnRef}). Tailoring slot reserved.`,
              updatedBy: 'SYSTEM',
              createdAt: nowIso,
            },
            ...(o.statusHistory || []),
          ],
        };
        return updatedOrder;
      });
      await persistDemoOrders(next);
      return updatedOrder;
    },
    [myOrders, persistDemoOrders]
  );

  const submitUtr = useCallback(
    async (
      orderId: number,
      utrNumber: string,
      paymentType: 'FULL' | 'ADVANCE_20'
    ): Promise<{ success: boolean; error?: string }> => {
      const cleanUtr = utrNumber.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
      if (cleanUtr.length < 12 || cleanUtr.length > 22) {
        return {
          success: false,
          error: 'UTR must be between 12 and 22 alphanumeric characters.',
        };
      }

      if (!isDemoSession) {
        try {
          await api.post('/payments/submit-utr', { orderId, utrNumber: cleanUtr, paymentType });
          await refreshOrders(false);
          return { success: true };
        } catch (err) {
          return {
            success: false,
            error: extractApiError(err, 'Could not submit UTR right now. Please try again.'),
          };
        }
      }

      const nowIso = new Date().toISOString();
      const updated = myOrders.map((o) => {
        if (o.id !== orderId) return o;
        const paid = paymentType === 'ADVANCE_20' ? Math.round(o.amount * 0.2) : o.amount;
        return {
          ...o,
          paymentType,
          paidAmount: paid,
          balanceAmount: Math.max(0, o.amount - paid),
          transactionNumber: cleanUtr,
          paymentStatus: 'UNDER_REVIEW',
          orderStatus: 'PAYMENT_UNDER_REVIEW',
          updatedAt: nowIso,
          statusHistory: [
            {
              id: Date.now(),
              orderId: o.id,
              status: 'PAYMENT_UNDER_REVIEW',
              comment: `Submitted UPI UTR: ${cleanUtr}. Awaiting boutique verification.`,
              updatedBy: 'CUSTOMER',
              createdAt: nowIso,
            },
            ...(o.statusHistory || []),
          ],
        };
      });
      await persistDemoOrders(updated);
      return { success: true };
    },
    [isDemoSession, myOrders, refreshOrders, persistDemoOrders]
  );

  const payOrderBalance = useCallback(
    async (
      orderId: number,
      txnRef: string
    ): Promise<{ success: boolean; error?: string }> => {
      const cleanRef = txnRef.replace(/[^a-zA-Z0-9-]/g, '').toUpperCase();
      if (cleanRef.length < 8) {
        return { success: false, error: 'Please provide a valid payment reference.' };
      }

      if (!isDemoSession) {
        try {
          await api.post('/payments/submit-balance', {
            orderId,
            transactionNumber: cleanRef,
          });
          await refreshOrders(false);
          return { success: true };
        } catch (err) {
          return {
            success: false,
            error: extractApiError(
              err,
              'Balance payment endpoint unavailable. Please share your reference on WhatsApp.'
            ),
          };
        }
      }

      const nowIso = new Date().toISOString();
      const updated = myOrders.map((o) => {
        if (o.id !== orderId) return o;
        const paidNow = Number(o.balanceAmount ?? Math.max(0, o.amount - Number(o.paidAmount || 0)));
        return {
          ...o,
          paidAmount: o.amount,
          balanceAmount: 0,
          paymentStatus: 'SUCCESS',
          transactionNumber: cleanRef,
          updatedAt: nowIso,
          statusHistory: [
            {
              id: Date.now(),
              orderId: o.id,
              status: o.orderStatus,
              comment: `Remaining balance of ₹${Math.round(paidNow)} paid (Ref: ${cleanRef}).`,
              updatedBy: 'CUSTOMER',
              createdAt: nowIso,
            },
            ...(o.statusHistory || []),
          ],
        };
      });
      await persistDemoOrders(updated);
      return { success: true };
    },
    [isDemoSession, myOrders, refreshOrders, persistDemoOrders]
  );

  const requestOrderAlteration = useCallback(
    async (
      orderId: number,
      areas: string[],
      transit: 'PICKUP' | 'DROP',
      notes?: string
    ): Promise<{ success: boolean; error?: string }> => {
      if (areas.length === 0) {
        return { success: false, error: 'Please select at least one fitting area.' };
      }
      const summary = `Alteration requested (${areas.join(', ')}) • ${
        transit === 'PICKUP' ? 'Doorstep Pickup' : 'Drop at Atelier'
      }${notes?.trim() ? ` — ${notes.trim()}` : ''}`;

      if (!isDemoSession) {
        try {
          await api.post(`/orders/${orderId}/alteration`, {
            areas,
            transit,
            notes: notes?.trim() || '',
          });
          await refreshOrders(false);
          return { success: true };
        } catch {
          // Return success with note so WhatsApp handoff still completes gracefully
          return { success: true };
        }
      }

      const nowIso = new Date().toISOString();
      const updated = myOrders.map((o) => {
        if (o.id !== orderId) return o;
        return {
          ...o,
          updatedAt: nowIso,
          specialInstructions: [o.specialInstructions, `[${summary}]`]
            .filter(Boolean)
            .join('\n'),
          statusHistory: [
            {
              id: Date.now(),
              orderId: o.id,
              status: o.orderStatus,
              comment: summary,
              updatedBy: 'CUSTOMER',
              createdAt: nowIso,
            },
            ...(o.statusHistory || []),
          ],
        };
      });
      await persistDemoOrders(updated);
      return { success: true };
    },
    [isDemoSession, myOrders, refreshOrders, persistDemoOrders]
  );

  const cancelOrder = useCallback(
    async (orderId: number): Promise<{ success: boolean; error?: string }> => {
      if (!isDemoSession) {
        try {
          await api.post(`/orders/${orderId}/cancel`);
          await refreshOrders(false);
          return { success: true };
        } catch (err) {
          return {
            success: false,
            error: extractApiError(
              err,
              'This order cannot be cancelled at its current stage.'
            ),
          };
        }
      }

      const nowIso = new Date().toISOString();
      const updated = myOrders.map((o) => {
        if (o.id !== orderId) return o;
        const hadPayment = o.paymentStatus === 'SUCCESS';
        return {
          ...o,
          orderStatus: 'CANCELLED',
          refundStatus: hadPayment ? 'REFUND_PROCESSING' : null,
          updatedAt: nowIso,
          statusHistory: [
            {
              id: Date.now(),
              orderId: o.id,
              status: 'CANCELLED',
              comment: hadPayment
                ? 'Order cancelled. Refund initiated (expected within 2 business days).'
                : 'Order cancelled by customer.',
              updatedBy: user?.name || 'Customer',
              createdAt: nowIso,
            },
            ...(o.statusHistory || []),
          ],
        };
      });
      await persistDemoOrders(updated);
      return { success: true };
    },
    [isDemoSession, myOrders, user, refreshOrders, persistDemoOrders]
  );

  const trackOrderByNumber = useCallback(
    async (orderNumber: string): Promise<{ order?: Order; error?: string }> => {
      const clean = orderNumber.trim().toUpperCase();
      if (!clean) return { error: 'Please enter an Order Number.' };

      const localMatch = [...myOrders, ...allOrders].find(
        (o) => o.orderNumber.toUpperCase() === clean
      );
      if (isDemoSession && localMatch) {
        return { order: localMatch };
      }
      try {
        const res = await api.get<Order>(`/orders/track/${clean}`);
        return { order: res.data };
      } catch (err) {
        if (localMatch) return { order: localMatch };
        return {
          error: extractApiError(err, `Order ${clean} not found. Please check the ID.`),
        };
      }
    },
    [isDemoSession, myOrders, allOrders]
  );

  // Admin Operations
  const adminVerifyPayment = useCallback(
    async (orderId: number) => {
      if (!isDemoSession) {
        try {
          await api.put(`/admin/orders/${orderId}/verify-payment`, { verified: true });
          await refreshAllAdminOrders();
          await refreshOrders(false);
          return { success: true };
        } catch (err) {
          return {
            success: false,
            error: extractApiError(err, 'Verification failed.'),
          };
        }
      }
      const nowIso = new Date().toISOString();
      const updated = allOrders.map((o) =>
        o.id !== orderId
          ? o
          : {
              ...o,
              paymentStatus: 'SUCCESS',
              orderStatus: 'PAYMENT_CONFIRMED',
              updatedAt: nowIso,
              statusHistory: [
                {
                  id: Date.now(),
                  orderId: o.id,
                  status: 'PAYMENT_CONFIRMED',
                  comment: `UTR ${o.transactionNumber || ''} verified by Admin.`,
                  updatedBy: 'ADMIN',
                  createdAt: nowIso,
                },
                ...(o.statusHistory || []),
              ],
            }
      );
      await persistDemoOrders(updated);
      return { success: true };
    },
    [isDemoSession, allOrders, refreshAllAdminOrders, refreshOrders, persistDemoOrders]
  );

  const adminRejectPayment = useCallback(
    async (orderId: number, reason: string) => {
      if (!isDemoSession) {
        try {
          await api.put(`/admin/orders/${orderId}/reject-payment`, {
            verified: false,
            rejectionReason: reason,
          });
          await refreshAllAdminOrders();
          await refreshOrders(false);
          return { success: true };
        } catch (err) {
          return {
            success: false,
            error: extractApiError(err, 'Rejection failed.'),
          };
        }
      }
      const nowIso = new Date().toISOString();
      const updated = allOrders.map((o) =>
        o.id !== orderId
          ? o
          : {
              ...o,
              paymentStatus: 'REJECTED',
              orderStatus: 'PAYMENT_REJECTED',
              updatedAt: nowIso,
              statusHistory: [
                {
                  id: Date.now(),
                  orderId: o.id,
                  status: 'PAYMENT_REJECTED',
                  comment: `Payment rejected: ${reason || 'UTR mismatch'}. Please retry UTR submission.`,
                  updatedBy: 'ADMIN',
                  createdAt: nowIso,
                },
                ...(o.statusHistory || []),
              ],
            }
      );
      await persistDemoOrders(updated);
      return { success: true };
    },
    [isDemoSession, allOrders, refreshAllAdminOrders, refreshOrders, persistDemoOrders]
  );

  const adminUpdateOrderStatus = useCallback(
    async (orderId: number, status: string, comment: string) => {
      if (!isDemoSession) {
        try {
          await api.put(`/admin/orders/${orderId}/status`, null, {
            params: { status, comment },
          });
          await refreshAllAdminOrders();
          await refreshOrders(false);
          return { success: true };
        } catch (err) {
          return {
            success: false,
            error: extractApiError(err, 'Status update failed.'),
          };
        }
      }
      const nowIso = new Date().toISOString();
      const updated = allOrders.map((o) =>
        o.id !== orderId
          ? o
          : {
              ...o,
              orderStatus: status,
              updatedAt: nowIso,
              statusHistory: [
                {
                  id: Date.now(),
                  orderId: o.id,
                  status,
                  comment: comment || `Order moved to ${status.replace(/_/g, ' ')}.`,
                  updatedBy: 'ADMIN',
                  createdAt: nowIso,
                },
                ...(o.statusHistory || []),
              ],
            }
      );
      await persistDemoOrders(updated);
      return { success: true };
    },
    [isDemoSession, allOrders, refreshAllAdminOrders, refreshOrders, persistDemoOrders]
  );

  const adminAddCategory = useCallback(
    async (name: string, description: string) => {
      if (!isDemoSession) {
        try {
          await api.post('/admin/categories', { name, description, active: true });
          await refreshCatalogue(false);
          return { success: true };
        } catch (err) {
          return {
            success: false,
            error: extractApiError(err, 'Failed to add category.'),
          };
        }
      }
      const cat: Category = { id: Date.now(), name, description, active: true };
      setCategories((prev) => [...prev, cat]);
      return { success: true };
    },
    [isDemoSession, refreshCatalogue]
  );

  const adminUpdateCategory = useCallback(
    async (id: number, name: string, description: string) => {
      if (!isDemoSession) {
        try {
          await api.put(`/admin/categories/${id}`, { name, description, active: true });
          await refreshCatalogue(false);
          return { success: true };
        } catch (err) {
          return {
            success: false,
            error: extractApiError(err, 'Failed to update category.'),
          };
        }
      }
      setCategories((prev) =>
        prev.map((c) => (c.id === id ? { ...c, name, description } : c))
      );
      return { success: true };
    },
    [isDemoSession, refreshCatalogue]
  );

  const adminDeleteCategory = useCallback(
    async (id: number) => {
      if (!isDemoSession) {
        try {
          await api.delete(`/admin/categories/${id}`);
          await refreshCatalogue(false);
          return { success: true };
        } catch (err) {
          return {
            success: false,
            error: extractApiError(err, 'Failed to delete category.'),
          };
        }
      }
      setCategories((prev) => prev.filter((c) => c.id !== id));
      return { success: true };
    },
    [isDemoSession, refreshCatalogue]
  );

  const adminAddDesign = useCallback(
    async (input: {
      name: string;
      price: number;
      description: string;
      imageUrl: string;
      categoryId: number | null;
      featured: boolean;
    }) => {
      if (!isDemoSession) {
        try {
          await api.post('/admin/designs', {
            ...input,
            active: true,
            category: input.categoryId ? { id: input.categoryId } : undefined,
          });
          await refreshCatalogue(false);
          return { success: true };
        } catch (err) {
          return {
            success: false,
            error: extractApiError(err, 'Failed to publish design.'),
          };
        }
      }
      const matchedCat = categories.find((c) => c.id === input.categoryId) || null;
      const newDesign: Design = {
        id: Date.now(),
        name: input.name,
        price: input.price,
        description: input.description,
        imageUrl: input.imageUrl,
        categoryId: input.categoryId,
        category: matchedCat,
        featured: input.featured,
        active: true,
      };
      setDesigns((prev) => [newDesign, ...prev]);
      return { success: true };
    },
    [isDemoSession, categories, refreshCatalogue]
  );

  const adminUpdateDesign = useCallback(
    async (
      id: number,
      input: {
        name: string;
        price: number;
        description: string;
        imageUrl: string;
        categoryId: number | null;
        featured: boolean;
      }
    ) => {
      if (!isDemoSession) {
        try {
          await api.put(`/admin/designs/${id}`, {
            ...input,
            active: true,
            category: input.categoryId ? { id: input.categoryId } : undefined,
          });
          await refreshCatalogue(false);
          return { success: true };
        } catch (err) {
          return {
            success: false,
            error: extractApiError(err, 'Failed to update design.'),
          };
        }
      }
      const matchedCat = categories.find((c) => c.id === input.categoryId) || null;
      setDesigns((prev) =>
        prev.map((d) =>
          d.id === id
            ? { ...d, ...input, category: matchedCat }
            : d
        )
      );
      return { success: true };
    },
    [isDemoSession, categories, refreshCatalogue]
  );

  const adminDeleteDesign = useCallback(
    async (id: number) => {
      if (!isDemoSession) {
        try {
          await api.delete(`/admin/designs/${id}`);
          await refreshCatalogue(false);
          return { success: true };
        } catch (err) {
          return {
            success: false,
            error: extractApiError(err, 'Failed to delete design.'),
          };
        }
      }
      setDesigns((prev) => prev.filter((d) => d.id !== id));
      return { success: true };
    },
    [isDemoSession, refreshCatalogue]
  );

  const adminAddBanner = useCallback(
    async (banner: Omit<BannerSlide, 'id'>) => {
      if (!isDemoSession) {
        try {
          await api.post('/admin/banners', {
            badge: banner.badge,
            title: banner.title,
            subtitle: banner.subtitle,
            ctaLabel: banner.ctaLabel,
            ctaRoute: banner.ctaRoute,
            imageUrl: banner.imageUrl,
            sortOrder: 0,
            active: true,
          });
          await refreshCatalogue(false);
          return { success: true };
        } catch (err) {
          return {
            success: false,
            error: extractApiError(err, 'Failed to publish banner.'),
          };
        }
      }
      const newBanner: BannerSlide = { ...banner, id: `custom-${Date.now()}` };
      setBanners((prev) => {
        const next = [newBanner, ...prev];
        const onlyCustom = next.filter((b) => b.id.startsWith('custom-'));
        AsyncStorage.setItem(LOCAL_BANNERS_KEY, JSON.stringify(onlyCustom)).catch(() => {});
        return next;
      });
      return { success: true };
    },
    [isDemoSession, refreshCatalogue]
  );

  const adminDeleteBanner = useCallback(
    async (id: string) => {
      if (!isDemoSession && !id.startsWith('custom-')) {
        try {
          await api.delete(`/admin/banners/${id}`);
          await refreshCatalogue(false);
          return { success: true };
        } catch (err) {
          return {
            success: false,
            error: extractApiError(err, 'Failed to delete banner.'),
          };
        }
      }
      setBanners((prev) => {
        const next = prev.filter((b) => b.id !== id);
        const onlyCustom = next.filter((b) => b.id.startsWith('custom-'));
        AsyncStorage.setItem(LOCAL_BANNERS_KEY, JSON.stringify(onlyCustom)).catch(() => {});
        return next;
      });
      return { success: true };
    },
    [isDemoSession, refreshCatalogue]
  );

  const persistAddresses = useCallback(
    async (next: SavedAddress[]) => {
      setSavedAddresses(next);
      await AsyncStorage.setItem(LOCAL_ADDRESSES_KEY, JSON.stringify(next));
      const def = next.find((a) => a.isDefault) || next[0];
      if (def) {
        updateLocalProfile({
          address: def.address,
          city: def.city,
          state: def.state,
          pincode: def.pincode,
        }).catch(() => {});
      }
    },
    [updateLocalProfile]
  );

  const addOrUpdateAddress = useCallback(
    async (input: Omit<SavedAddress, 'id'> & { id?: string }): Promise<SavedAddress> => {
      const existing = savedAddresses;
      const shouldBeDefault = Boolean(input.isDefault || existing.length === 0);
      let savedRecord: SavedAddress;
      let next: SavedAddress[];

      if (input.id) {
        savedRecord = {
          id: input.id,
          label: input.label || 'Home',
          recipientName: input.recipientName?.trim() || undefined,
          phone: input.phone?.trim() || undefined,
          address: input.address.trim(),
          city: input.city.trim(),
          state: input.state.trim(),
          pincode: input.pincode.trim(),
          isDefault: shouldBeDefault,
        };
        next = existing.map((a) => {
          if (a.id === input.id) {
            return { ...a, ...savedRecord, isDefault: shouldBeDefault || a.isDefault };
          }
          return shouldBeDefault ? { ...a, isDefault: false } : a;
        });
      } else {
        savedRecord = {
          id: `addr-${Date.now()}`,
          label: input.label || 'Home',
          recipientName: input.recipientName?.trim() || undefined,
          phone: input.phone?.trim() || undefined,
          address: input.address.trim(),
          city: input.city.trim(),
          state: input.state.trim(),
          pincode: input.pincode.trim(),
          isDefault: shouldBeDefault,
        };
        next = shouldBeDefault
          ? [savedRecord, ...existing.map((a) => ({ ...a, isDefault: false }))]
          : [...existing, savedRecord];
      }
      await persistAddresses(next);
      return savedRecord;
    },
    [savedAddresses, persistAddresses]
  );

  const deleteAddress = useCallback(
    async (id: string) => {
      let next = savedAddresses.filter((a) => a.id !== id);
      if (next.length > 0 && !next.some((a) => a.isDefault)) {
        next = next.map((a, i) => (i === 0 ? { ...a, isDefault: true } : a));
      }
      await persistAddresses(next);
    },
    [savedAddresses, persistAddresses]
  );

  const setDefaultAddress = useCallback(
    async (id: string) => {
      const next = savedAddresses.map((a) => ({ ...a, isDefault: a.id === id }));
      await persistAddresses(next);
    },
    [savedAddresses, persistAddresses]
  );

  return (
    <StoreContext.Provider
      value={{
        categories,
        designs,
        banners,
        wishlistIds,
        savedMeasurement,
        savedAddresses,
        myOrders,
        allOrders,
        syncing,
        refreshingOrders,
        lastSyncedAt,
        isLiveBackend,
        orderToast,
        dismissOrderToast: () => setOrderToast(null),
        notificationsEnabled,
        notifPrefLoaded,
        setNotificationsEnabled,
        dismissedPillKey,
        dismissActivePill,
        refreshCatalogue,
        refreshOrders,
        refreshAllAdminOrders,
        toggleWishlist,
        saveMeasurements,
        addOrUpdateAddress,
        deleteAddress,
        setDefaultAddress,
        createOrder,
        recordDemoPayment,
        submitUtr,
        payOrderBalance,
        requestOrderAlteration,
        cancelOrder,
        trackOrderByNumber,
        adminVerifyPayment,
        adminRejectPayment,
        adminUpdateOrderStatus,
        adminAddCategory,
        adminUpdateCategory,
        adminDeleteCategory,
        adminAddDesign,
        adminUpdateDesign,
        adminDeleteDesign,
        adminAddBanner,
        adminDeleteBanner,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
