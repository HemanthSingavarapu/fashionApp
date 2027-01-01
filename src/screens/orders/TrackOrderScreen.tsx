import { useTheme } from '../../context/ThemeContext';
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import { showAtelierPrompt } from '../../components/AtelierPrompt';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import QRCode from 'react-native-qrcode-svg';
import { useStore } from '../../context/StoreContext';
import { HeaderBar } from '../../components/HeaderBar';
import { PrimaryButton } from '../../components/PrimaryButton';
import { OrderStatusTimeline } from '../../components/OrderStatusTimeline';
import {
  ALTERATION_AREAS,
  APP_CONFIG,
  ORDER_STAGES,
  STATUS_RANK,
  formatINR,
  formatStatusLabel,
} from '../../constants/config';
import {COLORS, FONTS, RADIUS, SPACING, ThemeColors} from '../../constants/theme';
import { downloadAndShareInvoice } from '../../services/invoice';
import {
  inquireAlterationOnWhatsApp,
  inquireOrderOnWhatsApp,
  openUpiApp,
} from '../../services/whatsapp';
import { Order } from '../../types';
import { sanitizeOrderId, sanitizeUtr, validateUtr } from '../../utils/validators';

export const TrackOrderScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const {
    trackOrderByNumber,
    submitUtr,
    payOrderBalance,
    requestOrderAlteration,
    cancelOrder,
    myOrders,
  } = useStore();
  const initialNo: string = route.params?.orderNumber || '';
  const openAction: string | undefined = route.params?.openAction;
  const [orderInput, setOrderInput] = useState(initialNo);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [showReceiptQr, setShowReceiptQr] = useState(false);

  // Retry UTR Modal
  const [showUtrModal, setShowUtrModal] = useState(false);
  const [retryUtr, setRetryUtr] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Pay Remaining Balance Modal (#3)
  const [showBalanceModal, setShowBalanceModal] = useState(false);
  const [balanceRef, setBalanceRef] = useState('');
  const [balanceCopied, setBalanceCopied] = useState(false);
  const [payingBalance, setPayingBalance] = useState(false);

  // Request Alteration Modal (#7)
  const [showAltModal, setShowAltModal] = useState(false);
  const [altAreas, setAltAreas] = useState<string[]>([]);
  const [altTransit, setAltTransit] = useState<'PICKUP' | 'DROP'>('PICKUP');
  const [altNotes, setAltNotes] = useState('');
  const [sendingAlt, setSendingAlt] = useState(false);

  const fetchOrder = useCallback(
    async (num: string, clearPrevious = false) => {
      const clean = num.trim().toUpperCase();
      if (!clean) return;
      if (clearPrevious) setOrder(null);
      setLoading(true);
      setError('');
      const res = await trackOrderByNumber(clean);
      setLoading(false);
      if (res.order) {
        setOrder(res.order);
      } else {
        setOrder(null);
        setError(res.error || 'Order not found.');
      }
    },
    [trackOrderByNumber]
  );

  useEffect(() => {
    if (initialNo) {
      setOrderInput(initialNo);
      fetchOrder(initialNo, true);
    } else if (myOrders.length > 0) {
      setOrderInput(myOrders[0].orderNumber);
      setOrder(myOrders[0]);
      fetchOrder(myOrders[0].orderNumber, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialNo]);

  useEffect(() => {
    if (!order || !openAction) return;
    if (openAction === 'PAY_BALANCE' && Number(order.balanceAmount || 0) > 0) {
      setShowBalanceModal(true);
    } else if (openAction === 'ALTERATION' && order.orderStatus === 'DELIVERED') {
      setShowAltModal(true);
    }
  }, [openAction, order?.id]);

  // Live silent sync every 5s while order is active
  useEffect(() => {
    const activeNo = order?.orderNumber;
    if (!activeNo || order?.orderStatus === 'DELIVERED' || order?.orderStatus === 'CANCELLED') {
      return;
    }
    const timer = setInterval(() => {
      trackOrderByNumber(activeNo).then((res) => {
        if (res.order) setOrder(res.order);
      });
    }, 5000);
    return () => clearInterval(timer);
  }, [order?.orderNumber, order?.orderStatus, trackOrderByNumber]);

  const handleRefresh = async () => {
    const target = order?.orderNumber || orderInput.trim();
    if (!target) return;
    setRefreshing(true);
    await fetchOrder(target, false);
    setRefreshing(false);
  };

  const canCancel =
    order &&
    ['ORDER_PLACED', 'PAYMENT_CONFIRMED', 'PAYMENT_UNDER_REVIEW', 'PAYMENT_REJECTED'].includes(
      order.orderStatus
    );

  const canRetryUtr =
    order &&
    ['PENDING', 'REJECTED', 'FAILED'].includes(order.paymentStatus) &&
    order.orderStatus !== 'CANCELLED';

  const balanceDue = order ? Math.max(0, Number(order.balanceAmount || 0)) : 0;
  const canPayBalance =
    order &&
    balanceDue > 0 &&
    order.orderStatus !== 'CANCELLED' &&
    order.paymentStatus === 'SUCCESS';

  const canRequestAlteration = order && order.orderStatus === 'DELIVERED';

  const rank = order ? Math.max(0, STATUS_RANK[order.orderStatus] ?? 0) : 0;
  const progressPct =
    order?.orderStatus === 'CANCELLED' || order?.orderStatus === 'PAYMENT_REJECTED'
      ? 0
      : Math.min(100, Math.round(((rank + 1) / ORDER_STAGES.length) * 100));

  const progressAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progressPct,
      duration: 550,
      useNativeDriver: false,
    }).start();
  }, [progressPct, progressAnim]);
  const animatedProgressWidth = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  const handleCopy = async () => {
    if (!order) return;
    await Clipboard.setStringAsync(order.orderNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleRetryUtr = async () => {
    if (!order) return;
    const utrErr = validateUtr(retryUtr);
    if (utrErr) {
      showAtelierPrompt('Invalid UTR', utrErr);
      return;
    }
    setSubmitting(true);
    const res = await submitUtr(
      order.id,
      retryUtr,
      order.paymentType === 'FULL' ? 'FULL' : 'ADVANCE_20'
    );
    setSubmitting(false);
    if (!res.success) {
      showAtelierPrompt('Could Not Submit UTR', res.error || 'Please check the 12-digit UTR.');
      return;
    }
    setShowUtrModal(false);
    setRetryUtr('');
    showAtelierPrompt('UTR Submitted', 'Your payment reference is now under review.');
    fetchOrder(order.orderNumber, false);
  };

  const balanceUpiUri = order
    ? `upi://pay?pa=${encodeURIComponent(APP_CONFIG.upiVpa)}&pn=${encodeURIComponent(
        APP_CONFIG.upiPayeeName
      )}&am=${Math.round(balanceDue)}&cu=INR&tn=${encodeURIComponent(
        `Balance Order ${order.orderNumber}`
      )}`
    : '';

  const handlePayBalanceSubmit = async () => {
    if (!order) return;
    const refToUse =
      balanceRef.trim() ||
      `BAL-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(
        100000 + Math.random() * 900000
      )}`;
    setPayingBalance(true);
    const res = await payOrderBalance(order.id, refToUse);
    setPayingBalance(false);
    if (!res.success) {
      showAtelierPrompt('Payment Error', res.error || 'Could not record balance payment.');
      return;
    }
    setShowBalanceModal(false);
    setBalanceRef('');
    showAtelierPrompt('Balance Paid', `Remaining balance of ${formatINR(balanceDue)} recorded.`);
    fetchOrder(order.orderNumber, false);
  };

  const toggleAltArea = (area: string) => {
    setAltAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]
    );
  };

  const handleSubmitAlteration = async (sendWhatsApp: boolean) => {
    if (!order) return;
    if (altAreas.length === 0) {
      showAtelierPrompt('Select Fit Area', 'Please choose at least one area that needs adjustment.');
      return;
    }
    setSendingAlt(true);
    await requestOrderAlteration(order.id, altAreas, altTransit, altNotes);
    setSendingAlt(false);
    const areasCopy = [...altAreas];
    const transitCopy = altTransit;
    const notesCopy = altNotes;
    setShowAltModal(false);
    setAltAreas([]);
    setAltNotes('');
    fetchOrder(order.orderNumber, false);
    if (sendWhatsApp) {
      inquireAlterationOnWhatsApp(order, areasCopy, transitCopy, notesCopy);
    } else {
      showAtelierPrompt(
        'Alteration Logged',
        'Our atelier has recorded your alteration request. We will confirm pickup shortly.'
      );
    }
  };

  const handleCancel = () => {
    if (!order) return;
    showAtelierPrompt(
      'Cancel Order?',
      order.paymentStatus === 'SUCCESS'
        ? 'Your paid amount will be refunded within 2 business days.'
        : 'Are you sure you want to cancel this order?',
      [
        { text: 'Keep Order', style: 'cancel' },
        {
          text: 'Cancel Order',
          style: 'destructive',
          onPress: async () => {
            const res = await cancelOrder(order.id);
            if (!res.success) {
              showAtelierPrompt('Cannot Cancel', res.error || 'Tailoring has already started.');
              return;
            }
            fetchOrder(order.orderNumber, false);
          },
        },
      ]
    );
  };

  const handleReorder = () => {
    if (!order) return;
    navigation.navigate('Checkout', {
      draft: {
        design: order.design || null,
        customDesignName: order.customDesignName || 'Repeat Blouse',
        customDesignDetails: order.customDesignDetails || undefined,
        price: order.amount || 1800,
        reorderFromOrder: order,
      },
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar
        title="Track Order"
        subtitle="Live atelier updates"
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={17} color={COLORS.textLight} />
          <TextInput
            style={styles.searchInput}
            placeholder="Order ID (e.g. BL2026...)"
            placeholderTextColor={COLORS.textLight}
            value={orderInput}
            onChangeText={(v) => setOrderInput(sanitizeOrderId(v))}
            autoCapitalize="characters"
            maxLength={20}
            returnKeyType="search"
            onSubmitEditing={() => fetchOrder(orderInput, true)}
          />
          <TouchableOpacity
            onPress={() => fetchOrder(orderInput, true)}
            disabled={loading}
            style={styles.trackBtn}
          >
            <Text style={styles.trackBtnText}>{loading ? '...' : 'Track'}</Text>
          </TouchableOpacity>
        </View>
        {error ? <Text style={styles.errText}>{error}</Text> : null}

        {order ? (
          <>
            <View style={styles.card}>
              <View style={styles.headRow}>
                <View>
                  <Text style={styles.orderTag}>ORDER ID</Text>
                  <TouchableOpacity onPress={handleCopy} style={styles.orderNoRow}>
                    <Text style={styles.orderNo}>{order.orderNumber}</Text>
                    <Ionicons
                      name={copied ? 'checkmark-circle' : 'copy-outline'}
                      size={16}
                      color={copied ? COLORS.success : COLORS.primary}
                    />
                  </TouchableOpacity>
                </View>

                <View
                  style={[
                    styles.statusBadge,
                    order.orderStatus === 'CANCELLED' && { backgroundColor: COLORS.errorSoft },
                    order.orderStatus === 'DELIVERED' && { backgroundColor: COLORS.successSoft },
                    order.orderStatus === 'PAYMENT_REJECTED' && {
                      backgroundColor: COLORS.warningSoft,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusBadgeText,
                      order.orderStatus === 'CANCELLED' && { color: COLORS.error },
                      order.orderStatus === 'DELIVERED' && { color: COLORS.success },
                      order.orderStatus === 'PAYMENT_REJECTED' && { color: COLORS.warning },
                    ]}
                  >
                    {formatStatusLabel(order.orderStatus)}
                  </Text>
                </View>
              </View>

              {order.orderStatus !== 'CANCELLED' && order.orderStatus !== 'PAYMENT_REJECTED' ? (
                <View style={styles.progressBlock}>
                  <View style={styles.progressMeta}>
                    <Text style={styles.progressLabel}>Overall progress</Text>
                    <Text style={styles.progressPct}>{progressPct}%</Text>
                  </View>
                  <View style={styles.progressTrack}>
                    <Animated.View style={[styles.progressFill, { width: animatedProgressWidth }]} />
                  </View>
                </View>
              ) : null}

              <View style={styles.metaGrid}>
                <View style={styles.metaItem}>
                  <Text style={styles.metaK}>DESIGN</Text>
                  <Text style={styles.metaV} numberOfLines={1}>
                    {order.design?.name || order.customDesignName || 'Custom Blouse'}
                  </Text>
                </View>
                <View style={styles.metaItem}>
                  <Text style={styles.metaK}>PAID / TOTAL</Text>
                  <Text style={styles.metaV}>
                    {formatINR(order.paidAmount ?? order.amount)} / {formatINR(order.amount)}
                  </Text>
                </View>
                <View style={styles.metaItem}>
                  <Text style={styles.metaK}>FIT</Text>
                  <Text style={styles.metaV}>
                    {order.measurementType === 'SAMPLE_BLOUSE' ? 'Sample Blouse' : 'Custom Fit'}
                  </Text>
                </View>
                <View style={styles.metaItem}>
                  <Text style={styles.metaK}>BALANCE DUE</Text>
                  <Text
                    style={[
                      styles.metaV,
                      { color: balanceDue > 0 ? COLORS.warning : COLORS.success },
                    ]}
                  >
                    {balanceDue > 0 ? formatINR(balanceDue) : 'Paid in full'}
                  </Text>
                </View>
              </View>

              {canRetryUtr ? (
                <View style={styles.utrBanner}>
                  <Ionicons name="alert-circle-outline" size={17} color={COLORS.warning} />
                  <Text style={styles.utrText}>
                    {order.paymentStatus === 'REJECTED'
                      ? 'UTR mismatch — submit a new reference'
                      : 'Submit UTR to confirm tailoring'}
                  </Text>
                  <TouchableOpacity
                    onPress={() => setShowUtrModal(true)}
                    style={styles.utrBtn}
                  >
                    <Text style={styles.utrBtnText}>Submit</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              {/* Pay Remaining 80% Balance Banner (#3) */}
              {canPayBalance ? (
                <View style={styles.balanceBanner}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.balanceBannerTitle}>
                      Balance due: {formatINR(balanceDue)}
                    </Text>
                    <Text style={styles.balanceBannerSub}>
                      {order.orderStatus === 'READY_FOR_DELIVERY' ||
                      order.orderStatus === 'SHIPPED'
                        ? 'Your blouse is ready — settle the remaining balance anytime.'
                        : 'Settle your remaining balance via UPI before dispatch.'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setShowBalanceModal(true)}
                    style={styles.balanceBtn}
                  >
                    <Text style={styles.balanceBtnText}>Pay now</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              {/* Post-Delivery Alteration Banner (#7) */}
              {canRequestAlteration ? (
                <View style={styles.altBanner}>
                  <Ionicons name="cut-outline" size={18} color={COLORS.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.altBannerTitle}>Need a fitting tweak?</Text>
                    <Text style={styles.altBannerSub}>
                      Complimentary alteration guarantee included.
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setShowAltModal(true)}
                    style={styles.altBtn}
                  >
                    <Text style={styles.altBtnText}>Request</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Stitching progress</Text>
              <OrderStatusTimeline order={order} />
            </View>

            <View style={styles.actionGrid}>
              <TouchableOpacity
                style={styles.actionTile}
                onPress={() => setShowReceiptQr((v) => !v)}
              >
                <Ionicons name="qr-code-outline" size={19} color={COLORS.primary} />
                <Text style={styles.actionTileText}>{showReceiptQr ? 'Hide QR' : 'Receipt QR'}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionTile}
                onPress={() => downloadAndShareInvoice(order)}
              >
                <Ionicons name="document-text-outline" size={19} color={COLORS.primary} />
                <Text style={styles.actionTileText}>Invoice</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.actionTile} onPress={handleReorder}>
                <Ionicons name="repeat-outline" size={19} color={COLORS.secondaryDark} />
                <Text style={styles.actionTileText}>Reorder</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionTile}
                onPress={() => inquireOrderOnWhatsApp(order)}
              >
                <Ionicons name="logo-whatsapp" size={19} color={COLORS.whatsapp} />
                <Text style={styles.actionTileText}>WhatsApp</Text>
              </TouchableOpacity>
            </View>

            {showReceiptQr ? (
              <View style={[styles.card, { alignItems: 'center' }]}>
                <Text style={styles.cardTitle}>Counter Receipt QR</Text>
                <View style={styles.qrBox}>
                  <QRCode
                    value={`AMMAJI:${order.orderNumber}`}
                    size={132}
                    color="#1F1918"
                    backgroundColor="#FFFFFF"
                  />
                </View>
                <Text style={[styles.modalSub, { textAlign: 'center' }]}>
                  Show this QR code for #{order.orderNumber} at our Dwaraka Nagar counter for fast check-in or pickup.
                </Text>
              </View>
            ) : null}

            {canCancel ? (
              <TouchableOpacity onPress={handleCancel} style={styles.cancelLink}>
                <Text style={styles.cancelText}>Cancel this order</Text>
              </TouchableOpacity>
            ) : null}
          </>
        ) : null}
      </ScrollView>

      {/* Retry UTR Modal */}
      <Modal
        visible={showUtrModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowUtrModal(false)}
      >
        <KeyboardAvoidingView
          behavior="padding"
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Submit UTR Reference</Text>
            <Text style={styles.modalSub}>
              Enter the 12-digit UPI reference from your payment receipt.
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. 436512345678 (12–22 chars)"
              placeholderTextColor={COLORS.textLight}
              value={retryUtr}
              onChangeText={(v) => setRetryUtr(sanitizeUtr(v))}
              autoCapitalize="characters"
              maxLength={22}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <PrimaryButton
                title="Cancel"
                variant="outline"
                onPress={() => setShowUtrModal(false)}
                style={{ flex: 1 }}
              />
              <PrimaryButton
                title="Submit"
                onPress={handleRetryUtr}
                loading={submitting}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Pay Remaining Balance Modal (#3) */}
      <Modal
        visible={showBalanceModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowBalanceModal(false)}
      >
        <KeyboardAvoidingView
          behavior="padding"
          style={styles.sheetBackdrop}
        >
          <View style={styles.sheetCard}>
            <View style={styles.sheetHeader}>
              <Text style={styles.modalTitle}>Pay Remaining Balance</Text>
              <TouchableOpacity onPress={() => setShowBalanceModal(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.balanceAmtLarge}>{formatINR(balanceDue)}</Text>
            <Text style={styles.modalSub}>
              Scan via any UPI app or pay to {APP_CONFIG.upiVpa}.
            </Text>

            <View style={styles.qrBox}>
              {balanceUpiUri ? (
                <QRCode
                  value={balanceUpiUri}
                  size={132}
                  color="#1F1918"
                  backgroundColor="#FFFFFF"
                />
              ) : null}
            </View>

            <View style={styles.upiRow}>
              <TouchableOpacity
                style={styles.upiAction}
                onPress={async () => {
                  await Clipboard.setStringAsync(APP_CONFIG.upiVpa);
                  setBalanceCopied(true);
                  setTimeout(() => setBalanceCopied(false), 1800);
                }}
              >
                <Ionicons
                  name={balanceCopied ? 'checkmark' : 'copy-outline'}
                  size={15}
                  color={balanceCopied ? COLORS.success : COLORS.primary}
                />
                <Text style={styles.upiActionText}>
                  {balanceCopied ? 'Copied' : 'Copy UPI ID'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.upiAction}
                onPress={() => openUpiApp(balanceUpiUri)}
              >
                <Ionicons name="open-outline" size={15} color={COLORS.primary} />
                <Text style={styles.upiActionText}>Open UPI App</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sheetFieldLabel}>UTR / Reference (optional for demo)</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter 12-digit UTR or leave blank"
              placeholderTextColor={COLORS.textLight}
              value={balanceRef}
              onChangeText={(v) => setBalanceRef(sanitizeUtr(v))}
              autoCapitalize="characters"
              maxLength={22}
            />

            <PrimaryButton
              title={`Confirm Balance Payment • ${formatINR(balanceDue)}`}
              onPress={handlePayBalanceSubmit}
              loading={payingBalance}
              fullWidth
              size="lg"
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Post-Delivery Alteration Modal (#7) */}
      <Modal
        visible={showAltModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAltModal(false)}
      >
        <KeyboardAvoidingView
          behavior="padding"
          style={styles.sheetBackdrop}
        >
          <View style={[styles.sheetCard, { maxHeight: '86%' }]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.modalTitle}>Request Alteration</Text>
              <TouchableOpacity onPress={() => setShowAltModal(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={styles.modalSub}>
                Select the fitting areas that need adjustment (complimentary under our Perfect Fit Guarantee).
              </Text>

              <View style={styles.areaGrid}>
                {ALTERATION_AREAS.map((area) => {
                  const active = altAreas.includes(area);
                  return (
                    <TouchableOpacity
                      key={area}
                      onPress={() => toggleAltArea(area)}
                      style={[styles.areaChip, active && styles.areaChipActive]}
                    >
                      <Ionicons
                        name={active ? 'checkmark-circle' : 'ellipse-outline'}
                        size={15}
                        color={active ? '#FFFFFF' : COLORS.textLight}
                      />
                      <Text style={[styles.areaChipText, active && { color: '#FFFFFF' }]}>
                        {area}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.sheetFieldLabel}>Handover preference</Text>
              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
                <TouchableOpacity
                  onPress={() => setAltTransit('PICKUP')}
                  style={[styles.transitBtn, altTransit === 'PICKUP' && styles.transitBtnActive]}
                >
                  <Text
                    style={[
                      styles.transitBtnText,
                      altTransit === 'PICKUP' && { color: '#FFFFFF' },
                    ]}
                  >
                    Doorstep Pickup
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setAltTransit('DROP')}
                  style={[styles.transitBtn, altTransit === 'DROP' && styles.transitBtnActive]}
                >
                  <Text
                    style={[
                      styles.transitBtnText,
                      altTransit === 'DROP' && { color: '#FFFFFF' },
                    ]}
                  >
                    Drop at Atelier
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.sheetFieldLabel}>Notes (optional)</Text>
              <TextInput
                style={[styles.modalInput, { height: 74, textAlignVertical: 'top', paddingTop: 10 }]}
                placeholder="e.g. Loosen waist by 0.5 inch, shorten sleeve slightly..."
                placeholderTextColor={COLORS.textLight}
                value={altNotes}
                onChangeText={setAltNotes}
                multiline
                maxLength={250}
              />

              <PrimaryButton
                title="Submit & Send on WhatsApp"
                variant="whatsapp"
                icon="logo-whatsapp"
                onPress={() => handleSubmitAlteration(true)}
                loading={sendingAlt}
                fullWidth
                size="lg"
              />
              <PrimaryButton
                title="Save Request Only"
                variant="outline"
                onPress={() => handleSubmitAlteration(false)}
                disabled={sendingAlt}
                fullWidth
                style={{ marginTop: 10 }}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.xl, gap: 14, paddingBottom: 40 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.sm,
    paddingLeft: 14,
    paddingRight: 4,
    height: 46,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONTS.sansMedium,
    fontSize: 13.5,
    color: COLORS.text,
  },
  trackBtn: {
    backgroundColor: COLORS.primaryFill,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  trackBtnText: { fontFamily: FONTS.sansSemiBold, fontSize: 12.5, color: '#fff' },
  errText: { fontFamily: FONTS.sansMedium, fontSize: 12.5, color: COLORS.error },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  headRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  orderTag: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    color: COLORS.textLight,
    letterSpacing: 1.2,
  },
  orderNoRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  orderNo: { fontFamily: FONTS.serif, fontSize: 20, color: COLORS.primary },
  statusBadge: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  statusBadgeText: { fontFamily: FONTS.sansSemiBold, fontSize: 11, color: COLORS.primary },
  progressBlock: { marginTop: 14, marginBottom: 14 },
  progressMeta: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  progressLabel: { fontFamily: FONTS.sansMedium, fontSize: 12, color: COLORS.textMuted },
  progressPct: { fontFamily: FONTS.sansBold, fontSize: 12, color: COLORS.primary },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.surfaceElevated,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: COLORS.primary,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    backgroundColor: COLORS.surfaceWarm,
    borderRadius: RADIUS.sm,
    padding: 12,
    marginTop: 12,
  },
  metaItem: { width: '47%' },
  metaK: { fontFamily: FONTS.sansMedium, fontSize: 10, color: COLORS.textLight, letterSpacing: 0.8 },
  metaV: { fontFamily: FONTS.sansSemiBold, fontSize: 13, color: COLORS.text, marginTop: 2 },
  utrBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.warningSoft,
    borderRadius: RADIUS.sm,
    padding: 11,
    marginTop: 12,
  },
  utrText: { fontFamily: FONTS.sansMedium, fontSize: 12, color: COLORS.warning, flex: 1 },
  utrBtn: {
    backgroundColor: COLORS.primaryFill,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  utrBtnText: { fontFamily: FONTS.sansSemiBold, fontSize: 11.5, color: '#FFFFFF' },
  balanceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.secondarySoft,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
    borderRadius: RADIUS.sm,
    padding: 12,
    marginTop: 12,
  },
  balanceBannerTitle: { fontFamily: FONTS.sansSemiBold, fontSize: 13.5, color: COLORS.text },
  balanceBannerSub: { fontFamily: FONTS.sans, fontSize: 11.5, color: COLORS.textMuted, marginTop: 2 },
  balanceBtn: {
    backgroundColor: COLORS.primaryFill,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  balanceBtnText: { fontFamily: FONTS.sansSemiBold, fontSize: 12, color: '#FFFFFF' },
  altBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.sm,
    padding: 12,
    marginTop: 12,
  },
  altBannerTitle: { fontFamily: FONTS.sansSemiBold, fontSize: 13, color: COLORS.text },
  altBannerSub: { fontFamily: FONTS.sans, fontSize: 11.5, color: COLORS.textMuted, marginTop: 1 },
  altBtn: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
  },
  altBtnText: { fontFamily: FONTS.sansSemiBold, fontSize: 12, color: COLORS.primary },
  cardTitle: { fontFamily: FONTS.serifMedium, fontSize: 18, color: COLORS.text, marginBottom: 14 },
  actionGrid: { flexDirection: 'row', gap: 10 },
  actionTile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.sm,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  actionTileText: { fontFamily: FONTS.sansSemiBold, fontSize: 12, color: COLORS.text },
  cancelLink: { alignSelf: 'center', paddingVertical: 8 },
  cancelText: { fontFamily: FONTS.sansMedium, fontSize: 13, color: COLORS.error },
  modalBackdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    padding: 24,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 22,
  },
  sheetCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 22,
    paddingBottom: 32,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: { fontFamily: FONTS.serifMedium, fontSize: 20, color: COLORS.text },
  modalSub: { fontFamily: FONTS.sans, fontSize: 13, color: COLORS.textMuted, marginTop: 2, lineHeight: 18 },
  balanceAmtLarge: {
    fontFamily: FONTS.serif,
    fontSize: 28,
    color: COLORS.primary,
    marginTop: 4,
  },
  qrBox: {
    alignSelf: 'center',
    padding: 12,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
    backgroundColor: '#FFFFFF',
    marginVertical: 14,
  },
  upiRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  upiAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  upiActionText: { fontFamily: FONTS.sansSemiBold, fontSize: 12.5, color: COLORS.primary },
  sheetFieldLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    height: 46,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.text,
    marginBottom: 14,
  },
  areaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 14 },
  areaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceWarm,
  },
  areaChipActive: { backgroundColor: COLORS.primaryFill, borderColor: COLORS.primaryFill },
  areaChipText: { fontFamily: FONTS.sansMedium, fontSize: 12.5, color: COLORS.text },
  transitBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceWarm,
    alignItems: 'center',
  },
  transitBtnActive: { backgroundColor: COLORS.primaryFill, borderColor: COLORS.primaryFill },
  transitBtnText: { fontFamily: FONTS.sansSemiBold, fontSize: 12.5, color: COLORS.text },
});
