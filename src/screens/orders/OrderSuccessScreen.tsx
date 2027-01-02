import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Easing,
  Share,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import QRCode from 'react-native-qrcode-svg';
import { useTheme } from '../../context/ThemeContext';
import { FONTS, RADIUS, SPACING, ThemeColors } from '../../constants/theme';
import { APP_CONFIG, formatINR } from '../../constants/config';
import { PrimaryButton } from '../../components/PrimaryButton';
import { HeaderBar } from '../../components/HeaderBar';
import { downloadAndShareInvoice } from '../../services/invoice';
import { Order } from '../../types';

function formatEstReadyWindow(baseDateIso?: string | null): string {
  const start = baseDateIso ? new Date(baseDateIso) : new Date();
  const minDate = new Date(start.getTime() + 4 * 24 * 60 * 60 * 1000);
  const maxDate = new Date(start.getTime() + 6 * 24 * 60 * 60 * 1000);
  const fmt = (d: Date) =>
    d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return `${fmt(minDate)} – ${fmt(maxDate)}`;
}

const CARE_TIPS = [
  'Wrap finished silk & Maggam blouses in soft unbleached muslin cloth.',
  'Spray perfume and hairspray before wearing to protect delicate zari threads.',
  'Air out the blouse in shade for 15 minutes after each occasion.',
  'Always steam or iron gently on the reverse cotton-lining side.',
];

export const OrderSuccessScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const { colors: COLORS, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS, isDark), [COLORS, isDark]);

  const order: Order | undefined = route.params?.order;
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showCareTips, setShowCareTips] = useState(false);

  const checkScale = useRef(new Animated.Value(0.55)).current;
  const ringScale = useRef(new Animated.Value(0.7)).current;
  const ringOpacity = useRef(new Animated.Value(0.55)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!order) return;
    Animated.parallel([
      Animated.spring(checkScale, {
        toValue: 1,
        friction: 6,
        tension: 70,
        useNativeDriver: true,
      }),
      Animated.timing(ringScale, {
        toValue: 1.5,
        duration: 950,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(ringOpacity, {
        toValue: 0,
        duration: 950,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(contentAnim, {
        toValue: 1,
        duration: 460,
        delay: 120,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [order, checkScale, ringScale, ringOpacity, contentAnim]);

  if (!order) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <HeaderBar
          title="Order"
          onBack={() => navigation.navigate('MainTabs', { screen: 'Home' })}
        />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <Text style={styles.title}>Order details unavailable</Text>
          <PrimaryButton
            title="Go to My Orders"
            onPress={() => navigation.replace('MyOrders')}
            style={{ marginTop: 14 }}
          />
        </View>
      </SafeAreaView>
    );
  }

  const isCounterOrder = Boolean(
    order.transactionNumber?.startsWith('CASHCTR') ||
      order.transactionNumber?.startsWith('COUNTER-')
  );
  const isConfirmed =
    order.paymentStatus === 'SUCCESS' || order.orderStatus === 'PAYMENT_CONFIRMED';

  const statusPillLabel = isCounterOrder
    ? 'DUE AT COUNTER'
    : isConfirmed
    ? 'PAID'
    : 'UNDER REVIEW';
  const statusPillColor = isCounterOrder
    ? COLORS.warning
    : isConfirmed
    ? COLORS.success
    : COLORS.secondaryDark;
  const statusPillBg = isCounterOrder
    ? COLORS.warningSoft
    : isConfirmed
    ? COLORS.successSoft
    : COLORS.secondarySoft;

  const estReadyWindow = formatEstReadyWindow(order.createdAt);

  const handleDownloadInvoice = async () => {
    setDownloading(true);
    await downloadAndShareInvoice(order);
    setDownloading(false);
  };

  const handleCopy = async () => {
    await Clipboard.setStringAsync(order.orderNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleShareOrder = async () => {
    const designName = order.design?.name || order.customDesignName || 'Custom Blouse';
    const message =
      `Ammaji Fashions — Order #${order.orderNumber}\n` +
      `Design: ${designName}\n` +
      `Status: ${isCounterOrder ? 'Reserved (Pay at Counter)' : isConfirmed ? 'Confirmed' : 'Under Review'}\n` +
      `Paid: ${formatINR(isCounterOrder ? 0 : order.paidAmount ?? order.amount)}\n` +
      `Balance: ${formatINR(order.balanceAmount ?? 0)}\n` +
      `Est. ready: ${estReadyWindow}\n` +
      `Atelier: Akkayyapalem, Visakhapatnam`;
    try {
      await Share.share({ message });
    } catch {
      // User dismissed share sheet
    }
  };

  const handleOpenMaps = () => {
    const query = encodeURIComponent('Ammaji Fashions Akkayyapalem Visakhapatnam 530016');
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`).catch(() => {});
  };

  const handleCallBoutique = () => {
    Linking.openURL(`tel:+${APP_CONFIG.boutiquePhone}`).catch(() => {});
  };

  const nextSteps = [
    {
      num: '01',
      title: isCounterOrder ? 'Reserved' : isConfirmed ? 'Confirmed' : 'Verifying',
      icon: 'checkmark-circle-outline' as const,
      done: true,
    },
    {
      num: '02',
      title: order.courierOption === 'BOUTIQUE' ? 'Pickup' : 'Send Saree',
      icon: 'cube-outline' as const,
      done: false,
    },
    {
      num: '03',
      title: 'Ready',
      icon: 'sparkles-outline' as const,
      done: false,
    },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Animated Success Check with Soft Ripple Halo */}
        <View style={styles.checkStage}>
          <Animated.View
            style={[
              styles.checkRipple,
              {
                opacity: ringOpacity,
                transform: [{ scale: ringScale }],
              },
            ]}
          />
          <Animated.View style={[styles.checkRing, { transform: [{ scale: checkScale }] }]}>
            <Ionicons name="checkmark" size={32} color="#FFFFFF" />
          </Animated.View>
        </View>

        <Animated.View
          style={{
            width: '100%',
            alignItems: 'center',
            opacity: contentAnim,
            transform: [
              {
                translateY: contentAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [14, 0],
                }),
              },
            ],
          }}
        >
          <Text style={styles.eyebrow}>
            {isCounterOrder ? 'ORDER RESERVED' : isConfirmed ? 'ORDER CONFIRMED' : 'ORDER PLACED'}
          </Text>
          <Text style={styles.title}>Thank you for your order</Text>
          <Text style={styles.subtitle}>
            {isCounterOrder
              ? 'Visit our Akkayyapalem counter within 48 hours to pay by cash or UPI and confirm your tailoring slot.'
              : isConfirmed
              ? 'Payment confirmed and your tailoring slot is reserved at our Akkayyapalem atelier.'
              : 'Our atelier is verifying your payment reference and will confirm your slot shortly.'}
          </Text>

          {/* Estimated Ready Date Pill */}
          <View style={styles.estBadge}>
            <Ionicons name="calendar-outline" size={14} color={COLORS.secondaryDark} />
            <Text style={styles.estBadgeText}>Est. ready {estReadyWindow}</Text>
          </View>

          {/* Main Order Receipt Card */}
          <View style={styles.receipt}>
            <View style={styles.receiptHeadRow}>
              <Text style={styles.orderTag}>ORDER NUMBER</Text>
              <View style={[styles.statusChip, { backgroundColor: statusPillBg }]}>
                <Text style={[styles.statusChipText, { color: statusPillColor }]}>
                  {statusPillLabel}
                </Text>
              </View>
            </View>

            <TouchableOpacity activeOpacity={0.75} onPress={handleCopy} style={styles.orderNoRow}>
              <Text style={styles.orderNo}>{order.orderNumber}</Text>
              <Ionicons
                name={copied ? 'checkmark-circle' : 'copy-outline'}
                size={18}
                color={copied ? COLORS.success : COLORS.primary}
              />
            </TouchableOpacity>
            {copied ? <Text style={styles.copiedHint}>Copied to clipboard</Text> : null}

            <View style={styles.divider} />

            <View style={styles.row}>
              <Text style={styles.k}>Design</Text>
              <Text style={styles.v} numberOfLines={1}>
                {order.design?.name || order.customDesignName || 'Custom Blouse'}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.k}>Fit method</Text>
              <Text style={styles.v}>
                {order.measurementType === 'SAMPLE_BLOUSE'
                  ? 'Sample blouse'
                  : 'Custom fit'}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.k}>
                {isCounterOrder
                  ? 'Payment mode'
                  : order.transactionNumber?.startsWith('TXN-')
                  ? 'Reference'
                  : 'UTR Reference'}
              </Text>
              <Text style={[styles.v, { color: COLORS.primary }]} numberOfLines={1}>
                {isCounterOrder ? 'Cash at counter' : order.transactionNumber || 'Pending'}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.k}>Paid now</Text>
              <Text style={[styles.v, { color: COLORS.success }]}>
                {formatINR(isCounterOrder ? 0 : order.paidAmount ?? order.amount)}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.k}>Balance due</Text>
              <Text style={styles.v}>{formatINR(order.balanceAmount ?? 0)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.k}>Fabric transit</Text>
              <Text style={styles.v}>
                {order.courierOption === 'BOUTIQUE' ? 'Pickup & Drop' : 'Self Courier'}
              </Text>
            </View>

            <View style={styles.courierNote}>
              <Text style={styles.courierNoteText}>
                Courier charges are excluded from the stitching price. We will share the courier copy on dispatch.
              </Text>
            </View>

            {/* Scannable Counter Receipt QR Code */}
            <View style={styles.receiptQrWrap}>
              <View style={styles.receiptQrFrame}>
                <QRCode
                  value={`AMMAJI:${order.orderNumber}`}
                  size={104}
                  color="#1F1918"
                  backgroundColor="#FFFFFF"
                />
              </View>
              <Text style={styles.receiptQrCaption}>
                Scan at our Akkayyapalem counter for quick lookup
              </Text>
            </View>
          </View>

          {/* What Happens Next 3-Step Strip */}
          <View style={styles.sectionCard}>
            <Text style={styles.miniEyebrow}>WHAT HAPPENS NEXT</Text>
            <View style={styles.stepsRow}>
              {nextSteps.map((s, idx) => (
                <React.Fragment key={s.num}>
                  <View style={styles.stepCell}>
                    <View
                      style={[
                        styles.stepCircle,
                        s.done && { backgroundColor: COLORS.successSoft, borderColor: COLORS.success },
                      ]}
                    >
                      <Ionicons
                        name={s.icon}
                        size={16}
                        color={s.done ? COLORS.success : COLORS.secondaryDark}
                      />
                    </View>
                    <Text style={styles.stepNum}>{s.num}</Text>
                    <Text style={[styles.stepLabel, s.done && { color: COLORS.text }]}>
                      {s.title}
                    </Text>
                  </View>
                  {idx < nextSteps.length - 1 ? <View style={styles.stepLine} /> : null}
                </React.Fragment>
              ))}
            </View>
          </View>

          {/* Akkayyapalem Boutique Visit & Directions Card */}
          <View style={styles.sectionCard}>
            <View style={styles.visitTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.miniEyebrow}>ATELIER VISIT</Text>
                <Text style={styles.visitTitle}>Akkayyapalem, Visakhapatnam</Text>
                <Text style={styles.visitSub}>Main Road, 530016 • Mon–Sun, 10 AM – 8:30 PM</Text>
              </View>
              <View style={styles.visitIconCircle}>
                <Ionicons name="storefront-outline" size={18} color={COLORS.secondaryDark} />
              </View>
            </View>
            <View style={styles.visitActions}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleOpenMaps}
                style={styles.visitPill}
              >
                <Ionicons name="navigate-outline" size={14} color={COLORS.primary} />
                <Text style={styles.visitPillText}>Directions</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleCallBoutique}
                style={styles.visitPill}
              >
                <Ionicons name="call-outline" size={14} color={COLORS.primary} />
                <Text style={styles.visitPillText}>Call Atelier</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Collapsible Silk & Zari Care Tips */}
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={() => setShowCareTips((v) => !v)}
            style={styles.careCard}
          >
            <View style={styles.careHead}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                <Ionicons name="leaf-outline" size={16} color={COLORS.secondaryDark} />
                <Text style={styles.careTitle}>Silk & Zari Care Tips</Text>
              </View>
              <Ionicons
                name={showCareTips ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={COLORS.textMuted}
              />
            </View>
            {showCareTips ? (
              <View style={styles.careBody}>
                {CARE_TIPS.map((tip) => (
                  <View key={tip} style={styles.careTipRow}>
                    <View style={styles.careDot} />
                    <Text style={styles.careTipText}>{tip}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </TouchableOpacity>

          {/* Primary & Secondary Actions */}
          <View style={styles.actions}>
            <PrimaryButton
              title="Track Order"
              icon="locate-outline"
              onPress={() => navigation.replace('TrackOrder', { orderNumber: order.orderNumber })}
              fullWidth
              size="lg"
            />

            <View style={styles.twoCol}>
              <PrimaryButton
                title="PDF Invoice"
                icon="document-text-outline"
                variant="outline"
                onPress={handleDownloadInvoice}
                loading={downloading}
                style={{ flex: 1 }}
              />
              <PrimaryButton
                title="Share"
                icon="share-social-outline"
                variant="outline"
                onPress={handleShareOrder}
                style={{ flex: 1 }}
              />
            </View>

            <View style={styles.bottomLinks}>
              <TouchableOpacity
                onPress={() => navigation.navigate('MainTabs', { screen: 'Catalogue' })}
                hitSlop={8}
              >
                <Text style={styles.bottomLinkText}>Browse Designs</Text>
              </TouchableOpacity>
              <Text style={styles.bottomLinkSep}>•</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('MainTabs', { screen: 'Home' })}
                hitSlop={8}
              >
                <Text style={styles.bottomLinkText}>Back to Home</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: COLORS.background },
    scroll: {
      flexGrow: 1,
      alignItems: 'center',
      paddingHorizontal: SPACING.xl,
      paddingTop: 28,
      paddingBottom: 40,
    },
    checkStage: {
      width: 96,
      height: 96,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    checkRipple: {
      position: 'absolute',
      width: 68,
      height: 68,
      borderRadius: 34,
      backgroundColor: COLORS.success,
    },
    checkRing: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: COLORS.successFill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    eyebrow: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 10.5,
      color: COLORS.secondaryDark,
      letterSpacing: 2.1,
      marginBottom: 6,
    },
    title: {
      fontFamily: FONTS.serif,
      fontSize: 27,
      color: COLORS.text,
      textAlign: 'center',
    },
    subtitle: {
      fontFamily: FONTS.sans,
      fontSize: 13.5,
      color: COLORS.textMuted,
      textAlign: 'center',
      marginTop: 6,
      lineHeight: 20,
      paddingHorizontal: 10,
    },
    estBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 14,
      marginBottom: 20,
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: RADIUS.pill,
      backgroundColor: COLORS.secondarySoft,
      borderWidth: 1,
      borderColor: COLORS.secondaryBorder,
    },
    estBadgeText: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 12,
      color: COLORS.secondaryDark,
    },
    receipt: {
      width: '100%',
      backgroundColor: COLORS.surface,
      borderRadius: RADIUS.xl,
      padding: 20,
      borderWidth: 1,
      borderColor: COLORS.border,
      marginBottom: 14,
    },
    receiptHeadRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    orderTag: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 10,
      color: COLORS.textLight,
      letterSpacing: 1.5,
    },
    statusChip: {
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: RADIUS.pill,
    },
    statusChipText: {
      fontFamily: FONTS.sansBold,
      fontSize: 9.5,
      letterSpacing: 1,
    },
    orderNoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 6,
    },
    orderNo: {
      fontFamily: FONTS.serif,
      fontSize: 24,
      color: COLORS.primary,
    },
    copiedHint: {
      fontFamily: FONTS.sansMedium,
      fontSize: 11,
      color: COLORS.success,
      marginTop: 2,
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: COLORS.border,
      marginVertical: 15,
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 6.5,
      gap: 12,
    },
    k: { fontFamily: FONTS.sans, fontSize: 13.5, color: COLORS.textMuted },
    v: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 13.5,
      color: COLORS.text,
      flexShrink: 1,
      textAlign: 'right',
    },
    courierNote: {
      backgroundColor: COLORS.secondarySoft,
      borderRadius: RADIUS.md,
      paddingHorizontal: 12,
      paddingVertical: 9,
      marginTop: 12,
    },
    courierNoteText: {
      fontFamily: FONTS.sans,
      fontSize: 11.5,
      color: COLORS.textMuted,
      lineHeight: 16,
    },
    receiptQrWrap: {
      alignItems: 'center',
      marginTop: 16,
      paddingTop: 14,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: COLORS.borderLight,
    },
    receiptQrFrame: {
      padding: 10,
      borderRadius: RADIUS.md,
      backgroundColor: '#FFFFFF',
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    receiptQrCaption: {
      fontFamily: FONTS.sans,
      fontSize: 11.5,
      color: COLORS.textLight,
      marginTop: 8,
      textAlign: 'center',
    },
    sectionCard: {
      width: '100%',
      backgroundColor: COLORS.surface,
      borderRadius: RADIUS.xl,
      padding: 18,
      borderWidth: 1,
      borderColor: COLORS.border,
      marginBottom: 14,
    },
    miniEyebrow: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 10,
      color: COLORS.secondaryDark,
      letterSpacing: 1.6,
      marginBottom: 10,
    },
    stepsRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
    },
    stepCell: {
      flex: 1,
      alignItems: 'center',
    },
    stepCircle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: COLORS.border,
      backgroundColor: isDark ? COLORS.surfaceElevated : COLORS.surfaceWarm,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 6,
    },
    stepNum: {
      fontFamily: FONTS.sansBold,
      fontSize: 9.5,
      color: COLORS.textLight,
      letterSpacing: 1,
    },
    stepLabel: {
      fontFamily: FONTS.sansMedium,
      fontSize: 12,
      color: COLORS.textMuted,
      marginTop: 2,
      textAlign: 'center',
    },
    stepLine: {
      width: 22,
      height: 1,
      backgroundColor: COLORS.border,
      marginTop: 18,
    },
    visitTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    visitTitle: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 14.5,
      color: COLORS.text,
      marginTop: -4,
    },
    visitSub: {
      fontFamily: FONTS.sans,
      fontSize: 12,
      color: COLORS.textMuted,
      marginTop: 3,
    },
    visitIconCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: COLORS.secondarySoft,
      borderWidth: 1,
      borderColor: COLORS.secondaryBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    visitActions: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 14,
    },
    visitPill: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 10,
      borderRadius: RADIUS.pill,
      backgroundColor: isDark ? COLORS.surfaceElevated : COLORS.surfaceWarm,
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    visitPillText: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 12.5,
      color: COLORS.primary,
    },
    careCard: {
      width: '100%',
      backgroundColor: COLORS.surface,
      borderRadius: RADIUS.xl,
      paddingHorizontal: 18,
      paddingVertical: 15,
      borderWidth: 1,
      borderColor: COLORS.border,
      marginBottom: 20,
    },
    careHead: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    careTitle: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 13.5,
      color: COLORS.text,
    },
    careBody: {
      marginTop: 12,
      paddingTop: 12,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: COLORS.borderLight,
      gap: 9,
    },
    careTipRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 9,
    },
    careDot: {
      width: 5,
      height: 5,
      borderRadius: 2.5,
      backgroundColor: COLORS.secondary,
      marginTop: 6,
    },
    careTipText: {
      flex: 1,
      fontFamily: FONTS.sans,
      fontSize: 12.5,
      color: COLORS.textMuted,
      lineHeight: 18,
    },
    actions: {
      width: '100%',
      gap: 10,
    },
    twoCol: {
      flexDirection: 'row',
      gap: 10,
    },
    bottomLinks: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
      marginTop: 10,
    },
    bottomLinkText: {
      fontFamily: FONTS.sansMedium,
      fontSize: 13,
      color: COLORS.textMuted,
    },
    bottomLinkSep: {
      fontSize: 12,
      color: COLORS.textLight,
    },
  });
