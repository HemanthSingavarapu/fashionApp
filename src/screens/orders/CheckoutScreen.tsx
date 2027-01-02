import { useTheme } from '../../context/ThemeContext';
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import { showAtelierPrompt } from '../../components/AtelierPrompt';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import QRCode from 'react-native-qrcode-svg';
import api, { extractApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { HeaderBar } from '../../components/HeaderBar';
import { PrimaryButton } from '../../components/PrimaryButton';
import {
  APP_CONFIG,
  CHECKOUT_ADDONS,
  PICKUP_TIME_SLOTS,
  formatINR,
} from '../../constants/config';
import {COLORS, FONTS, RADIUS, SPACING, ThemeColors} from '../../constants/theme';
import {
  CheckoutDraft,
  CourierOption,
  FittingMethod,
  Measurement,
  Order,
  PaymentType,
} from '../../types';
import { fetchLiveLocationAddress } from '../../services/location';
import { buildUpiUri, openUpiApp, sharePaymentProofOnWhatsApp } from '../../services/whatsapp';
import {
  PhonePeBadge,
  GooglePayBadge,
  PaytmBadge,
  BhimBadge,
  VisaBadge,
  MastercardBadge,
  RupayBadge,
} from '../../components/PaymentIcons';
import {
  sanitizeName,
  sanitizeCityState,
  sanitizeDigits,
  sanitizeDecimal,
  sanitizeCardNumber,
  sanitizeCardExpiry,
  validateMeasurements,
  validateName,
  validatePhone,
  validateAddress,
  validatePincode,
  validateCardholderName,
  validateCardNumber,
  validateCardExpiry,
  validateCardCvv,
  MEASUREMENT_BOUNDS,
} from '../../utils/validators';

function formatAddr(addr: { address: string; city: string; state: string; pincode: string }) {
  const parts = [addr.address, addr.city, addr.state].filter((p) => p && p.trim());
  const base = parts.join(', ');
  return addr.pincode?.trim() ? `${base} — ${addr.pincode.trim()}` : base;
}

export const CheckoutScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const draft: CheckoutDraft | undefined = route.params?.draft;
  const { user, isDemoSession } = useAuth();
  const {
    savedMeasurement,
    saveMeasurements,
    savedAddresses,
    addOrUpdateAddress,
    createOrder,
    submitUtr,
    recordDemoPayment,
    cancelOrder,
    refreshOrders,
  } = useStore();

  const [step, setStep] = useState<'FIT' | 'LOGISTICS' | 'PAYMENT'>('FIT');
  const [fitError, setFitError] = useState('');
  const [addrError, setAddrError] = useState('');
  const stepSlide = useRef(new Animated.Value(0)).current;
  const stepFade = useRef(new Animated.Value(1)).current;
  const prevStepIdx = useRef(0);

  useEffect(() => {
    const idx = step === 'FIT' ? 0 : step === 'LOGISTICS' ? 1 : 2;
    const dir = idx >= prevStepIdx.current ? 1 : -1;
    prevStepIdx.current = idx;
    stepSlide.setValue(dir * 28);
    stepFade.setValue(0.2);
    Animated.parallel([
      Animated.timing(stepSlide, {
        toValue: 0,
        duration: 240,
        useNativeDriver: true,
      }),
      Animated.timing(stepFade, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();
  }, [step, stepSlide, stepFade]);

  // Step 1: Fit
  const [fitMethod, setFitMethod] = useState<FittingMethod>(
    draft?.reorderFromOrder?.measurementType === 'SAMPLE_BLOUSE'
      ? 'SAMPLE_BLOUSE'
      : savedMeasurement
      ? 'SAVED'
      : 'CUSTOM'
  );
  const [measurements, setMeasurements] = useState<Measurement>({
    bust: draft?.reorderFromOrder?.measurement?.bust ?? savedMeasurement?.bust ?? '',
    waist: draft?.reorderFromOrder?.measurement?.waist ?? savedMeasurement?.waist ?? '',
    shoulder: draft?.reorderFromOrder?.measurement?.shoulder ?? savedMeasurement?.shoulder ?? '',
    blouseLength:
      draft?.reorderFromOrder?.measurement?.blouseLength ?? savedMeasurement?.blouseLength ?? '',
    sleeveLength:
      draft?.reorderFromOrder?.measurement?.sleeveLength ?? savedMeasurement?.sleeveLength ?? '',
    armhole: draft?.reorderFromOrder?.measurement?.armhole ?? savedMeasurement?.armhole ?? '',
    frontNeck:
      draft?.reorderFromOrder?.measurement?.frontNeck ?? savedMeasurement?.frontNeck ?? '',
    backNeck: draft?.reorderFromOrder?.measurement?.backNeck ?? savedMeasurement?.backNeck ?? '',
    otherMeasurements: '',
  });
  const [sampleBlouseNotes, setSampleBlouseNotes] = useState(
    draft?.reorderFromOrder?.sampleBlouseNotes || ''
  );
  const [saveFitToProfile, setSaveFitToProfile] = useState(true);
  const [editingSavedFit, setEditingSavedFit] = useState(false);
  const [upiCopied, setUpiCopied] = useState(false);

  // Sync saved measurements if they finish loading from backend after mount
  useEffect(() => {
    if (!savedMeasurement || draft?.reorderFromOrder?.measurement) return;
    if (fitMethod === 'SAVED') {
      setMeasurements((prev) =>
        prev.bust || prev.waist ? prev : { ...prev, ...savedMeasurement }
      );
    }
  }, [savedMeasurement, fitMethod, draft?.reorderFromOrder?.measurement]);

  // Step 2: Logistics
  const primarySaved = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
  const defaultAddress = primarySaved
    ? formatAddr(primarySaved)
    : formatAddr({
        address: user?.address || '',
        city: user?.city || '',
        state: user?.state || '',
        pincode: user?.pincode || '',
      });
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    primarySaved?.id ?? null
  );
  const [recipientName, setRecipientName] = useState(
    primarySaved?.recipientName || user?.name || ''
  );
  const [recipientPhone, setRecipientPhone] = useState(
    sanitizeDigits(primarySaved?.phone || user?.mobile || '', 10)
  );
  const [courierOption, setCourierOption] = useState<CourierOption>('SELF');
  const [pickupSlot, setPickupSlot] = useState(PICKUP_TIME_SLOTS[0]);
  const [deliveryAddress, setDeliveryAddress] = useState(defaultAddress);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [locating, setLocating] = useState(false);
  const [showAddressPicker, setShowAddressPicker] = useState(false);
  const [editingCustomAddress, setEditingCustomAddress] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState<string>(primarySaved?.label || 'Address');
  const [newAddrLabel, setNewAddrLabel] = useState('Home');
  const [newAddrName, setNewAddrName] = useState('');
  const [newAddrPhone, setNewAddrPhone] = useState('');
  const [newAddrStreet, setNewAddrStreet] = useState('');
  const [newAddrCity, setNewAddrCity] = useState('');
  const [newAddrState, setNewAddrState] = useState('');
  const [newAddrPincode, setNewAddrPincode] = useState('');

  const handleOpenAddAddress = () => {
    setNewAddrLabel('Home');
    setNewAddrName(user?.name || '');
    setNewAddrPhone(sanitizeDigits(user?.mobile || '', 10));
    setNewAddrStreet('');
    setNewAddrCity('');
    setNewAddrState('');
    setNewAddrPincode('');
    setEditingCustomAddress(true);
  };

  const handleSelectSavedAddress = (addr: (typeof savedAddresses)[number]) => {
    setSelectedAddressId(addr.id);
    setSelectedLabel(addr.label || 'Home');
    setRecipientName(addr.recipientName || user?.name || '');
    setRecipientPhone(sanitizeDigits(addr.phone || user?.mobile || '', 10));
    setDeliveryAddress(formatAddr(addr));
    setEditingCustomAddress(false);
    setShowAddressPicker(false);
  };

  const handleConfirmCustomAddress = async () => {
    setAddrError('');
    const nameErr = validateName(newAddrName, 'Recipient name');
    if (nameErr) {
      setAddrError(nameErr);
      return;
    }
    const phoneErr = validatePhone(newAddrPhone, 'Phone number');
    if (phoneErr) {
      setAddrError(phoneErr);
      return;
    }
    const streetErr = validateAddress(newAddrStreet, 'Street address');
    if (streetErr) {
      setAddrError(streetErr);
      return;
    }
    const cityErr = validateName(newAddrCity, 'City');
    if (cityErr) {
      setAddrError(cityErr);
      return;
    }
    const pinErr = validatePincode(newAddrPincode);
    if (pinErr) {
      setAddrError(pinErr);
      return;
    }
    const stateErr = newAddrState.trim() ? validateName(newAddrState, 'State') : null;
    if (stateErr) {
      setAddrError(stateErr);
      return;
    }

    const saved = await addOrUpdateAddress({
      label: newAddrLabel,
      recipientName: newAddrName.trim(),
      phone: sanitizeDigits(newAddrPhone, 10),
      address: newAddrStreet.trim(),
      city: newAddrCity.trim(),
      state: newAddrState.trim(),
      pincode: sanitizeDigits(newAddrPincode, 6),
    });

    setSelectedAddressId(saved.id);
    setSelectedLabel(saved.label);
    setRecipientName(saved.recipientName || newAddrName.trim());
    setRecipientPhone(saved.phone || sanitizeDigits(newAddrPhone, 10));
    setDeliveryAddress(formatAddr(saved));
    setEditingCustomAddress(false);
    setShowAddressPicker(false);
  };

  const handleUseLiveLocation = async () => {
    setLocating(true);
    const res = await fetchLiveLocationAddress();
    setLocating(false);
    if (res.error || !res.data) {
      showAtelierPrompt('Location Unavailable', res.error || 'Could not detect live location.');
      return;
    }
    setNewAddrStreet(res.data.address);
    setNewAddrCity(sanitizeCityState(res.data.city, 40));
    setNewAddrState(sanitizeCityState(res.data.state, 40));
    setNewAddrPincode(sanitizeDigits(res.data.pincode, 6));
  };

  // Step 3: Payment
  const [paymentType, setPaymentType] = useState<PaymentType>('ADVANCE_20');
  const [payMethod, setPayMethod] = useState<'UPI' | 'CARD' | 'COUNTER'>('UPI');
  const [selectedUpiApp, setSelectedUpiApp] = useState('PhonePe');
  const [showQr, setShowQr] = useState(true);
  const [upiRef, setUpiRef] = useState('');
  const [upiRefError, setUpiRefError] = useState('');
  const [waProofSent, setWaProofSent] = useState(false);

  // Reset proof confirmation if payment split/amount changes
  useEffect(() => {
    setWaProofSent(false);
    setUpiRefError('');
  }, [paymentType]);
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardError, setCardError] = useState('');
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(APP_CONFIG.paymentTimeoutSeconds);
  const [timedOut, setTimedOut] = useState(false);
  const [paymentCompleted, setPaymentCompleted] = useState(false);
  const isCompletingRef = useRef(false);
  const creatingOrderRef = useRef(false);

  const baseAmount = Number(draft?.price || 0);
  const chosenAddons = CHECKOUT_ADDONS.filter((a) => selectedAddons.includes(a.id));
  const addonsTotal = chosenAddons.reduce((sum, a) => sum + a.price, 0);
  const totalAmount = baseAmount + addonsTotal;
  const payableNow =
    paymentType === 'ADVANCE_20' ? Math.round(totalAmount * 0.2) : totalAmount;
  const balanceLater = Math.max(0, totalAmount - payableNow);
  const designTitle =
    draft?.design?.name || draft?.customDesignName || 'Custom Bespoke Blouse';

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const promptCancelOnPayment = useCallback(() => {
    showAtelierPrompt(
      'Cancel this order?',
      "You're on the payment step. Do you want to cancel this order or stay and finish payment?",
      [
        { text: 'Stay & Pay', style: 'cancel' },
        {
          text: 'Edit Delivery',
          onPress: () => setStep('LOGISTICS'),
        },
        {
          text: 'Cancel Order',
          style: 'destructive',
          onPress: () => {
            const cancelledNo = createdOrder?.orderNumber;
            const orderId = createdOrder?.id;
            isCompletingRef.current = true;
            if (orderId) {
              // Cancel in the background so confirmation appears instantly
              cancelOrder(orderId).catch(() => {});
            }
            showAtelierPrompt(
              'Order Cancelled',
              cancelledNo
                ? `Order #${cancelledNo} has been cancelled and no payment was charged. Explore our collection whenever you're ready.`
                : "Your order has been cancelled and no payment was charged. Explore our collection whenever you're ready.",
              [
                {
                  text: 'Go Home',
                  style: 'cancel',
                  onPress: () =>
                    navigation.reset({
                      index: 0,
                      routes: [{ name: 'MainTabs', params: { screen: 'Home' } }],
                    }),
                },
                {
                  text: 'Browse Designs',
                  onPress: () =>
                    navigation.reset({
                      index: 0,
                      routes: [{ name: 'MainTabs', params: { screen: 'Catalogue' } }],
                    }),
                },
              ],
              { eyebrow: 'BOOKING CLOSED', tone: 'info', cancelable: false }
            );
          },
        },
      ]
    );
  }, [createdOrder, cancelOrder, navigation]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e: any) => {
      if (
        step !== 'PAYMENT' ||
        paymentCompleted ||
        isCompletingRef.current ||
        timedOut ||
        e?.data?.action?.type === 'REPLACE'
      ) {
        return;
      }
      e.preventDefault();
      promptCancelOnPayment();
    });
    return unsubscribe;
  }, [navigation, step, paymentCompleted, timedOut, promptCancelOnPayment]);

  useEffect(() => {
    if (step !== 'PAYMENT' || paymentCompleted || timedOut || payMethod === 'COUNTER') return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setTimedOut(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [step, paymentCompleted, timedOut]);

  const formatTimer = (secs: number) =>
    `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;

  const handleLoadSaved = () => {
    if (!savedMeasurement) {
      showAtelierPrompt(
        'No Saved Fit Yet',
        'Save your measurements in Profile → Measurements & Guide for one-tap checkout.',
        [
          { text: 'Later', style: 'cancel' },
          { text: 'Open Guide', onPress: () => navigation.navigate('MeasurementGuide') },
        ]
      );
      return;
    }
    setFitMethod('SAVED');
    setMeasurements({ ...savedMeasurement });
  };

  const handleGoToPayment = async () => {
    if (creatingOrderRef.current) return;

    const nameErr = validateName(recipientName, 'Recipient name');
    if (nameErr) {
      showAtelierPrompt('Invalid Name', nameErr);
      return;
    }
    const phoneErr = validatePhone(recipientPhone, 'Phone number');
    if (phoneErr) {
      showAtelierPrompt('Invalid Phone Number', phoneErr);
      return;
    }
    const addrErr = validateAddress(deliveryAddress, 'Delivery address');
    if (addrErr) {
      showAtelierPrompt('Address Required', addrErr);
      return;
    }

    // Reuse existing unpaid order if user returned to LOGISTICS without changing total
    if (createdOrder && Number(createdOrder.amount) === totalAmount) {
      setTimeLeft(APP_CONFIG.paymentTimeoutSeconds);
      setTimedOut(false);
      setStep('PAYMENT');
      return;
    }

    const addonsSummary =
      chosenAddons.length > 0
        ? `Add-ons: ${chosenAddons.map((a) => `${a.label} (${formatINR(a.price)})`).join(', ')}`
        : '';
    const combinedDetails = [draft?.customDesignDetails, addonsSummary]
      .filter(Boolean)
      .join('\n');

    const formattedDelivery = `${recipientName.trim()} (+91 ${sanitizeDigits(
      recipientPhone,
      10
    )}) — ${deliveryAddress.trim()}`;

    creatingOrderRef.current = true;
    setSubmitting(true);
    const res = await createOrder({
      designId: draft?.design?.id ?? null,
      design: draft?.design ?? null,
      customDesignName: draft?.customDesignName,
      customDesignDetails: combinedDetails || undefined,
      deliveryAddress: formattedDelivery,
      specialInstructions: specialInstructions.trim(),
      measurementType: fitMethod === 'SAMPLE_BLOUSE' ? 'SAMPLE_BLOUSE' : 'CUSTOM',
      sampleBlouseNotes: fitMethod === 'SAMPLE_BLOUSE' ? sampleBlouseNotes.trim() : '',
      measurement: fitMethod === 'SAMPLE_BLOUSE' ? null : measurements,
      courierOption,
      amount: totalAmount,
      paymentType,
      pickupSlot: courierOption === 'BOUTIQUE' ? pickupSlot : undefined,
    });
    creatingOrderRef.current = false;
    setSubmitting(false);

    if (res.error || !res.order) {
      showAtelierPrompt('Checkout Error', res.error || 'Could not create order.');
      return;
    }
    setCreatedOrder(res.order);
    setTimeLeft(APP_CONFIG.paymentTimeoutSeconds);
    setTimedOut(false);
    setStep('PAYMENT');
  };

  // Counter option is strictly for walk-in / in-store orders (not Self Courier)
  useEffect(() => {
    if (courierOption === 'SELF' && payMethod === 'COUNTER') {
      setPayMethod('UPI');
    }
  }, [courierOption, payMethod]);

  const handlePay = useCallback(async () => {
    if (!createdOrder) return;
    if (payMethod === 'CARD') {
      setCardError('');
      const cNameErr = validateCardholderName(cardName);
      if (cNameErr) {
        setCardError(cNameErr);
        return;
      }
      const cNumErr = validateCardNumber(cardNumber);
      if (cNumErr) {
        setCardError(cNumErr);
        return;
      }
      const cExpErr = validateCardExpiry(cardExpiry);
      if (cExpErr) {
        setCardError(cExpErr);
        return;
      }
      const cCvvErr = validateCardCvv(cardCvv);
      if (cCvvErr) {
        setCardError(cCvvErr);
        return;
      }
    }

    if (payMethod === 'COUNTER') {
      const counterRef = `CASHCTR${new Date().toISOString().slice(0, 10).replace(/-/g, '')}${Math.floor(
        1000 + Math.random() * 9000
      )}`;
      setSubmitting(true);
      const utrRes = await submitUtr(createdOrder.id, counterRef, 'FULL');
      isCompletingRef.current = true;
      setSubmitting(false);
      if (!utrRes.success) {
        isCompletingRef.current = false;
        showAtelierPrompt(
          'Could Not Reserve Order',
          utrRes.error || 'Please try again in a moment.'
        );
        return;
      }
      setPaymentCompleted(true);
      navigation.replace('OrderSuccess', {
        order: {
          ...createdOrder,
          paymentType: 'FULL',
          paidAmount: 0,
          balanceAmount: totalAmount,
          transactionNumber: counterRef,
          paymentStatus: 'UNDER_REVIEW',
          orderStatus: 'PAYMENT_UNDER_REVIEW',
        },
      });
      return;
    }

    if (payMethod === 'UPI') {
      setUpiRefError('');
      const cleanedUtr = upiRef.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
      if (cleanedUtr.length === 0 && !waProofSent) {
        showAtelierPrompt(
          'Payment Proof Needed',
          'Please send your payment screenshot on WhatsApp or enter your 12-digit UTR number so we can verify your payment.',
          [
            { text: 'Enter UTR', style: 'cancel' },
            {
              text: 'Send on WhatsApp',
              onPress: () => {
                setWaProofSent(true);
                sharePaymentProofOnWhatsApp(createdOrder, payableNow, paymentType, upiRef);
              },
            },
          ]
        );
        return;
      }
      if (cleanedUtr.length > 0 && (cleanedUtr.length < 12 || cleanedUtr.length > 22)) {
        setUpiRefError('Enter a valid 12–22 character UTR, or leave blank & send screenshot on WhatsApp.');
        return;
      }
      const finalRef =
        cleanedUtr.length >= 12
          ? cleanedUtr
          : `WAPROOF${new Date().toISOString().slice(0, 10).replace(/-/g, '')}${Math.floor(
              1000 + Math.random() * 9000
            )}`;

      setSubmitting(true);
      const utrRes = await submitUtr(createdOrder.id, finalRef, paymentType);
      isCompletingRef.current = true;
      setSubmitting(false);
      if (!utrRes.success) {
        isCompletingRef.current = false;
        showAtelierPrompt(
          'Could Not Submit Payment',
          utrRes.error || 'Please try again or share your screenshot on WhatsApp.'
        );
        return;
      }
      setPaymentCompleted(true);
      navigation.replace('OrderSuccess', {
        order: {
          ...createdOrder,
          paymentType,
          paidAmount: payableNow,
          balanceAmount: balanceLater,
          transactionNumber: finalRef,
          paymentStatus: 'UNDER_REVIEW',
          orderStatus: 'PAYMENT_UNDER_REVIEW',
        },
      });
      return;
    }

    setSubmitting(true);
    const txnRef = `TXN-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(
      100000 + Math.random() * 900000
    )}`;

    if (isDemoSession) {
      const updated = await recordDemoPayment(
        createdOrder.id,
        txnRef,
        paymentType,
        payableNow,
        balanceLater
      );
      isCompletingRef.current = true;
      setSubmitting(false);
      setPaymentCompleted(true);
      navigation.replace('OrderSuccess', {
        order: updated || {
          ...createdOrder,
          paymentType,
          paidAmount: payableNow,
          balanceAmount: balanceLater,
          transactionNumber: txnRef,
          paymentStatus: 'SUCCESS',
          orderStatus: 'PAYMENT_CONFIRMED',
        },
      });
      return;
    }

    try {
      await api.post('/payments/dummy', null, {
        params: {
          orderId: createdOrder.id,
          success: true,
          transactionNumber: txnRef,
          paymentType,
          paidAmount: payableNow,
          balanceAmount: balanceLater,
        },
      });
      await refreshOrders(false);
      isCompletingRef.current = true;
      setSubmitting(false);
      setPaymentCompleted(true);
      navigation.replace('OrderSuccess', {
        order: {
          ...createdOrder,
          paymentType,
          paidAmount: payableNow,
          balanceAmount: balanceLater,
          transactionNumber: txnRef,
          paymentStatus: 'SUCCESS',
          orderStatus: 'PAYMENT_CONFIRMED',
        },
      });
    } catch (err) {
      setSubmitting(false);
      showAtelierPrompt(
        'Payment Not Completed',
        extractApiError(
          err,
          'Could not confirm payment with the server. Please try again or complete it from My Orders.'
        )
      );
    }
  }, [
    createdOrder,
    payMethod,
    upiRef,
    waProofSent,
    cardName,
    cardNumber,
    cardExpiry,
    cardCvv,
    isDemoSession,
    submitUtr,
    recordDemoPayment,
    paymentType,
    payableNow,
    balanceLater,
    totalAmount,
    refreshOrders,
    navigation,
  ]);

  const upiUri = buildUpiUri({
    vpa: APP_CONFIG.upiVpa,
    payeeName: APP_CONFIG.upiPayeeName,
    amount: payableNow,
    note: `Order ${createdOrder?.orderNumber || 'AMMAJI'}`,
    refId: createdOrder?.orderNumber || `AF${Date.now()}`,
  });

  const handleOpenUpiLink = async () => {
    const opened = await openUpiApp(upiUri, selectedUpiApp);
    if (!opened) {
      setShowQr(true);
      showAtelierPrompt(
        'No UPI App Detected',
        `Scan the QR code below or transfer to UPI ID: ${APP_CONFIG.upiVpa}`
      );
    }
  };

  const handleCopyUpi = async () => {
    await Clipboard.setStringAsync(APP_CONFIG.upiVpa);
    setUpiCopied(true);
    setTimeout(() => setUpiCopied(false), 1800);
  };

  const isFieldOutOfRange = (key: keyof Measurement): boolean => {
    const raw = String(measurements[key] ?? '').trim();
    if (!raw) return false;
    const rule = MEASUREMENT_BOUNDS[key];
    if (!rule) return false;
    const num = Number(raw);
    return Number.isNaN(num) || num < rule.min || num > rule.max;
  };

  const renderCardNetwork = () => {
    const first = cardNumber.replace(/\D/g, '')[0];
    if (first === '4') return <VisaBadge />;
    if (first === '5' || first === '2') return <MastercardBadge />;
    if (first === '6' || first === '8') return <RupayBadge />;
    return null;
  };

  if (!draft) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <HeaderBar title="Checkout" onBack={() => navigation.goBack()} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <Text style={styles.heading}>Nothing in checkout</Text>
          <PrimaryButton
            title="Browse Designs"
            onPress={() => navigation.navigate('MainTabs', { screen: 'Catalogue' })}
            style={{ marginTop: 12 }}
          />
        </View>
      </SafeAreaView>
    );
  }

  const steps: Array<{ key: 'FIT' | 'LOGISTICS' | 'PAYMENT'; label: string }> = [
    { key: 'FIT', label: 'Fit' },
    { key: 'LOGISTICS', label: 'Delivery' },
    { key: 'PAYMENT', label: 'Payment' },
  ];
  const stepIdx = steps.findIndex((s) => s.key === step);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar
        title={step === 'PAYMENT' ? 'Payment' : 'Checkout'}
        subtitle={designTitle}
        onBack={() =>
          step === 'LOGISTICS'
            ? setStep('FIT')
            : step === 'PAYMENT'
            ? promptCancelOnPayment()
            : navigation.goBack()
        }
      />

      {/* Clean Step Bar */}
      <View style={styles.stepWrap}>
        {steps.map((s, idx) => {
          const active = idx === stepIdx;
          const done = idx < stepIdx;
          return (
            <React.Fragment key={s.key}>
              <View style={styles.stepItem}>
                <View
                  style={[
                    styles.stepCircle,
                    (active || done) && {
                      backgroundColor: COLORS.primaryFill,
                      borderColor: COLORS.primaryFill,
                    },
                  ]}
                >
                  {done ? (
                    <Ionicons name="checkmark" size={12} color="#fff" />
                  ) : (
                    <Text style={[styles.stepNum, active && { color: '#fff' }]}>{idx + 1}</Text>
                  )}
                </View>
                <Text style={[styles.stepLabel, (active || done) && { color: COLORS.primary }]}>
                  {s.label}
                </Text>
              </View>
              {idx < 2 ? (
                <View style={[styles.stepLine, done && { backgroundColor: COLORS.primary }]} />
              ) : null}
            </React.Fragment>
          );
        })}
      </View>

      <KeyboardAvoidingView
        behavior="padding"
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Order Summary Strip with Thumbnail & Fit Badge */}
          <View style={styles.summaryStrip}>
            <Image
              source={{
                uri:
                  draft.design?.imageUrl ||
                  'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=300',
              }}
              style={styles.summaryThumb}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.summaryTitle} numberOfLines={1}>
                {designTitle}
              </Text>
              <Text style={styles.summarySub}>
                {step === 'PAYMENT'
                  ? `${paymentType === 'ADVANCE_20' ? '20% Advance' : 'Full Payment'} • Bal. ${formatINR(balanceLater)}`
                  : fitMethod === 'SAMPLE_BLOUSE'
                  ? 'Sample blouse fit • Cotton lining'
                  : 'Custom fit • Cotton lining'}
              </Text>
            </View>
            <Text style={styles.summaryPrice}>
              {step === 'PAYMENT' ? formatINR(payableNow) : formatINR(totalAmount)}
            </Text>
          </View>

          <Animated.View
            style={{
              opacity: stepFade,
              transform: [{ translateX: stepSlide }],
            }}
          >

          {step === 'FIT' ? (
            <View style={{ gap: 14 }}>
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <View>
                    <Text style={styles.sectionMiniEyebrow}>STEP 1 OF 3</Text>
                    <Text style={[styles.heading, { marginBottom: 0 }]}>Choose your fit</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => navigation.navigate('MeasurementGuide')}
                    style={styles.guideLinkBtn}
                  >
                    <Ionicons name="help-circle-outline" size={14} color={COLORS.primary} />
                    <Text style={styles.guideLinkText}>Tape guide</Text>
                  </TouchableOpacity>
                </View>

                {/* Saved measurements option */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                                    setEditingSavedFit(false);
                    setFitError('');
                    handleLoadSaved();
                  }}
                  style={[styles.choice, fitMethod === 'SAVED' && styles.choiceActive]}
                >
                  <View style={[styles.radio, fitMethod === 'SAVED' && styles.radioActive]}>
                    {fitMethod === 'SAVED' ? <View style={styles.radioDot} /> : null}
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.choiceTitleRow}>
                      <Text style={styles.choiceTitle}>Saved profile fit</Text>
                      {savedMeasurement ? (
                        <View style={styles.fitTag}>
                          <Text style={styles.fitTagText}>FASTEST</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.choiceSub}>
                      {savedMeasurement
                        ? `Bust ${savedMeasurement.bust || '—'}" • Waist ${savedMeasurement.waist || '—'}" • Sleeve ${savedMeasurement.sleeveLength || '—'}"`
                        : 'Save measurements once for one-tap checkout'}
                    </Text>
                  </View>
                </TouchableOpacity>

                {/* Custom measurements option */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                                    setFitError('');
                    setFitMethod('CUSTOM');
                  }}
                  style={[styles.choice, fitMethod === 'CUSTOM' && styles.choiceActive]}
                >
                  <View style={[styles.radio, fitMethod === 'CUSTOM' && styles.radioActive]}>
                    {fitMethod === 'CUSTOM' ? <View style={styles.radioDot} /> : null}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.choiceTitle}>Enter new measurements</Text>
                    <Text style={styles.choiceSub}>Type your measurements in inches</Text>
                  </View>
                </TouchableOpacity>

                {/* Sample blouse option */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                                    setFitError('');
                    setFitMethod('SAMPLE_BLOUSE');
                  }}
                  style={[
                    styles.choice,
                    fitMethod === 'SAMPLE_BLOUSE' && styles.choiceActive,
                    { marginBottom: 0 },
                  ]}
                >
                  <View style={[styles.radio, fitMethod === 'SAMPLE_BLOUSE' && styles.radioActive]}>
                    {fitMethod === 'SAMPLE_BLOUSE' ? <View style={styles.radioDot} /> : null}
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.choiceTitleRow}>
                      <Text style={styles.choiceTitle}>Send sample blouse</Text>
                      <View style={[styles.fitTag, { backgroundColor: COLORS.secondarySoft }]}>
                        <Text style={[styles.fitTagText, { color: COLORS.secondaryDark }]}>
                          NO TAPE
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.choiceSub}>Skip measuring — we replicate your best blouse</Text>
                  </View>
                </TouchableOpacity>
              </View>

              {/* Dynamic Fit Panel */}
              {fitMethod === 'SAMPLE_BLOUSE' ? (
                <View style={styles.card}>
                  <Text style={styles.subPanelTitle}>How sample fit works</Text>
                  {[
                    { n: '01', t: 'Pick a well-fitting blouse from your wardrobe' },
                    { n: '02', t: 'Pack it together with your unstitched saree cloth' },
                    { n: '03', t: 'Returned safely inside the finished order box' },
                  ].map((item, i) => (
                    <View
                      key={item.n}
                      style={[styles.sampleStepRow, i < 2 && styles.sampleStepBorder]}
                    >
                      <Text style={styles.sampleStepNum}>{item.n}</Text>
                      <Text style={styles.sampleStepText}>{item.t}</Text>
                    </View>
                  ))}

                  <Text style={[styles.fieldLabel, { marginTop: 14 }]}>
                    Optional fit tweaks
                  </Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="e.g. Make sleeve 1 inch longer, slightly looser waist..."
                    placeholderTextColor={COLORS.textLight}
                    value={sampleBlouseNotes}
                    onChangeText={setSampleBlouseNotes}
                    multiline
                    maxLength={250}
                  />
                </View>
              ) : fitMethod === 'SAVED' && savedMeasurement && !editingSavedFit ? (
                <View style={styles.card}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={[styles.subPanelTitle, { marginBottom: 0 }]}>
                      Your saved inches
                    </Text>
                    <TouchableOpacity onPress={() => setEditingSavedFit(true)} hitSlop={8}>
                      <Text style={styles.editInlineLink}>Adjust values</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.savedGrid}>
                    {(
                      [
                        ['bust', 'Bust'],
                        ['waist', 'Waist'],
                        ['shoulder', 'Shoulder'],
                        ['blouseLength', 'Length'],
                        ['sleeveLength', 'Sleeve'],
                        ['armhole', 'Armhole'],
                        ['frontNeck', 'Front Neck'],
                        ['backNeck', 'Back Neck'],
                      ] as [keyof Measurement, string][]
                    ).map(([key, label]) => (
                      <View key={key} style={styles.savedStatCell}>
                        <Text style={styles.savedStatLabel}>{label}</Text>
                        <Text style={styles.savedStatVal}>
                          {measurements[key] ? `${measurements[key]}"` : '—'}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : (
                <View style={styles.card}>
                  <View style={styles.cardHeaderRow}>
                    <Text style={[styles.subPanelTitle, { marginBottom: 0 }]}>
                      Core fit (required)
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        setFitError('');
                        setMeasurements({
                          bust: '',
                          waist: '',
                          shoulder: '',
                          blouseLength: '',
                          sleeveLength: '',
                          armhole: '',
                          frontNeck: '',
                          backNeck: '',
                          otherMeasurements: '',
                        });
                      }}
                      hitSlop={8}
                    >
                      <Text style={styles.clearSmallLink}>Clear</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.measureGrid}>
                    {(
                      [
                        ['bust', 'Bust *', '24–60"'],
                        ['waist', 'Waist *', '20–56"'],
                      ] as [keyof Measurement, string, string][]
                    ).map(([key, label, hint]) => {
                      const invalid = isFieldOutOfRange(key);
                      return (
                        <View key={key} style={styles.measureField}>
                          <View style={styles.measureLabelRow}>
                            <Text style={styles.fieldLabel}>{label}</Text>
                            <Text style={[styles.rangeHint, invalid && { color: COLORS.error }]}>
                              {hint}
                            </Text>
                          </View>
                          <View style={[styles.unitInputWrap, invalid && styles.unitInputError]}>
                            <TextInput
                              style={styles.unitInput}
                              value={String(measurements[key] ?? '')}
                              onChangeText={(v) => {
                                setMeasurements((p) => ({ ...p, [key]: sanitizeDecimal(v, 5) }));
                                if (fitError) setFitError('');
                              }}
                              keyboardType="decimal-pad"
                              maxLength={5}
                              placeholder="0.0"
                              placeholderTextColor={COLORS.textLight}
                            />
                            <Text style={styles.unitSuffix}>in</Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>

                  <Text style={[styles.subPanelTitle, { marginTop: 18 }]}>
                    Detailed fit (optional)
                  </Text>
                  <View style={styles.measureGrid}>
                    {(
                      [
                        ['shoulder', 'Shoulder', '10–22"'],
                        ['blouseLength', 'Length', '10–24"'],
                        ['sleeveLength', 'Sleeve', '1–28"'],
                        ['armhole', 'Armhole', '10–28"'],
                        ['frontNeck', 'Front Neck', '2–14"'],
                        ['backNeck', 'Back Neck', '1–16"'],
                      ] as [keyof Measurement, string, string][]
                    ).map(([key, label, hint]) => {
                      const invalid = isFieldOutOfRange(key);
                      return (
                        <View key={key} style={styles.measureField}>
                          <View style={styles.measureLabelRow}>
                            <Text style={styles.fieldLabel}>{label}</Text>
                            <Text style={[styles.rangeHint, invalid && { color: COLORS.error }]}>
                              {hint}
                            </Text>
                          </View>
                          <View style={[styles.unitInputWrap, invalid && styles.unitInputError]}>
                            <TextInput
                              style={styles.unitInput}
                              value={String(measurements[key] ?? '')}
                              onChangeText={(v) => {
                                setMeasurements((p) => ({ ...p, [key]: sanitizeDecimal(v, 5) }));
                                if (fitError) setFitError('');
                              }}
                              keyboardType="decimal-pad"
                              maxLength={5}
                              placeholder="0.0"
                              placeholderTextColor={COLORS.textLight}
                            />
                            <Text style={styles.unitSuffix}>in</Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setSaveFitToProfile((v) => !v)}
                    style={styles.saveCheckRow}
                  >
                    <Ionicons
                      name={saveFitToProfile ? 'checkbox' : 'square-outline'}
                      size={19}
                      color={saveFitToProfile ? COLORS.primary : COLORS.textLight}
                    />
                    <Text style={styles.saveCheckText}>
                      Save these measurements to my profile for future orders
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {fitError ? (
                <View style={[styles.inlineErrBox, { marginTop: 0 }]}>
                  <Ionicons name="alert-circle-outline" size={15} color={COLORS.error} />
                  <Text style={styles.inlineErrText}>{fitError}</Text>
                </View>
              ) : null}

              <PrimaryButton
                title="Continue to Delivery"
                iconRight="arrow-forward"
                onPress={async () => {
                  setFitError('');
                  if (fitMethod !== 'SAMPLE_BLOUSE') {
                    const err = validateMeasurements(measurements, true);
                    if (err) {
                      setFitError(err);
                      return;
                    }
                    if (saveFitToProfile && (fitMethod === 'CUSTOM' || editingSavedFit)) {
                      saveMeasurements(measurements).catch(() => {});
                    }
                  }
                  setStep('LOGISTICS');
                }}
                fullWidth
                size="lg"
              />
            </View>
          ) : null}

          {step === 'LOGISTICS' ? (
            <View style={styles.card}>
              <Text style={styles.heading}>Fabric transit</Text>

              <TouchableOpacity
                onPress={() => setCourierOption('SELF')}
                style={[styles.choice, courierOption === 'SELF' && styles.choiceActive]}
              >
                <Ionicons
                  name="cube-outline"
                  size={18}
                  color={courierOption === 'SELF' ? COLORS.primary : COLORS.textMuted}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.choiceTitle}>Self courier / Drop at atelier</Text>
                  <Text style={styles.choiceSub}>Dwaraka Nagar, Visakhapatnam</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setCourierOption('BOUTIQUE')}
                style={[styles.choice, courierOption === 'BOUTIQUE' && styles.choiceActive]}
              >
                <Ionicons
                  name="bicycle-outline"
                  size={18}
                  color={courierOption === 'BOUTIQUE' ? COLORS.primary : COLORS.textMuted}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.choiceTitle}>Doorstep pickup & drop</Text>
                  <Text style={styles.choiceSub}>Collected & delivered at home</Text>
                </View>
              </TouchableOpacity>

              <View style={styles.infoNoteBox}>
                <Ionicons name="information-circle-outline" size={16} color={COLORS.secondaryDark} />
                <Text style={styles.infoNoteCopy}>
                  Courier charges are excluded from the stitching price. We will share the courier receipt on dispatch.
                </Text>
              </View>

              {courierOption === 'BOUTIQUE' ? (
                <View style={{ marginTop: 14 }}>
                  <Text style={styles.fieldLabel}>Select pickup slot</Text>
                  <View style={styles.slotGrid}>
                    {PICKUP_TIME_SLOTS.map((slot) => (
                      <TouchableOpacity
                        key={slot}
                        onPress={() => setPickupSlot(slot)}
                        style={[styles.slotChip, pickupSlot === slot && styles.slotChipActive]}
                      >
                        <Text
                          style={[
                            styles.slotText,
                            pickupSlot === slot && { color: '#fff' },
                          ]}
                        >
                          {slot}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ) : null}

              <View style={styles.singleAddrCard}>
                <View style={styles.singleAddrTop}>
                  <Text style={styles.singleAddrLabel}>DELIVER TO</Text>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => {
                      if (savedAddresses.length === 0) {
                        handleOpenAddAddress();
                      } else {
                        setEditingCustomAddress(false);
                      }
                      setShowAddressPicker(true);
                    }}
                  >
                    <Text style={styles.changeAddrText}>
                      {deliveryAddress.trim() ? 'Change' : 'Add address'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {deliveryAddress.trim() ? (
                  <View style={{ marginTop: 6 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                      <Text style={styles.savedAddrName} numberOfLines={1}>
                        {recipientName || user?.name || 'Customer'}
                      </Text>
                      <View style={styles.savedAddrPill}>
                        <Text style={styles.savedAddrPillText}>{selectedLabel}</Text>
                      </View>
                    </View>
                    <Text style={styles.savedAddrBody} numberOfLines={2}>
                      {deliveryAddress}
                    </Text>
                    {recipientPhone ? (
                      <Text style={styles.savedAddrPhone}>+91 {recipientPhone}</Text>
                    ) : null}
                  </View>
                ) : (
                  <Text style={[styles.savedAddrBody, { marginTop: 6 }]}>
                    No delivery address selected yet. Tap Add address to continue.
                  </Text>
                )}
              </View>

              <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Instructions (optional)</Text>
              <TextInput
                style={styles.input}
                value={specialInstructions}
                onChangeText={setSpecialInstructions}
                placeholder="Call before arrival, event date..."
                placeholderTextColor={COLORS.textLight}
                maxLength={250}
              />

              {/* Optional Boutique Finishing Add-Ons */}
              <View style={styles.addonsSection}>
                <View style={styles.addonsHead}>
                  <Text style={styles.addonsEyebrow}>FINISHING & ADD-ONS</Text>
                  {addonsTotal > 0 ? (
                    <Text style={styles.addonsSum}>+{formatINR(addonsTotal)}</Text>
                  ) : (
                    <Text style={styles.addonsOpt}>Optional</Text>
                  )}
                </View>
                {CHECKOUT_ADDONS.map((addon, idx) => {
                  const checked = selectedAddons.includes(addon.id);
                  return (
                    <TouchableOpacity
                      key={addon.id}
                      activeOpacity={0.82}
                      onPress={() => toggleAddon(addon.id)}
                      style={[
                        styles.addonRow,
                        idx < CHECKOUT_ADDONS.length - 1 && styles.addonBorder,
                      ]}
                    >
                      <Ionicons
                        name={checked ? 'checkbox' : 'square-outline'}
                        size={19}
                        color={checked ? COLORS.primary : COLORS.textLight}
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.addonLabel,
                            checked && { color: COLORS.primary },
                          ]}
                        >
                          {addon.label}
                        </Text>
                        <Text style={styles.addonDesc}>{addon.desc}</Text>
                      </View>
                      <Text style={styles.addonPrice}>+{formatINR(addon.price)}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <PrimaryButton
                title={`Continue to Payment • ${formatINR(totalAmount)}`}
                iconRight="arrow-forward"
                onPress={handleGoToPayment}
                loading={submitting}
                fullWidth
                size="lg"
                style={{ marginTop: 20 }}
              />
            </View>
          ) : null}

          {step === 'PAYMENT' ? (
            <View style={{ gap: 14 }}>
              {/* Clean 2-Mode Switch: Pay Online vs Pay at Boutique (walk-in only) */}
              {courierOption === 'BOUTIQUE' ? (
                <View style={styles.modeSwitchWrap}>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => {
                      if (payMethod === 'COUNTER') setPayMethod('UPI');
                    }}
                    style={[
                      styles.modeSwitchBtn,
                      payMethod !== 'COUNTER' && styles.modeSwitchBtnActive,
                    ]}
                  >
                    <Ionicons
                      name="phone-portrait-outline"
                      size={15}
                      color={payMethod !== 'COUNTER' ? '#FFFFFF' : COLORS.textMuted}
                    />
                    <Text
                      style={[
                        styles.modeSwitchText,
                        payMethod !== 'COUNTER' && styles.modeSwitchTextActive,
                      ]}
                    >
                      Pay Online
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => setPayMethod('COUNTER')}
                    style={[
                      styles.modeSwitchBtn,
                      payMethod === 'COUNTER' && styles.modeSwitchBtnActive,
                    ]}
                  >
                    <Ionicons
                      name="storefront-outline"
                      size={15}
                      color={payMethod === 'COUNTER' ? '#FFFFFF' : COLORS.textMuted}
                    />
                    <Text
                      style={[
                        styles.modeSwitchText,
                        payMethod === 'COUNTER' && styles.modeSwitchTextActive,
                      ]}
                    >
                      Pay at Boutique
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              {payMethod === 'COUNTER' ? (
                /* Mode B: Pay at Boutique — no timer, no split toggle, zero confusion */
                <View style={styles.counterCard}>
                  <View style={styles.counterWalkInPill}>
                    <Ionicons name="walk-outline" size={12} color={COLORS.warning} />
                    <Text style={styles.counterWalkInText}>WALK-IN / IN-STORE ONLY</Text>
                  </View>
                  <View style={styles.counterIconWrap}>
                    <Ionicons name="storefront-outline" size={26} color={COLORS.primary} />
                  </View>
                  <Text style={styles.counterAmount}>{formatINR(totalAmount)}</Text>
                  <Text style={styles.counterTitle}>Due at Boutique Counter</Text>
                  <Text style={styles.counterSub}>
                    No online payment needed today. Pay by cash or UPI when you drop off your saree cloth at our atelier.
                  </Text>
                  <View style={styles.counterHoldBanner}>
                    <Ionicons name="time-outline" size={15} color={COLORS.warning} />
                    <Text style={styles.counterHoldText}>
                      48-hour hold: Visit our counter within 48 hours to confirm your tailoring slot.
                    </Text>
                  </View>
                  <View style={styles.counterAddrPill}>
                    <Ionicons name="location-outline" size={14} color={COLORS.secondaryDark} />
                    <Text style={styles.counterAddrText} numberOfLines={2}>
                      {APP_CONFIG.address}
                    </Text>
                  </View>
                </View>
              ) : (
                <>
                  {/* Mode A: Pay Online — Timer + 20% / Full Split + UPI / Card */}
                  <View style={styles.payHeroCard}>
                    <View style={styles.payHeroTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.payHeroEyebrow}>AMOUNT TO PAY NOW</Text>
                        <Text style={styles.payHeroAmount}>{formatINR(payableNow)}</Text>
                        <Text style={styles.payHeroSub}>
                          {balanceLater > 0
                            ? `${formatINR(balanceLater)} balance due on delivery`
                            : 'Full payment • ₹0 balance due'}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.timerPill,
                          timeLeft < 120 && styles.timerPillUrgent,
                        ]}
                      >
                        <Ionicons
                          name="time-outline"
                          size={13}
                          color={timeLeft < 120 ? COLORS.error : COLORS.warning}
                        />
                        <Text
                          style={[
                            styles.timerText,
                            timeLeft < 120 && { color: COLORS.error },
                          ]}
                        >
                          {formatTimer(timeLeft)}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.splitToggle}>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => setPaymentType('ADVANCE_20')}
                        style={[
                          styles.splitOption,
                          paymentType === 'ADVANCE_20' && styles.splitOptionActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.splitOptionText,
                            paymentType === 'ADVANCE_20' && styles.splitOptionTextActive,
                          ]}
                        >
                          20% Advance ({formatINR(Math.round(totalAmount * 0.2))})
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => setPaymentType('FULL')}
                        style={[
                          styles.splitOption,
                          paymentType === 'FULL' && styles.splitOptionActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.splitOptionText,
                            paymentType === 'FULL' && styles.splitOptionTextActive,
                          ]}
                        >
                          Full ({formatINR(totalAmount)})
                        </Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.timerTrack}>
                      <View
                        style={[
                          styles.timerFill,
                          {
                            width: `${Math.max(
                              0,
                              Math.min(100, (timeLeft / APP_CONFIG.paymentTimeoutSeconds) * 100)
                            )}%`,
                            backgroundColor: timeLeft < 120 ? COLORS.error : COLORS.primary,
                          },
                        ]}
                      />
                    </View>
                  </View>

                  {/* Clean Online Method Card (UPI | Card only) */}
                  <View style={styles.methodsCard}>
                    <View style={styles.methodTabs}>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => setPayMethod('UPI')}
                        style={[
                          styles.methodTab,
                          payMethod === 'UPI' && styles.methodTabActive,
                        ]}
                      >
                        <Ionicons
                          name="flash-outline"
                          size={15}
                          color={payMethod === 'UPI' ? '#FFFFFF' : COLORS.textMuted}
                        />
                        <Text
                          style={[
                            styles.methodTabText,
                            payMethod === 'UPI' && styles.methodTabTextActive,
                          ]}
                        >
                          UPI
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => setPayMethod('CARD')}
                        style={[
                          styles.methodTab,
                          payMethod === 'CARD' && styles.methodTabActive,
                        ]}
                      >
                        <Ionicons
                          name="card-outline"
                          size={15}
                          color={payMethod === 'CARD' ? '#FFFFFF' : COLORS.textMuted}
                        />
                        <Text
                          style={[
                            styles.methodTabText,
                            payMethod === 'CARD' && styles.methodTabTextActive,
                          ]}
                        >
                          Card
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {payMethod === 'UPI' ? (
                  <View style={styles.methodBody}>
                    <Text style={styles.methodHint}>Choose your UPI app</Text>
                    <View style={styles.upiCircleRow}>
                      {[
                        { name: 'PhonePe', short: 'PhonePe', icon: <PhonePeBadge size={30} /> },
                        { name: 'Google Pay', short: 'GPay', icon: <GooglePayBadge size={30} /> },
                        { name: 'Paytm', short: 'Paytm', icon: <PaytmBadge size={30} /> },
                        { name: 'BHIM', short: 'BHIM', icon: <BhimBadge size={30} /> },
                      ].map((app) => {
                        const active = selectedUpiApp === app.name;
                        return (
                          <TouchableOpacity
                            key={app.name}
                            activeOpacity={0.8}
                            onPress={() => {
                                                        setSelectedUpiApp(app.name);
                            }}
                            style={styles.upiCircleItem}
                          >
                            <View
                              style={[
                                styles.upiCircleBadge,
                                active && styles.upiCircleBadgeActive,
                              ]}
                            >
                              {app.icon}
                            </View>
                            <Text
                              style={[
                                styles.upiCircleLabel,
                                active && { color: COLORS.primary, fontFamily: FONTS.sansSemiBold },
                              ]}
                              numberOfLines={1}
                            >
                              {app.short}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {/* Copyable UPI ID row */}
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={handleCopyUpi}
                      style={styles.upiCopyBar}
                    >
                      <Text style={styles.upiCopyVal} numberOfLines={1}>
                        {APP_CONFIG.upiVpa}
                      </Text>
                      <View style={styles.upiCopyBtn}>
                        <Ionicons
                          name={upiCopied ? 'checkmark' : 'copy-outline'}
                          size={13}
                          color={upiCopied ? COLORS.success : COLORS.primary}
                        />
                        <Text
                          style={[
                            styles.upiCopyBtnText,
                            upiCopied && { color: COLORS.success },
                          ]}
                        >
                          {upiCopied ? 'Copied' : 'Copy'}
                        </Text>
                      </View>
                    </TouchableOpacity>

                    <View style={styles.upiActionsRow}>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => setShowQr((v) => !v)}
                        style={styles.qrToggle}
                      >
                        <Ionicons name="qr-code-outline" size={15} color={COLORS.primary} />
                        <Text style={styles.qrToggleText}>{showQr ? 'Hide QR' : 'Show QR'}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={handleOpenUpiLink}
                        style={styles.qrToggle}
                      >
                        <Ionicons name="open-outline" size={15} color={COLORS.primary} />
                        <Text style={styles.qrToggleText}>Open App</Text>
                      </TouchableOpacity>
                    </View>

                    {showQr ? (
                      <View style={styles.qrCleanWrap}>
                        <View style={styles.qrFrame}>
                          <QRCode
                            value={upiUri}
                            size={156}
                            color="#1F1918"
                            backgroundColor="#FFFFFF"
                          />
                        </View>
                        <Text style={styles.qrSub}>
                          Scan with any UPI app to pay exact {formatINR(payableNow)}
                        </Text>
                        <Text style={styles.qrMeta}>
                          {APP_CONFIG.upiPayeeName} • Order #{createdOrder?.orderNumber || 'NEW'}
                        </Text>
                      </View>
                    ) : null}

                    {/* Easy Proof: One-tap WhatsApp screenshot + optional UTR */}
                    <View style={styles.proofDivider} />
                    <Text style={styles.proofHeading}>After paying, confirm your payment</Text>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => {
                        if (createdOrder) {
                          setWaProofSent(true);
                          setUpiRefError('');
                          sharePaymentProofOnWhatsApp(
                            createdOrder,
                            payableNow,
                            paymentType,
                            upiRef
                          );
                        }
                      }}
                      style={[
                        styles.waProofBtn,
                        waProofSent && styles.waProofBtnSent,
                      ]}
                    >
                      <Ionicons
                        name={waProofSent ? 'checkmark-circle' : 'logo-whatsapp'}
                        size={19}
                        color={COLORS.whatsapp}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.waProofTitle}>
                          {waProofSent
                            ? 'Screenshot Ready — Tap to Resend'
                            : 'Send Screenshot on WhatsApp'}
                        </Text>
                        <Text style={styles.waProofSub}>
                          {waProofSent
                            ? 'You can now tap "I Have Paid • Submit for Verification" below'
                            : `Fastest — pre-fills Order #${createdOrder?.orderNumber || ''} & ${formatINR(payableNow)}`}
                        </Text>
                      </View>
                      <Ionicons
                        name={waProofSent ? 'refresh-outline' : 'chevron-forward'}
                        size={16}
                        color={COLORS.whatsapp}
                      />
                    </TouchableOpacity>

                    <Text style={styles.optionalUtrLabel}>
                      Or enter 12-digit UTR / Ref no. (optional)
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        upiRefError ? { borderColor: COLORS.error } : null,
                      ]}
                      placeholder="e.g. 432156789012"
                      placeholderTextColor={COLORS.textLight}
                      value={upiRef}
                      onChangeText={(v) => {
                        setUpiRef(v.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 22));
                        if (upiRefError) setUpiRefError('');
                      }}
                      autoCapitalize="characters"
                      autoCorrect={false}
                      maxLength={22}
                    />
                    {upiRefError ? (
                      <Text style={styles.utrErrText}>{upiRefError}</Text>
                    ) : null}
                  </View>
                ) : (
                  <View style={styles.methodBody}>
                    <View style={styles.cardBrandRow}>
                      <Text style={styles.methodHint}>Enter card details</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                        {renderCardNetwork() || (
                          <>
                            <VisaBadge />
                            <MastercardBadge />
                            <RupayBadge />
                          </>
                        )}
                      </View>
                    </View>

                    {cardError ? (
                      <View style={styles.cardErrBox}>
                        <Ionicons name="alert-circle-outline" size={15} color={COLORS.error} />
                        <Text style={styles.cardErrText}>{cardError}</Text>
                      </View>
                    ) : null}

                    <TextInput
                      style={[styles.input, { marginBottom: 10 }]}
                      placeholder="Name on card"
                      placeholderTextColor={COLORS.textLight}
                      value={cardName}
                      onChangeText={(v) => {
                        setCardName(sanitizeName(v, 50));
                        if (cardError) setCardError('');
                      }}
                      maxLength={50}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="Card number (16 digits)"
                      placeholderTextColor={COLORS.textLight}
                      value={cardNumber}
                      onChangeText={(v) => {
                        setCardNumber(sanitizeCardNumber(v));
                        if (cardError) setCardError('');
                      }}
                      keyboardType="number-pad"
                      maxLength={19}
                    />
                    <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                      <TextInput
                        style={[styles.input, { flex: 1 }]}
                        placeholder="MM/YY"
                        placeholderTextColor={COLORS.textLight}
                        value={cardExpiry}
                        onChangeText={(v) => {
                          setCardExpiry(sanitizeCardExpiry(v));
                          if (cardError) setCardError('');
                        }}
                        keyboardType="number-pad"
                        maxLength={5}
                      />
                      <TextInput
                        style={[styles.input, { flex: 1 }]}
                        placeholder="CVV"
                        placeholderTextColor={COLORS.textLight}
                        value={cardCvv}
                        onChangeText={(v) => {
                          setCardCvv(sanitizeDigits(v, 4));
                          if (cardError) setCardError('');
                        }}
                        keyboardType="number-pad"
                        secureTextEntry
                        maxLength={4}
                      />
                    </View>
                  </View>
                )}
              </View>
                </>
              )}

              {/* 3. Simple Bill Summary */}
              <View style={styles.card}>
                <View style={styles.summaryMetaBar}>
                  <View style={styles.summaryMetaPill}>
                    <Text style={styles.summaryMetaText}>
                      {fitMethod === 'SAMPLE_BLOUSE' ? 'Sample blouse' : 'Custom fit'}
                    </Text>
                  </View>
                  <View style={styles.summaryMetaPill}>
                    <Text style={styles.summaryMetaText} numberOfLines={1}>
                      {selectedLabel} • {courierOption === 'BOUTIQUE' ? 'Pickup & Drop' : 'Self Courier'}
                    </Text>
                  </View>
                </View>

                <View style={styles.priceRow}>
                  <Text style={styles.priceK}>Stitching</Text>
                  <Text style={styles.priceV}>{formatINR(baseAmount)}</Text>
                </View>
                {addonsTotal > 0 ? (
                  <View style={styles.priceRow}>
                    <Text style={styles.priceK}>Add-ons ({chosenAddons.length})</Text>
                    <Text style={styles.priceV}>+{formatINR(addonsTotal)}</Text>
                  </View>
                ) : null}
                <View style={styles.priceRow}>
                  <Text style={styles.priceK}>Courier</Text>
                  <Text style={[styles.priceV, { color: COLORS.warning }]}>Excluded</Text>
                </View>
                <View style={styles.priceDivider} />
                <View style={styles.priceRow}>
                  <Text style={styles.priceTotalK}>
                    {payMethod === 'COUNTER' ? 'Due at counter' : 'Pay now'}
                  </Text>
                  <Text style={styles.priceTotalV}>
                    {formatINR(payMethod === 'COUNTER' ? totalAmount : payableNow)}
                  </Text>
                </View>
                {payMethod !== 'COUNTER' && balanceLater > 0 ? (
                  <View style={styles.priceRow}>
                    <Text style={styles.priceK}>Balance on delivery</Text>
                    <Text style={styles.priceV}>{formatINR(balanceLater)}</Text>
                  </View>
                ) : null}
              </View>

              {/* 4. Primary Action + Trust Caption */}
              <PrimaryButton
                title={
                  payMethod === 'COUNTER'
                    ? 'Reserve Order • Pay at Boutique'
                    : payMethod === 'UPI'
                    ? 'I Have Paid • Submit for Verification'
                    : `Pay ${formatINR(payableNow)}`
                }
                icon={payMethod === 'COUNTER' ? 'checkmark-circle-outline' : 'lock-closed-outline'}
                onPress={handlePay}
                loading={submitting}
                fullWidth
                size="lg"
              />

              <View style={styles.trustRow}>
                <Ionicons name="shield-checkmark-outline" size={13} color={COLORS.textLight} />
                <Text style={styles.trustText}>
                  Encrypted checkout • Free alteration guarantee
                </Text>
              </View>
            </View>
          ) : null}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Select / Add Delivery Address Modal */}
      <Modal
        visible={showAddressPicker}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setEditingCustomAddress(false);
          setShowAddressPicker(false);
        }}
      >
        <KeyboardAvoidingView
          behavior="padding"
          style={styles.modalBackdrop}
        >
          <View style={styles.addrModalCard}>
            <View style={styles.addrModalHeader}>
              <Text style={styles.addrModalTitle}>
                {editingCustomAddress ? 'Add Address' : 'Select Delivery Address'}
              </Text>
              <TouchableOpacity
                hitSlop={8}
                onPress={() => {
                  setEditingCustomAddress(false);
                  setShowAddressPicker(false);
                }}
              >
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {!editingCustomAddress ? (
                <View style={{ gap: 10 }}>
                  {savedAddresses.map((addr) => {
                    const selected = selectedAddressId === addr.id;
                    return (
                      <TouchableOpacity
                        key={addr.id}
                        activeOpacity={0.85}
                        onPress={() => handleSelectSavedAddress(addr)}
                        style={[styles.savedAddrCard, selected && styles.savedAddrCardActive]}
                      >
                        <View style={[styles.radio, selected && styles.radioActive, { marginTop: 2 }]}>
                          {selected ? <View style={styles.radioDot} /> : null}
                        </View>
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                            <Text style={styles.savedAddrName}>
                              {addr.recipientName || user?.name || 'Customer'}
                            </Text>
                            <View style={styles.savedAddrPill}>
                              <Text style={styles.savedAddrPillText}>{addr.label}</Text>
                            </View>
                            {addr.isDefault ? (
                              <Text style={styles.savedAddrDefault}>Default</Text>
                            ) : null}
                          </View>
                          <Text style={styles.savedAddrBody} numberOfLines={2}>
                            {formatAddr(addr)}
                          </Text>
                          <Text style={styles.savedAddrPhone}>
                            +91 {addr.phone || user?.mobile || '—'}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}

                  <PrimaryButton
                    title="Add New Address"
                    variant="outline"
                    icon="add-outline"
                    onPress={handleOpenAddAddress}
                    fullWidth
                    style={{ marginTop: 6 }}
                  />
                </View>
              ) : (
                <View>
                  <Text style={styles.fieldLabel}>Label</Text>
                  <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                    {['Home', 'Work', 'Other'].map((lbl) => (
                      <TouchableOpacity
                        key={lbl}
                        onPress={() => setNewAddrLabel(lbl)}
                        style={[styles.slotChip, newAddrLabel === lbl && styles.slotChipActive]}
                      >
                        <Text
                          style={[
                            styles.slotText,
                            newAddrLabel === lbl && { color: '#fff' },
                          ]}
                        >
                          {lbl}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={styles.fieldLabel}>Recipient name *</Text>
                  <TextInput
                    style={styles.input}
                    value={newAddrName}
                    onChangeText={(v) => setNewAddrName(sanitizeName(v, 50))}
                    placeholder="Full name"
                    placeholderTextColor={COLORS.textLight}
                    maxLength={50}
                  />

                  <Text style={[styles.fieldLabel, { marginTop: 12 }]}>
                    Phone number ({newAddrPhone.length}/10) *
                  </Text>
                  <TextInput
                    style={styles.input}
                    value={newAddrPhone}
                    onChangeText={(v) => setNewAddrPhone(sanitizeDigits(v, 10))}
                    keyboardType="number-pad"
                    placeholder="10-digit mobile number"
                    placeholderTextColor={COLORS.textLight}
                    maxLength={10}
                  />

                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: 12,
                      marginBottom: 6,
                    }}
                  >
                    <Text style={[styles.fieldLabel, { marginBottom: 0 }]}>Street address *</Text>
                    <TouchableOpacity onPress={handleUseLiveLocation} disabled={locating}>
                      <Text style={styles.liveLocText}>
                        {locating ? 'Locating...' : 'Use live location'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={newAddrStreet}
                    onChangeText={setNewAddrStreet}
                    placeholder="Door no., building, street, landmark"
                    placeholderTextColor={COLORS.textLight}
                    multiline
                    maxLength={200}
                  />

                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.fieldLabel}>City *</Text>
                      <TextInput
                        style={styles.input}
                        value={newAddrCity}
                        onChangeText={(v) => setNewAddrCity(sanitizeCityState(v, 40))}
                        placeholder="City"
                        placeholderTextColor={COLORS.textLight}
                        maxLength={40}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.fieldLabel}>Pincode *</Text>
                      <TextInput
                        style={styles.input}
                        value={newAddrPincode}
                        onChangeText={(v) => setNewAddrPincode(sanitizeDigits(v, 6))}
                        keyboardType="number-pad"
                        placeholder="530016"
                        placeholderTextColor={COLORS.textLight}
                        maxLength={6}
                      />
                    </View>
                  </View>

                  <Text style={[styles.fieldLabel, { marginTop: 12 }]}>State</Text>
                  <TextInput
                    style={styles.input}
                    value={newAddrState}
                    onChangeText={(v) => {
                      setNewAddrState(sanitizeCityState(v, 40));
                      if (addrError) setAddrError('');
                    }}
                    placeholder="State"
                    placeholderTextColor={COLORS.textLight}
                    maxLength={40}
                  />

                  {addrError ? (
                    <View style={[styles.inlineErrBox, { marginTop: 12 }]}>
                      <Ionicons name="alert-circle-outline" size={15} color={COLORS.error} />
                      <Text style={styles.inlineErrText}>{addrError}</Text>
                    </View>
                  ) : null}

                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
                    {savedAddresses.length > 0 ? (
                      <PrimaryButton
                        title="Back"
                        variant="outline"
                        onPress={() => setEditingCustomAddress(false)}
                        style={{ flex: 0.4 }}
                      />
                    ) : null}
                    <PrimaryButton
                      title="Save & Use Address"
                      onPress={handleConfirmCustomAddress}
                      style={{ flex: savedAddresses.length > 0 ? 0.6 : 1 }}
                    />
                  </View>
                </View>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Session Timeout Modal */}
      <Modal
        visible={timedOut}
        transparent
        animationType="fade"
        onRequestClose={() => setTimedOut(false)}
      >
        <View style={styles.modalBackdropCenter}>
          <View style={styles.timeoutCard}>
            <Ionicons name="hourglass-outline" size={28} color={COLORS.warning} />
            <Text style={styles.timeoutTitle}>Session Timed Out</Text>
            <Text style={styles.timeoutSub}>
              Restart the timer to continue payment, or complete it anytime from My Orders.
            </Text>
            <PrimaryButton
              title="Restart Timer"
              onPress={() => {
                setTimeLeft(APP_CONFIG.paymentTimeoutSeconds);
                setTimedOut(false);
              }}
              fullWidth
              style={{ marginTop: 18 }}
            />
            <PrimaryButton
              title="Go to My Orders"
              variant="outline"
              onPress={() => {
                setTimedOut(false);
                navigation.replace('MyOrders');
              }}
              fullWidth
              style={{ marginTop: 10 }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  stepWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 28,
    backgroundColor: COLORS.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  stepItem: { alignItems: 'center', gap: 4 },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNum: { fontFamily: FONTS.sansBold, fontSize: 11.5, color: COLORS.textMuted },
  stepLabel: { fontFamily: FONTS.sansMedium, fontSize: 11, color: COLORS.textLight },
  stepLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: COLORS.border,
    marginBottom: 15,
    marginHorizontal: 10,
  },
  scroll: { padding: SPACING.xl, paddingBottom: 40, gap: 14 },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  summaryTitle: { fontFamily: FONTS.serifMedium, fontSize: 15, color: COLORS.text },
  summaryThumb: {
    width: 44,
    height: 52,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceElevated,
  },
  inlineErrBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.errorSoft,
    padding: 9,
    borderRadius: RADIUS.sm,
    marginTop: 10,
  },
  inlineErrText: {
    flex: 1,
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.error,
  },
  summarySub: { fontFamily: FONTS.sans, fontSize: 11.5, color: COLORS.textMuted, marginTop: 1 },
  summaryPrice: { fontFamily: FONTS.serif, fontSize: 19, color: COLORS.primary },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  heading: { fontFamily: FONTS.serifMedium, fontSize: 19, color: COLORS.text, marginBottom: 10 },
  link: { fontFamily: FONTS.sansSemiBold, fontSize: 12.5, color: COLORS.primary, textDecorationLine: 'underline', marginBottom: 10 },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceWarm,
    marginBottom: 10,
  },
  choiceActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  choiceTitle: { fontFamily: FONTS.sansSemiBold, fontSize: 14, color: COLORS.text },
  choiceSub: { fontFamily: FONTS.sans, fontSize: 12, color: COLORS.textMuted, marginTop: 1 },
  noteBox: {
    backgroundColor: COLORS.secondarySoft,
    padding: 12,
    borderRadius: RADIUS.sm,
    marginTop: 4,
  },
  noteHint: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.secondaryDark,
    marginBottom: 8,
  },
  infoNoteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.secondarySoft,
    borderRadius: RADIUS.sm,
    padding: 10,
    marginTop: 4,
  },
  infoNoteCopy: {
    flex: 1,
    fontFamily: FONTS.sans,
    fontSize: 12,
    color: COLORS.text,
    lineHeight: 17,
  },
  measureGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 },
  measureField: { width: '48%' },
  fieldLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 5,
  },
  measureInput: {
    height: 44,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.text,
  },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slotChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceWarm,
  },
  slotChipActive: { backgroundColor: COLORS.primaryFill, borderColor: COLORS.primaryFill },
  slotText: { fontFamily: FONTS.sansMedium, fontSize: 12, color: COLORS.text },
  singleAddrCard: {
    marginTop: 14,
    padding: 14,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  singleAddrTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  singleAddrLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    color: COLORS.textLight,
    letterSpacing: 1.4,
  },
  changeAddrText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.primary,
    textDecorationLine: 'underline',
  },
  savedAddrName: { fontFamily: FONTS.sansSemiBold, fontSize: 13.5, color: COLORS.text },
  savedAddrPill: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: RADIUS.sm,
  },
  savedAddrPillText: { fontFamily: FONTS.sansMedium, fontSize: 10, color: COLORS.textMuted },
  savedAddrDefault: { fontFamily: FONTS.sansSemiBold, fontSize: 10.5, color: COLORS.success },
  savedAddrBody: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    color: COLORS.textMuted,
    marginTop: 4,
    lineHeight: 18,
  },
  savedAddrPhone: { fontFamily: FONTS.sansMedium, fontSize: 12, color: COLORS.text, marginTop: 3 },
  input: {
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 13,
    height: 46,
    fontFamily: FONTS.sans,
    fontSize: 14,
    color: COLORS.text,
  },
  textArea: { height: 74, textAlignVertical: 'top', paddingTop: 10 },
  timerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  secureText: { fontFamily: FONTS.sansSemiBold, fontSize: 12.5, color: COLORS.success },
  timerText: { fontFamily: FONTS.sansBold, fontSize: 12.5, color: COLORS.warning },
  payTypeRow: { flexDirection: 'row', gap: 10 },
  payCard: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    backgroundColor: COLORS.surface,
  },
  payCardActive: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
    backgroundColor: COLORS.primarySoft,
  },
  payTitle: { fontFamily: FONTS.sansMedium, fontSize: 12.5, color: COLORS.textMuted },
  payAmt: { fontFamily: FONTS.serif, fontSize: 21, color: COLORS.primary, marginTop: 2 },
  paySub: { fontFamily: FONTS.sans, fontSize: 11, color: COLORS.textLight, marginTop: 2 },
  methodsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  methodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  methodBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 2,
  },
  methodDivider: { height: StyleSheet.hairlineWidth, backgroundColor: COLORS.border },
  methodTitle: { fontFamily: FONTS.sansSemiBold, fontSize: 14, color: COLORS.text },
  recommendedText: {
    fontFamily: FONTS.sansBold,
    fontSize: 10,
    color: COLORS.success,
    letterSpacing: 0.8,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: COLORS.primary },
  radioDot: { width: 9, height: 9, borderRadius: 4.5, backgroundColor: COLORS.primary },
  upiAppsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  upiAppBtn: {
    width: '48%',
    flexDirection: 'row',
    gap: 9,
    paddingVertical: 10,
    paddingHorizontal: 11,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceWarm,
    alignItems: 'center',
  },
  upiAppBtnActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  upiAppText: { fontFamily: FONTS.sansSemiBold, fontSize: 13 },
  upiActionsRow: { flexDirection: 'row', gap: 8 },
  qrToggle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    backgroundColor: COLORS.surfaceWarm,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  qrToggleText: { fontFamily: FONTS.sansSemiBold, fontSize: 12.5, color: COLORS.primary },
  qrFrame: {
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
  },
  qrSub: { fontFamily: FONTS.sansMedium, fontSize: 12, color: COLORS.textMuted, marginTop: 10, textAlign: 'center' },
  qrMeta: { fontFamily: FONTS.sans, fontSize: 11, color: COLORS.textLight, marginTop: 2, textAlign: 'center' },
  proofDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.border,
    marginVertical: 14,
  },
  proofHeading: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.text,
    marginBottom: 9,
  },
  waProofBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.whatsapp,
    backgroundColor: COLORS.successSoft,
  },
  waProofBtnSent: {
    borderWidth: 1.5,
  },
  waProofTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.whatsapp,
  },
  waProofSub: {
    fontFamily: FONTS.sans,
    fontSize: 11.5,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  optionalUtrLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.textMuted,
    marginTop: 12,
    marginBottom: 6,
  },
  utrErrText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.error,
    marginTop: 5,
  },
  cardErrBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.errorSoft,
    padding: 9,
    borderRadius: RADIUS.sm,
    marginBottom: 10,
  },
  cardErrText: { fontFamily: FONTS.sansMedium, fontSize: 12, color: COLORS.error, flex: 1 },
  priceHead: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
    color: COLORS.textLight,
    letterSpacing: 1.4,
    marginBottom: 10,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  priceK: { fontFamily: FONTS.sans, fontSize: 13.5, color: COLORS.textMuted },
  priceV: { fontFamily: FONTS.sansSemiBold, fontSize: 13.5, color: COLORS.text },
  priceDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.border,
    marginVertical: 8,
  },
  priceTotalK: { fontFamily: FONTS.sansSemiBold, fontSize: 14.5, color: COLORS.text },
  priceTotalV: { fontFamily: FONTS.serif, fontSize: 19, color: COLORS.primary },
  modalBackdrop: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'flex-end' },
  modalBackdropCenter: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'center', padding: 24 },
  addrModalCard: {
    width: '100%',
    maxHeight: '88%',
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 32,
  },
  addrModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  addrModalTitle: { fontFamily: FONTS.serifMedium, fontSize: 20, color: COLORS.text },
  savedAddrCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  savedAddrCardActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  liveLocText: { fontFamily: FONTS.sansSemiBold, fontSize: 12, color: COLORS.primary },
  timeoutCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 24,
    alignItems: 'center',
  },
  timeoutTitle: { fontFamily: FONTS.serifMedium, fontSize: 21, color: COLORS.text, marginTop: 10 },
  timeoutSub: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  // Fit step polish
  sectionMiniEyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    color: COLORS.secondaryDark,
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  guideLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primarySoft,
  },
  guideLinkText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.primary,
  },
  choiceTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexWrap: 'wrap',
  },
  fitTag: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  fitTagText: {
    fontFamily: FONTS.sansBold,
    fontSize: 9,
    color: COLORS.primary,
    letterSpacing: 0.6,
  },
  subPanelTitle: {
    fontFamily: FONTS.serifMedium,
    fontSize: 16,
    color: COLORS.text,
    marginBottom: 10,
  },
  sampleStepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  sampleStepBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderLight,
  },
  sampleStepNum: {
    fontFamily: FONTS.serifRegular,
    fontSize: 16,
    color: COLORS.secondaryDark,
    width: 24,
  },
  sampleStepText: {
    flex: 1,
    fontFamily: FONTS.sans,
    fontSize: 13,
    color: COLORS.text,
    lineHeight: 18,
  },
  editInlineLink: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.primary,
    textDecorationLine: 'underline',
  },
  clearSmallLink: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textLight,
    textDecorationLine: 'underline',
  },
  savedGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  savedStatCell: {
    width: '23%',
    backgroundColor: COLORS.surfaceWarm,
    borderRadius: RADIUS.sm,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },
  savedStatLabel: {
    fontFamily: FONTS.sans,
    fontSize: 10.5,
    color: COLORS.textLight,
  },
  savedStatVal: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.text,
    marginTop: 2,
  },
  measureLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  rangeHint: {
    fontFamily: FONTS.sans,
    fontSize: 10,
    color: COLORS.textLight,
  },
  unitInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
  },
  unitInputError: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.errorSoft,
  },
  unitInput: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.text,
  },
  unitSuffix: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textLight,
    marginLeft: 6,
  },
  saveCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.borderLight,
  },
  saveCheckText: {
    flex: 1,
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    color: COLORS.textMuted,
  },
  // Restructured clean payment step styles
  payHeroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    paddingTop: 18,
  },
  payHeroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    gap: 12,
  },
  payHeroEyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    color: COLORS.textLight,
    letterSpacing: 1.4,
  },
  payHeroAmount: {
    fontFamily: FONTS.sansBold,
    fontSize: 30,
    color: COLORS.text,
    marginTop: 2,
  },
  payHeroSub: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.warningSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  timerPillUrgent: {
    backgroundColor: COLORS.errorSoft,
  },
  splitToggle: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceWarm,
    borderRadius: RADIUS.pill,
    padding: 4,
    marginHorizontal: 18,
    marginTop: 16,
    marginBottom: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },
  splitOption: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splitOptionActive: {
    backgroundColor: COLORS.primaryFill,
  },
  splitOptionText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  splitOptionTextActive: {
    fontFamily: FONTS.sansSemiBold,
    color: '#FFFFFF',
  },
  timerTrack: {
    width: '100%',
    height: 3,
    backgroundColor: COLORS.surfaceElevated,
  },
  timerFill: {
    height: '100%',
  },
  methodTabs: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceWarm,
    borderRadius: RADIUS.pill,
    padding: 4,
    margin: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },
  methodTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
  },
  methodTabActive: {
    backgroundColor: COLORS.primaryFill,
  },
  methodTabText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    color: COLORS.textMuted,
  },
  methodTabTextActive: {
    fontFamily: FONTS.sansSemiBold,
    color: '#FFFFFF',
  },
  methodHint: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 12,
  },
  upiCircleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  upiCircleItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  upiCircleBadge: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upiCircleBadgeActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  upiCircleLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.textMuted,
  },
  upiCopyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingLeft: 16,
    paddingRight: 8,
    paddingVertical: 7,
    marginBottom: 12,
    gap: 8,
  },
  upiCopyVal: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.text,
  },
  upiCopyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  upiCopyBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: COLORS.primary,
  },
  qrCleanWrap: {
    alignItems: 'center',
    paddingTop: 16,
    paddingBottom: 4,
  },
  cardBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  counterBody: {
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingBottom: 20,
    paddingTop: 6,
  },
  modeSwitchWrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.pill,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modeSwitchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
  },
  modeSwitchBtnActive: {
    backgroundColor: COLORS.primaryFill,
  },
  modeSwitchText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    color: COLORS.textMuted,
  },
  modeSwitchTextActive: {
    fontFamily: FONTS.sansSemiBold,
    color: '#FFFFFF',
  },
  counterCard: {
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 18,
    paddingVertical: 22,
  },
  counterAmount: {
    fontFamily: FONTS.sansBold,
    fontSize: 30,
    color: COLORS.text,
    marginBottom: 2,
  },
  counterWalkInPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.warningSoft,
    marginBottom: 12,
  },
  counterWalkInText: {
    fontFamily: FONTS.sansBold,
    fontSize: 9.5,
    color: COLORS.warning,
    letterSpacing: 1,
  },
  counterHoldBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.warningSoft,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.secondaryBorder,
    width: '100%',
  },
  counterHoldText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.warning,
    flex: 1,
    lineHeight: 17,
  },
  counterIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  counterTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 16,
    color: COLORS.text,
  },
  counterSub: {
    fontFamily: FONTS.sans,
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 6,
  },
  counterAddrPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },
  counterAddrText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textMuted,
    flex: 1,
  },
  summaryMetaBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  summaryMetaPill: {
    backgroundColor: COLORS.surfaceWarm,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },
  summaryMetaText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.textMuted,
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 2,
  },
  trustText: {
    fontFamily: FONTS.sans,
    fontSize: 11.5,
    color: COLORS.textLight,
  },
  addonsSection: {
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  addonsHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  addonsEyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
    color: COLORS.secondaryDark,
    letterSpacing: 1.4,
  },
  addonsSum: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.primary,
  },
  addonsOpt: {
    fontFamily: FONTS.sans,
    fontSize: 11.5,
    color: COLORS.textLight,
  },
  addonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
  },
  addonBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderLight,
  },
  addonLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13.5,
    color: COLORS.text,
  },
  addonDesc: {
    fontFamily: FONTS.sans,
    fontSize: 11.5,
    color: COLORS.textLight,
    marginTop: 1,
  },
  addonPrice: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.secondaryDark,
  },
});
