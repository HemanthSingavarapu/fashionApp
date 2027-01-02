import { useTheme } from '../../context/ThemeContext';
import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Easing,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import QRCode from 'react-native-qrcode-svg';
import {COLORS, FONTS, RADIUS, SPACING, ThemeColors} from '../../constants/theme';
import { formatINR } from '../../constants/config';
import { PrimaryButton } from '../../components/PrimaryButton';
import { HeaderBar } from '../../components/HeaderBar';
import { downloadAndShareInvoice } from '../../services/invoice';
import { shareOrderReceiptOnWhatsApp } from '../../services/whatsapp';
import { Order } from '../../types';

export const OrderSuccessScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const order: Order | undefined = route.params?.order;
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [autoSharing, setAutoSharing] = useState(false);
  const autoSharedRef = useRef(false);

  const checkScale = useRef(new Animated.Value(0.6)).current;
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
      Animated.timing(contentAnim, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [order, checkScale, contentAnim]);

  // Auto-open WhatsApp once with full order + UTR receipt so customer just taps Send
  useEffect(() => {
    if (!order || autoSharedRef.current) return;
    autoSharedRef.current = true;
    const startTimer = setTimeout(() => {
      setAutoSharing(true);
      shareOrderReceiptOnWhatsApp(order);
    }, 1150);
    const hideTimer = setTimeout(() => {
      setAutoSharing(false);
    }, 3600);
    return () => {
      clearTimeout(startTimer);
      clearTimeout(hideTimer);
    };
  }, [order]);

  if (!order) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <HeaderBar title="Order" onBack={() => navigation.navigate('MainTabs', { screen: 'Home' })} />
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

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.checkRing, { transform: [{ scale: checkScale }] }]}>
          <Ionicons name="checkmark" size={32} color="#FFFFFF" />
        </Animated.View>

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
            {isCounterOrder ? 'ORDER RESERVED' : 'ORDER PLACED'}
          </Text>
          <Text style={styles.title}>Thank you for your order</Text>
          <Text style={styles.subtitle}>
            {isCounterOrder
              ? 'Visit our Dwaraka Nagar counter within 48 hours to pay by cash or UPI and confirm your tailoring slot.'
              : isConfirmed
              ? 'Payment confirmed and your tailoring slot is reserved at our Visakhapatnam atelier.'
              : 'Our atelier is verifying your payment reference and will confirm your slot shortly.'}
          </Text>

          {autoSharing ? (
            <View style={styles.autoWaBanner}>
              <Ionicons name="logo-whatsapp" size={14} color={COLORS.whatsapp} />
              <Text style={styles.autoWaText}>
                Opening WhatsApp with your order & UTR receipt…
              </Text>
            </View>
          ) : null}

          <View style={styles.receipt}>
            <Text style={styles.orderTag}>ORDER NUMBER</Text>
            <TouchableOpacity activeOpacity={0.75} onPress={handleCopy} style={styles.orderNoRow}>
              <Text style={styles.orderNo}>{order.orderNumber}</Text>
              <Ionicons
                name={copied ? 'checkmark-circle' : 'copy-outline'}
                size={17}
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
              <Text style={styles.k}>
                {isCounterOrder
                  ? 'Payment mode'
                  : order.transactionNumber?.startsWith('TXN-')
                  ? 'Reference'
                  : 'UTR Reference'}
              </Text>
              <Text style={[styles.v, { color: COLORS.primary }]}>
                {isCounterOrder ? 'Cash at counter' : order.transactionNumber || 'Pending'}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.k}>Paid now</Text>
              <Text style={[styles.v, { color: COLORS.success }]}>
                {formatINR(order.paidAmount ?? order.amount)}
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

            {/* Scannable Counter Receipt QR Code (#25) */}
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
                Scan at our Dwaraka Nagar counter for quick lookup
              </Text>
            </View>
          </View>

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
                title="Send Receipt"
                variant="whatsapp"
                icon="logo-whatsapp"
                onPress={() => shareOrderReceiptOnWhatsApp(order)}
                style={{ flex: 1 }}
              />
            </View>

            <PrimaryButton
              title="Back to Home"
              variant="ghost"
              onPress={() => navigation.navigate('MainTabs', { screen: 'Home' })}
              style={{ marginTop: 4 }}
            />
          </View>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxl,
  },
  checkRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.successFill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  eyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
    color: COLORS.secondaryDark,
    letterSpacing: 2,
    marginBottom: 6,
  },
  title: { fontFamily: FONTS.serif, fontSize: 26, color: COLORS.text, textAlign: 'center' },
  subtitle: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  autoWaBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.successSoft,
    borderWidth: 1,
    borderColor: COLORS.whatsapp,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginBottom: 14,
  },
  autoWaText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.whatsapp,
  },
  receipt: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 22,
  },
  orderTag: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    color: COLORS.textLight,
    letterSpacing: 1.4,
    textAlign: 'center',
  },
  orderNoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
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
    textAlign: 'center',
    marginTop: 3,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.border,
    marginVertical: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
    gap: 12,
  },
  k: { fontFamily: FONTS.sans, fontSize: 13.5, color: COLORS.textMuted },
  v: { fontFamily: FONTS.sansSemiBold, fontSize: 13.5, color: COLORS.text, flexShrink: 1 },
  courierNote: {
    backgroundColor: COLORS.secondarySoft,
    borderRadius: RADIUS.sm,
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
  actions: { width: '100%', gap: 10 },
  twoCol: { flexDirection: 'row', gap: 10 },
});
