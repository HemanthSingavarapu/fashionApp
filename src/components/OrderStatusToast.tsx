import { useTheme } from '../context/ThemeContext';
import React, { useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Animated,
  Text,
  TouchableOpacity,
  StyleSheet,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {COLORS, FONTS, RADIUS, SHADOWS, ThemeColors} from '../constants/theme';

export interface OrderToastData {
  orderNumber: string;
  statusLabel: string;
}

interface OrderStatusToastProps {
  toast: OrderToastData | null;
  onDismiss: () => void;
  onPress: (orderNumber: string) => void;
}

export const OrderStatusToast: React.FC<OrderStatusToastProps> = ({
  toast,
  onDismiss,
  onPress,
}) => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(-140)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPendingTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const hideAndDismiss = useCallback(
    (after?: () => void) => {
      clearPendingTimer();
      Animated.timing(translateY, {
        toValue: -140,
        duration: 200,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          onDismiss();
          after?.();
        }
      });
    },
    [clearPendingTimer, translateY, onDismiss]
  );

  useEffect(() => {
    clearPendingTimer();
    if (!toast) {
      translateY.setValue(-140);
      return;
    }
    translateY.setValue(-140);
    Animated.spring(translateY, {
      toValue: 0,
      friction: 8,
      tension: 65,
      useNativeDriver: true,
    }).start();

    timerRef.current = setTimeout(() => {
      hideAndDismiss();
    }, 5000);

    return clearPendingTimer;
  }, [toast, translateY, clearPendingTimer, hideAndDismiss]);

  if (!toast) return null;

  return (
    <Animated.View
      style={[
        styles.wrapper,
        { top: Math.max(insets.top + 8, 16), transform: [{ translateY }] },
      ]}
    >
      <View style={[styles.card, SHADOWS.md]}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            const orderNo = toast.orderNumber;
            hideAndDismiss(() => onPress(orderNo));
          }}
          style={styles.bodyTouch}
        >
          <View style={styles.iconBox}>
            <Ionicons name="notifications-outline" size={16} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Order #{toast.orderNumber}</Text>
            <Text style={styles.sub} numberOfLines={1}>
              {toast.statusLabel}
            </Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => hideAndDismiss()}
          activeOpacity={0.7}
          accessibilityLabel="Dismiss notification"
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={styles.closeBtn}
        >
          <Ionicons name="close" size={15} color={COLORS.textMuted} />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    paddingLeft: 12,
    paddingRight: 10,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  bodyTouch: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  closeBtn: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.text,
  },
  sub: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    color: COLORS.primary,
    marginTop: 1,
  },
});
