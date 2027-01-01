import React from 'react';
import { TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { RADIUS } from '../constants/theme';

interface ThemeToggleButtonProps {
  style?: ViewStyle;
}

export const ThemeToggleButton: React.FC<ThemeToggleButtonProps> = ({ style }) => {
  const { isDark, colors, toggleTheme } = useTheme();

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={toggleTheme}
      hitSlop={6}
      accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      style={[
        styles.btn,
        {
          backgroundColor: isDark ? colors.surfaceElevated : colors.surfaceWarm,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      <Ionicons
        name={isDark ? 'sunny-outline' : 'moon-outline'}
        size={17}
        color={isDark ? colors.secondaryLight : colors.primary}
      />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  btn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
