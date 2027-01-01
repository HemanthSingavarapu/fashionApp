import { useTheme } from '../context/ThemeContext';
import React, { useEffect, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ORDER_STAGES, STATUS_RANK } from '../constants/config';
import {COLORS, FONTS, RADIUS, ThemeColors} from '../constants/theme';
import { Order } from '../types';

const PulseNode: React.FC<{ icon: keyof typeof Ionicons.glyphMap }> = ({ icon }) => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1400,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.75] });
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] });

  return (
    <View style={styles.pulseWrap}>
      <Animated.View
        pointerEvents="none"
        style={[styles.pulseRing, { transform: [{ scale }], opacity }]}
      />
      <View style={[styles.node, styles.nodeCurrent]}>
        <Ionicons name={icon} size={12} color="#fff" />
      </View>
    </View>
  );
};

interface OrderStatusTimelineProps {
  order: Order;
}

export const OrderStatusTimeline: React.FC<OrderStatusTimelineProps> = ({ order }) => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const rank = STATUS_RANK[order.orderStatus] ?? 0;

  if (order.orderStatus === 'CANCELLED') {
    return (
      <View style={styles.alertBox}>
        <Ionicons name="close-circle-outline" size={22} color={COLORS.error} />
        <View style={{ flex: 1 }}>
          <Text style={styles.alertTitle}>Order Cancelled</Text>
          <Text style={styles.alertDesc}>
            {order.paymentStatus === 'SUCCESS'
              ? 'Your refund is being processed and will reflect within 2 business days.'
              : 'This order was cancelled before tailoring began.'}
          </Text>
        </View>
      </View>
    );
  }

  if (order.orderStatus === 'PAYMENT_REJECTED' || order.paymentStatus === 'REJECTED') {
    return (
      <View
        style={[
          styles.alertBox,
          { backgroundColor: COLORS.warningSoft, borderColor: COLORS.secondaryBorder },
        ]}
      >
        <Ionicons name="alert-circle-outline" size={22} color={COLORS.warning} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.alertTitle, { color: COLORS.warning }]}>Payment Rejected</Text>
          <Text style={styles.alertDesc}>
            Please submit a valid UTR reference above so our atelier can verify and start tailoring your order.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      {ORDER_STAGES.map((stage, index) => {
        const isCompleted =
          index < rank || (index === rank && order.orderStatus === 'DELIVERED');
        const isCurrent = index === rank && order.orderStatus !== 'DELIVERED';
        const isLast = index === ORDER_STAGES.length - 1;

        const historyMatches =
          order.statusHistory?.filter(
            (h) =>
              h.status === stage.key ||
              (stage.key === 'SHIPPED' && h.status === 'OUT_FOR_DELIVERY')
          ) || [];
        const historyMatch =
          historyMatches.length > 0
            ? historyMatches.reduce((latest, curr) => {
                const lt = latest.createdAt ? new Date(latest.createdAt).getTime() : 0;
                const ct = curr.createdAt ? new Date(curr.createdAt).getTime() : 0;
                return ct >= lt ? curr : latest;
              })
            : undefined;

        let timestamp: string | null = null;
        if (historyMatch?.createdAt) {
          const parsed = new Date(historyMatch.createdAt);
          if (!Number.isNaN(parsed.getTime())) {
            timestamp = parsed.toLocaleString('en-IN', {
              day: '2-digit',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            });
          }
        }

        return (
          <View key={stage.key} style={styles.row}>
            <View style={styles.rail}>
              {isCurrent ? (
                <PulseNode icon={stage.icon as keyof typeof Ionicons.glyphMap} />
              ) : (
                <View style={[styles.node, isCompleted && styles.nodeCompleted]}>
                  <Ionicons
                    name={
                      isCompleted
                        ? 'checkmark'
                        : (stage.icon as keyof typeof Ionicons.glyphMap)
                    }
                    size={isCompleted ? 13 : 12}
                    color={isCompleted ? '#fff' : COLORS.textLight}
                  />
                </View>
              )}
              {!isLast ? (
                <View
                  style={[
                    styles.connector,
                    index < rank && { backgroundColor: COLORS.success },
                  ]}
                />
              ) : null}
            </View>

            <View style={[styles.content, !isLast && { paddingBottom: 18 }]}>
              <View style={styles.titleRow}>
                <Text
                  style={[
                    styles.stageLabel,
                    (isCompleted || isCurrent) && {
                      color: COLORS.text,
                      fontFamily: FONTS.sansSemiBold,
                    },
                    isCurrent && { color: COLORS.primary },
                  ]}
                >
                  {stage.label}
                </Text>
                {isCurrent ? (
                  <View style={styles.livePill}>
                    <Text style={styles.liveText}>CURRENT</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.stageDesc}>{historyMatch?.comment || stage.desc}</Text>
              {timestamp ? <Text style={styles.timeText}>{timestamp}</Text> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  wrap: {
    paddingVertical: 4,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  rail: {
    alignItems: 'center',
    width: 26,
  },
  pulseWrap: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  node: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeCompleted: {
    backgroundColor: COLORS.successFill,
    borderColor: COLORS.successFill,
  },
  nodeCurrent: {
    backgroundColor: COLORS.primaryFill,
    borderColor: COLORS.primaryFill,
  },
  connector: {
    width: 1.5,
    flex: 1,
    minHeight: 22,
    backgroundColor: COLORS.border,
    marginVertical: 2,
  },
  content: {
    flex: 1,
    paddingTop: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  stageLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13.5,
    color: COLORS.textLight,
  },
  stageDesc: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
    lineHeight: 16,
  },
  timeText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    color: COLORS.secondaryDark,
    marginTop: 3,
  },
  livePill: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  liveText: {
    fontFamily: FONTS.sansBold,
    fontSize: 9,
    color: COLORS.primary,
    letterSpacing: 0.7,
  },
  alertBox: {
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.errorSoft,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
    alignItems: 'flex-start',
  },
  alertTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.error,
  },
  alertDesc: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    color: COLORS.textMuted,
    marginTop: 2,
    lineHeight: 18,
  },
});
