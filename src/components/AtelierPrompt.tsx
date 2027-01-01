import { useTheme } from '../context/ThemeContext';
import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {COLORS, FONTS, RADIUS, SHADOWS, ThemeColors} from '../constants/theme';

export type PromptTone = 'info' | 'success' | 'warning' | 'danger';

export interface PromptButton {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

export interface PromptConfig {
  title: string;
  message?: string;
  buttons?: PromptButton[];
  tone?: PromptTone;
  eyebrow?: string;
  cancelable?: boolean;
}

type PromptListener = (config: PromptConfig) => void;

const listeners = new Set<PromptListener>();

function inferTone(title: string, buttons?: PromptButton[]): PromptTone {
  const hasDestructive = buttons?.some((b) => b.style === 'destructive');
  if (hasDestructive) return 'danger';
  const t = title.toLowerCase();
  if (/delete|remove|cancel order|sign out|reject/.test(t)) return 'danger';
  if (/saved|updated|verified|paid|published|added|created|submitted|logged/.test(t)) {
    return 'success';
  }
  if (
    /invalid|check|error|failed|incomplete|required|unavailable|cannot|mismatch|not completed|not detected/.test(
      t
    )
  ) {
    return 'warning';
  }
  return 'info';
}

function getToneMeta(tone: PromptTone, COLORS: ThemeColors) {
  switch (tone) {
    case 'success':
      return {
        eyebrow: 'DONE',
        icon: 'checkmark' as const,
        iconColor: COLORS.success,
        iconBg: COLORS.successSoft,
        accent: COLORS.success,
      };
    case 'warning':
      return {
        eyebrow: 'ATTENTION',
        icon: 'alert' as const,
        iconColor: COLORS.warning,
        iconBg: COLORS.warningSoft,
        accent: COLORS.warning,
      };
    case 'danger':
      return {
        eyebrow: 'CONFIRMATION',
        icon: 'close' as const,
        iconColor: COLORS.error,
        iconBg: COLORS.errorSoft,
        accent: COLORS.error,
      };
    default:
      return {
        eyebrow: 'ATELIER',
        icon: 'information' as const,
        iconColor: COLORS.primary,
        iconBg: COLORS.primarySoft,
        accent: COLORS.secondary,
      };
  }
}

/**
 * Drop-in bespoke prompt API matching Alert.alert's signature so any screen,
 * context, or service can display a clean, cohesive Ammaji Fashions modal.
 */
export function showAtelierPrompt(
  title: string,
  message?: string,
  buttons?: PromptButton[],
  options?: { tone?: PromptTone; eyebrow?: string; cancelable?: boolean }
) {
  const config: PromptConfig = {
    title,
    message,
    buttons: buttons && buttons.length > 0 ? buttons : [{ text: 'OK' }],
    tone: options?.tone ?? inferTone(title, buttons),
    eyebrow: options?.eyebrow,
    cancelable: options?.cancelable,
  };
  listeners.forEach((fn) => fn(config));
}

export const AtelierPromptHost: React.FC = () => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const [queue, setQueue] = useState<PromptConfig[]>([]);
  const current = queue[0] || null;

  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const cardScale = useRef(new Animated.Value(0.92)).current;
  const cardTranslateY = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    const handler: PromptListener = (cfg) => {
      setQueue((prev) => [...prev, cfg]);
    };
    listeners.add(handler);
    return () => {
      listeners.delete(handler);
    };
  }, []);

  useEffect(() => {
    if (!current) return;

    backdropOpacity.setValue(0);
    cardScale.setValue(0.92);
    cardTranslateY.setValue(12);

    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(cardScale, {
        toValue: 1,
        speed: 30,
        bounciness: 5,
        useNativeDriver: true,
      }),
      Animated.timing(cardTranslateY, {
        toValue: 0,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [current, backdropOpacity, cardScale, cardTranslateY]);

  const dismissAndRun = (btn?: PromptButton) => {
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 130,
        useNativeDriver: true,
      }),
      Animated.timing(cardScale, {
        toValue: 0.95,
        duration: 130,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setQueue((prev) => prev.slice(1));
      if (btn?.onPress) {
        setTimeout(() => btn.onPress?.(), 16);
      }
    });
  };

  if (!current) return null;

  const tone = current.tone || 'info';
  const meta = getToneMeta(tone, COLORS);
  const buttons = current.buttons && current.buttons.length > 0 ? current.buttons : [{ text: 'OK' }];
  const cancelBtn = buttons.find((b) => b.style === 'cancel');

  const handleRequestClose = () => {
    if (cancelBtn) dismissAndRun(cancelBtn);
    else if (buttons.length === 1) dismissAndRun(buttons[0]);
    else if (current.cancelable !== false) dismissAndRun();
  };

  const renderButtons = () => {
    if (buttons.length === 1) {
      const b = buttons[0];
      const bg =
        b.style === 'destructive'
          ? COLORS.error
          : tone === 'success'
          ? COLORS.success
          : COLORS.primary;
      return (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => dismissAndRun(b)}
          style={[styles.btnSolid, { backgroundColor: bg }]}
        >
          <Text style={styles.btnSolidText}>{b.text}</Text>
        </TouchableOpacity>
      );
    }

    if (buttons.length === 2) {
      // Always place cancel/secondary left, primary/destructive right
      const ordered = [...buttons].sort((a, b) => {
        if (a.style === 'cancel') return -1;
        if (b.style === 'cancel') return 1;
        return 0;
      });
      return (
        <View style={styles.btnRow}>
          {ordered.map((b, idx) => {
            const isCancel = b.style === 'cancel';
            const isDestructive = b.style === 'destructive';
            return (
              <TouchableOpacity
                key={`${b.text}-${idx}`}
                activeOpacity={0.85}
                onPress={() => dismissAndRun(b)}
                style={[
                  isCancel ? styles.btnOutline : styles.btnSolid,
                  isDestructive && { backgroundColor: COLORS.errorFill },
                  { flex: 1 },
                ]}
              >
                <Text style={isCancel ? styles.btnOutlineText : styles.btnSolidText}>
                  {b.text}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      );
    }

    // 3+ buttons: clean stacked editorial hierarchy
    // Cancel / Stay button on top (highlighted), middle options outlined, destructive clearly at bottom
    const stayBtn = buttons.find((b) => b.style === 'cancel');
    const destructiveBtn = buttons.find((b) => b.style === 'destructive');
    const middleBtns = buttons.filter((b) => b !== stayBtn && b !== destructiveBtn);

    return (
      <View style={styles.btnStack}>
        {stayBtn ? (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => dismissAndRun(stayBtn)}
            style={styles.btnSolid}
          >
            <Text style={styles.btnSolidText}>{stayBtn.text}</Text>
          </TouchableOpacity>
        ) : null}
        {middleBtns.map((b, idx) => (
          <TouchableOpacity
            key={`${b.text}-${idx}`}
            activeOpacity={0.85}
            onPress={() => dismissAndRun(b)}
            style={styles.btnOutline}
          >
            <Text style={styles.btnOutlineText}>{b.text}</Text>
          </TouchableOpacity>
        ))}
        {destructiveBtn ? (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => dismissAndRun(destructiveBtn)}
            style={styles.btnDangerOutline}
          >
            <Text style={styles.btnDangerOutlineText}>{destructiveBtn.text}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleRequestClose}
    >
      <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
        <Animated.View
          style={[
            styles.cardWrap,
            SHADOWS.lg,
            {
              transform: [{ scale: cardScale }, { translateY: cardTranslateY }],
            },
          ]}
        >
          {/* Floating crest badge overlapping top edge */}
          <View style={styles.crestOuter}>
            <View style={[styles.crestInner, { backgroundColor: meta.iconBg, borderColor: meta.accent }]}>
              <Ionicons name={meta.icon} size={20} color={meta.iconColor} />
            </View>
          </View>

          {/* Top antique brass hairline accent */}
          <View style={[styles.topRule, { backgroundColor: meta.accent }]} />

          <View style={styles.body}>
            <Text style={[styles.eyebrow, { color: meta.accent }]}>
              {current.eyebrow || meta.eyebrow}
            </Text>
            <Text style={styles.title}>{current.title}</Text>
            {current.message ? <Text style={styles.message}>{current.message}</Text> : null}

            <View style={styles.divider} />

            {renderButtons()}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(22, 14, 14, 0.52)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    position: 'relative',
    marginTop: 22,
  },
  topRule: {
    height: 3,
    width: '100%',
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
  },
  crestOuter: {
    position: 'absolute',
    top: -24,
    alignSelf: 'center',
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  crestInner: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: 22,
    paddingTop: 30,
    paddingBottom: 20,
    alignItems: 'center',
  },
  eyebrow: {
    fontFamily: FONTS.sansBold,
    fontSize: 9.5,
    letterSpacing: 2,
    marginBottom: 6,
  },
  title: {
    fontFamily: FONTS.serifMedium,
    fontSize: 21,
    color: COLORS.text,
    textAlign: 'center',
    lineHeight: 27,
  },
  message: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },
  divider: {
    width: '100%',
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.border,
    marginVertical: 18,
  },
  btnRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
  },
  btnStack: {
    width: '100%',
    gap: 9,
  },
  btnSolid: {
    width: '100%',
    height: 44,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primaryFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  btnSolidText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  btnOutline: {
    width: '100%',
    height: 44,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  btnOutlineText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.text,
  },
  btnDangerOutline: {
    width: '100%',
    height: 42,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.errorSoft,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  btnDangerOutlineText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.error,
  },
});
