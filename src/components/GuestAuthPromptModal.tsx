import { useTheme } from '../context/ThemeContext';
import React, { useEffect, useRef, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TouchableWithoutFeedback,
  Animated,
  PanResponder,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { PrimaryButton } from './PrimaryButton';
import {COLORS, FONTS, SPACING, ThemeColors} from '../constants/theme';

export const GuestAuthPromptModal: React.FC = () => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const { authPrompt, closeAuthPrompt, exitGuestToAuth } = useAuth();
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (authPrompt.visible) translateY.setValue(0);
  }, [authPrompt.visible, translateY]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) => gs.dy > 6 && Math.abs(gs.dy) > Math.abs(gs.dx),
      onPanResponderMove: (_, gs) => {
        if (gs.dy > 0) translateY.setValue(gs.dy);
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dy > 90 || gs.vy > 0.8) {
          Animated.timing(translateY, {
            toValue: 400,
            duration: 180,
            useNativeDriver: true,
          }).start(() => closeAuthPrompt());
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 5,
          }).start();
        }
      },
    })
  ).current;

  return (
    <Modal
      visible={authPrompt.visible}
      transparent
      animationType="fade"
      onRequestClose={closeAuthPrompt}
    >
      <TouchableWithoutFeedback onPress={closeAuthPrompt}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <Animated.View
              style={[styles.sheet, { transform: [{ translateY }] }]}
              {...panResponder.panHandlers}
            >
              <View style={styles.handle} />

              <View style={styles.iconWrap}>
                <Ionicons name="lock-closed-outline" size={22} color={COLORS.primary} />
              </View>

              <Text style={styles.title}>{authPrompt.title}</Text>
              <Text style={styles.subtitle}>{authPrompt.subtitle}</Text>

              <PrimaryButton
                title="Sign In"
                onPress={() => exitGuestToAuth('Login')}
                size="lg"
                iconRight="arrow-forward"
                fullWidth
                style={{ marginTop: 22 }}
              />

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => exitGuestToAuth('Register')}
                style={styles.signupRow}
              >
                <Text style={styles.signupMuted}>New to Ammaji Fashions? </Text>
                <Text style={styles.signupLink}>Create account</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={closeAuthPrompt}
                style={styles.dismissBtn}
              >
                <Text style={styles.dismissText}>Continue browsing</Text>
              </TouchableOpacity>
            </Animated.View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: SPACING.xxl,
    paddingTop: 12,
    paddingBottom: 34,
    alignItems: 'center',
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    marginBottom: 20,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontFamily: FONTS.serifMedium,
    fontSize: 22,
    color: COLORS.text,
    textAlign: 'center',
    lineHeight: 28,
  },
  subtitle: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
    paddingHorizontal: 8,
  },
  signupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    paddingVertical: 4,
  },
  signupMuted: {
    fontFamily: FONTS.sans,
    fontSize: 13,
    color: COLORS.textMuted,
  },
  signupLink: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.primary,
    textDecorationLine: 'underline',
  },
  dismissBtn: {
    marginTop: 8,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  dismissText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.textLight,
  },
});
