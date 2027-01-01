import { useTheme } from '../context/ThemeContext';
import React, { useRef, useMemo } from 'react';
import {
  Animated,
  Pressable,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {COLORS, FONTS, RADIUS, SHADOWS, ThemeColors} from '../constants/theme';

interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'whatsapp' | 'danger' | 'ghost';
  icon?: keyof typeof Ionicons.glyphMap;
  iconRight?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
  textStyle?: TextStyle;
  fullWidth?: boolean;
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  icon,
  iconRight,
  loading = false,
  disabled = false,
  size = 'md',
  style,
  textStyle,
  fullWidth = false,
}) => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const isDisabled = disabled || loading;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const animateTo = (toValue: number) => {
    Animated.spring(scaleAnim, {
      toValue,
      useNativeDriver: true,
      speed: 45,
      bounciness: 4,
    }).start();
  };

  const handlePress = () => {
    if (isDisabled) return;
    onPress();
  };

  const bgColor =
    variant === 'primary'
      ? COLORS.primaryFill
      : variant === 'secondary'
      ? COLORS.secondary
      : variant === 'whatsapp'
      ? COLORS.whatsapp
      : variant === 'danger'
      ? COLORS.errorFill
      : 'transparent';

  const txtColor =
    variant === 'primary' || variant === 'whatsapp' || variant === 'danger'
      ? COLORS.textInverse
      : variant === 'secondary'
      ? '#1A1205'
      : COLORS.primary;

  const borderStyle =
    variant === 'outline'
      ? { borderWidth: 1.5, borderColor: COLORS.primary }
      : variant === 'ghost'
      ? { borderWidth: 0 }
      : {};

  const paddingV = size === 'sm' ? 9 : size === 'lg' ? 15 : 12;
  const paddingH = size === 'sm' ? 14 : size === 'lg' ? 24 : 20;
  const fontSize = size === 'sm' ? 13 : size === 'lg' ? 15.5 : 14;

  return (
    <Animated.View
      style={[
        {
          transform: [{ scale: scaleAnim }],
          alignSelf: fullWidth ? 'stretch' : 'auto',
        },
        style,
      ]}
    >
      <Pressable
        onPress={handlePress}
        onPressIn={() => !isDisabled && animateTo(0.97)}
        onPressOut={() => animateTo(1)}
        disabled={isDisabled}
        style={[
          styles.button,
          {
            backgroundColor: bgColor,
            paddingVertical: paddingV,
            paddingHorizontal: paddingH,
            opacity: isDisabled ? 0.55 : 1,
          },
          borderStyle,
          variant === 'primary' || variant === 'secondary' ? SHADOWS.sm : null,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={txtColor} size="small" />
        ) : (
          <View style={styles.content}>
            {icon ? (
              <Ionicons
                name={icon}
                size={fontSize + 3}
                color={txtColor}
                style={{ marginRight: 7 }}
              />
            ) : null}
            <Text style={[styles.label, { color: txtColor, fontSize }, textStyle]}>
              {title}
            </Text>
            {iconRight ? (
              <Ionicons
                name={iconRight}
                size={fontSize + 2}
                color={txtColor}
                style={{ marginLeft: 7 }}
              />
            ) : null}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  button: {
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: FONTS.sansSemiBold,
    letterSpacing: 0.4,
  },
});
