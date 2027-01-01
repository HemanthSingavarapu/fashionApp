import { useTheme } from '../context/ThemeContext';
import React, { useEffect, useRef, useMemo } from 'react';
import { View, Animated, StyleSheet, ViewStyle, Easing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {COLORS, RADIUS, ThemeColors} from '../constants/theme';

interface SkeletonCardProps {
  style?: ViewStyle;
  aspectRatio?: number;
}

const ShimmerBlock: React.FC<{ style?: ViewStyle }> = ({ style }) => {
  const { colors: COLORS, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);
  const translateX = useRef(new Animated.Value(-220)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(translateX, {
        toValue: 260,
        duration: 1250,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [translateX]);

  return (
    <View style={[styles.shimmerBase, style]}>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX }] }]}>
        <LinearGradient
          colors={[
            'transparent',
            isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.62)',
            'transparent',
          ]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.shimmerGradient}
        />
      </Animated.View>
    </View>
  );
};

export const SkeletonCard: React.FC<SkeletonCardProps> = ({ style, aspectRatio = 0.8 }) => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  return (
    <View style={[styles.card, style]}>
      <ShimmerBlock style={{ width: '100%', aspectRatio, borderRadius: RADIUS.md }} />
      <View style={styles.body}>
        <ShimmerBlock style={styles.lineShort} />
        <ShimmerBlock style={styles.lineLong} />
        <ShimmerBlock style={styles.linePrice} />
      </View>
    </View>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  card: {
    backgroundColor: 'transparent',
  },
  shimmerBase: {
    backgroundColor: COLORS.surfaceElevated,
    overflow: 'hidden',
  },
  shimmerGradient: {
    width: 140,
    height: '100%',
  },
  body: {
    paddingTop: 9,
    gap: 6,
  },
  lineShort: {
    width: '38%',
    height: 9,
    borderRadius: 6,
  },
  lineLong: {
    width: '82%',
    height: 12,
    borderRadius: 6,
  },
  linePrice: {
    width: '32%',
    height: 12,
    borderRadius: 6,
  },
});
