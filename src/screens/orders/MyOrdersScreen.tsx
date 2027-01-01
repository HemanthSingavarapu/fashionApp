import { useTheme } from '../../context/ThemeContext';
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../context/StoreContext';
import { HeaderBar } from '../../components/HeaderBar';
import { PrimaryButton } from '../../components/PrimaryButton';
import {
  ORDER_STAGES,
  STATUS_RANK,
  formatINR,
  formatStatusLabel,
} from '../../constants/config';
import {COLORS, FONTS, RADIUS, SPACING, ThemeColors} from '../../constants/theme';
import { downloadAndShareInvoice } from '../../services/invoice';
import { Order } from '../../types';

const FALLBACK_THUMB =
  'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=400';

type OrderFilter = 'ALL' | 'ACTIVE' | 'DELIVERED' | 'CANCELLED';

const OrderThumbnail: React.FC<{ imageUrl?: string | null }> = ({ imageUrl }) => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  const rawUrl = imageUrl?.trim() || '';
  const isValid =
    rawUrl.startsWith('http://') ||
    rawUrl.startsWith('https://') ||
    rawUrl.startsWith('data:image/');
  const uri = !failed && isValid ? rawUrl : FALLBACK_THUMB;

  return (
    <Image
      source={{ uri }}
      onError={() => setFailed(true)}
      style={styles.thumb}
      contentFit="cover"
      transition={220}
      cachePolicy="memory-disk"
    />
  );
};

export const MyOrdersScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const { myOrders, refreshOrders, refreshingOrders } = useStore();
  const [filter, setFilter] = useState<OrderFilter>('ALL');

  const counts = useMemo(() => {
    let active = 0;
    let delivered = 0;
    let cancelled = 0;
    for (const o of myOrders) {
      if (o.orderStatus === 'CANCELLED') cancelled++;
      else if (o.orderStatus === 'DELIVERED') delivered++;
      else active++;
    }
    return { all: myOrders.length, active, delivered, cancelled };
  }, [myOrders]);

  const filteredOrders = useMemo(() => {
    if (filter === 'ALL') return myOrders;
    if (filter === 'ACTIVE')
      return myOrders.filter(
        (o) => o.orderStatus !== 'DELIVERED' && o.orderStatus !== 'CANCELLED'
      );
    if (filter === 'DELIVERED') return myOrders.filter((o) => o.orderStatus === 'DELIVERED');
    return myOrders.filter((o) => o.orderStatus === 'CANCELLED');
  }, [myOrders, filter]);

  const renderOrder = ({ item }: { item: Order }) => {
    const isCancelled = item.orderStatus === 'CANCELLED';
    const isDelivered = item.orderStatus === 'DELIVERED';
    const isRejected = item.orderStatus === 'PAYMENT_REJECTED';
    const isCounter = Boolean(
      item.transactionNumber?.startsWith('CASHCTR') ||
        item.transactionNumber?.startsWith('COUNTER-')
    );
    const badgeBg = isCancelled
      ? COLORS.errorSoft
      : isDelivered
      ? COLORS.successSoft
      : isRejected
      ? COLORS.warningSoft
      : COLORS.primarySoft;
    const badgeColor = isCancelled
      ? COLORS.error
      : isDelivered
      ? COLORS.success
      : isRejected
      ? COLORS.warning
      : COLORS.primary;

    const rank = Math.max(0, STATUS_RANK[item.orderStatus] ?? 0);
    const pct =
      isCancelled || isRejected
        ? 0
        : Math.min(100, Math.round(((rank + 1) / ORDER_STAGES.length) * 100));

    let dateLabel = 'Recent';
    if (item.createdAt) {
      const d = new Date(item.createdAt);
      if (!Number.isNaN(d.getTime())) {
        dateLabel = d.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        });
      }
    }

    return (
      <View style={styles.card}>
        <View style={styles.mainRow}>
          <OrderThumbnail imageUrl={item.design?.imageUrl} />
          <View style={{ flex: 1 }}>
            <View style={styles.topRow}>
              <Text style={styles.orderNo}>#{item.orderNumber}</Text>
              <View style={[styles.badge, { backgroundColor: badgeBg }]}>
                <Text style={[styles.badgeText, { color: badgeColor }]}>
                  {formatStatusLabel(item.orderStatus)}
                </Text>
              </View>
            </View>

            <Text style={styles.designName} numberOfLines={1}>
              {item.design?.name || item.customDesignName || 'Custom Bespoke Blouse'}
            </Text>

            <Text style={styles.meta}>
              {formatINR(item.amount)} •{' '}
              {item.measurementType === 'SAMPLE_BLOUSE' ? 'Sample Fit' : 'Custom Fit'}
            </Text>
            <View style={styles.metaBottomRow}>
              <Text style={styles.date}>{dateLabel}</Text>
              {isCounter ? (
                <View style={styles.counterBadge}>
                  <Ionicons name="storefront-outline" size={11} color={COLORS.warning} />
                  <Text style={styles.counterBadgeText}>Cash at Counter</Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        {/* Compact Mini Progress Bar */}
        {!isCancelled && !isRejected ? (
          <View style={styles.miniProgressWrap}>
            <View style={styles.miniProgressTrack}>
              <View
                style={[
                  styles.miniProgressFill,
                  {
                    width: `${pct}%`,
                    backgroundColor: isDelivered ? COLORS.success : COLORS.primary,
                  },
                ]}
              />
            </View>
            <Text style={styles.miniProgressPct}>{pct}%</Text>
          </View>
        ) : null}

        <View style={styles.btnRow}>
          <TouchableOpacity
            style={styles.actionChip}
            onPress={() => navigation.navigate('TrackOrder', { orderNumber: item.orderNumber })}
          >
            <Ionicons name="locate-outline" size={14} color={COLORS.primary} />
            <Text style={styles.actionText}>Track</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionChip}
            onPress={() => downloadAndShareInvoice(item)}
          >
            <Ionicons name="document-text-outline" size={14} color={COLORS.primary} />
            <Text style={styles.actionText}>Invoice PDF</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionChipAlt}
            onPress={() =>
              navigation.navigate('Checkout', {
                draft: {
                  design: item.design || null,
                  customDesignName: item.customDesignName || 'Repeat Order',
                  customDesignDetails: item.customDesignDetails || undefined,
                  price: item.amount,
                  reorderFromOrder: item,
                },
              })
            }
          >
            <Ionicons name="repeat-outline" size={14} color={COLORS.secondaryDark} />
            <Text style={[styles.actionText, { color: COLORS.secondaryDark }]}>Reorder</Text>
          </TouchableOpacity>

          {Number(item.balanceAmount || 0) > 0 &&
          item.orderStatus !== 'CANCELLED' &&
          item.paymentStatus === 'SUCCESS' ? (
            <TouchableOpacity
              style={[styles.actionChip, { backgroundColor: COLORS.warningSoft }]}
              onPress={() =>
                navigation.navigate('TrackOrder', {
                  orderNumber: item.orderNumber,
                  openAction: 'PAY_BALANCE',
                })
              }
            >
              <Ionicons name="card-outline" size={14} color={COLORS.warning} />
              <Text style={[styles.actionText, { color: COLORS.warning }]}>Pay Bal</Text>
            </TouchableOpacity>
          ) : null}

          {item.orderStatus === 'DELIVERED' ? (
            <TouchableOpacity
              style={[styles.actionChip, { backgroundColor: COLORS.surfaceWarm }]}
              onPress={() =>
                navigation.navigate('TrackOrder', {
                  orderNumber: item.orderNumber,
                  openAction: 'ALTERATION',
                })
              }
            >
              <Ionicons name="cut-outline" size={14} color={COLORS.text} />
              <Text style={[styles.actionText, { color: COLORS.text }]}>Alter</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar
        title="My Orders"
        subtitle={`${myOrders.length} total`}
        onBack={() => navigation.goBack()}
      />

      {/* Filter Tabs */}
      <View style={styles.tabs}>
        {(
          [
            { k: 'ALL', label: `All (${counts.all})` },
            { k: 'ACTIVE', label: `Active (${counts.active})` },
            { k: 'DELIVERED', label: `Done (${counts.delivered})` },
            { k: 'CANCELLED', label: `Cancelled (${counts.cancelled})` },
          ] as Array<{ k: OrderFilter; label: string }>
        ).map((tab) => {
          const active = filter === tab.k;
          return (
            <TouchableOpacity
              key={tab.k}
              onPress={() => setFilter(tab.k)}
              style={[styles.tabItem, active && styles.tabItemActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]} numberOfLines={1}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={filteredOrders}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderOrder}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshingOrders}
            onRefresh={() => refreshOrders(true)}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="bag-handle-outline" size={38} color={COLORS.border} />
            <Text style={styles.emptyTitle}>
              {filter === 'ALL' ? 'No orders yet' : `No ${filter.toLowerCase()} orders`}
            </Text>
            <Text style={styles.emptySub}>
              {filter === 'ALL'
                ? 'Browse our Maggam & silk collection or design a custom blouse in the Studio.'
                : 'Switch tabs above to view other orders.'}
            </Text>
            {filter === 'ALL' ? (
              <PrimaryButton
                title="Open Custom Studio"
                onPress={() => navigation.navigate('MainTabs', { screen: 'Studio' })}
                style={{ marginTop: 18 }}
              />
            ) : null}
          </View>
        }
      />
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
    paddingHorizontal: SPACING.sm,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabItemActive: { borderBottomColor: COLORS.primary },
  tabText: { fontFamily: FONTS.sansMedium, fontSize: 11.5, color: COLORS.textLight },
  tabTextActive: { color: COLORS.primary, fontFamily: FONTS.sansSemiBold },
  list: { padding: SPACING.lg, gap: 12, flexGrow: 1 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  mainRow: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  thumb: {
    width: 66,
    height: 78,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceElevated,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  orderNo: { fontFamily: FONTS.sansSemiBold, fontSize: 13, color: COLORS.primary },
  date: { fontFamily: FONTS.sans, fontSize: 11.5, color: COLORS.textLight },
  metaBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 3,
    gap: 8,
  },
  counterBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.warningSoft,
  },
  counterBadgeText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    color: COLORS.warning,
  },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: RADIUS.pill },
  badgeText: { fontFamily: FONTS.sansSemiBold, fontSize: 10.5 },
  designName: { fontFamily: FONTS.serifMedium, fontSize: 16, color: COLORS.text, marginTop: 6 },
  meta: { fontFamily: FONTS.sansMedium, fontSize: 12, color: COLORS.textMuted, marginTop: 1 },
  miniProgressWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  miniProgressTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.surfaceElevated,
    overflow: 'hidden',
  },
  miniProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
  miniProgressPct: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11,
    color: COLORS.textMuted,
    width: 30,
    textAlign: 'right',
  },
  btnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.borderLight,
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primarySoft,
  },
  actionChipAlt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.secondarySoft,
  },
  actionText: { fontFamily: FONTS.sansSemiBold, fontSize: 12, color: COLORS.primary },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 90,
    paddingHorizontal: 28,
  },
  emptyTitle: { fontFamily: FONTS.serifMedium, fontSize: 21, color: COLORS.text, marginTop: 12 },
  emptySub: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
});
