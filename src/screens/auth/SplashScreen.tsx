import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../context/ThemeContext';
import { FONTS, RADIUS } from '../../constants/theme';

type Props = NativeStackScreenProps<any, 'Splash'>;

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const { isDark } = useTheme();

  const emblemScale = useRef(new Animated.Value(0.86)).current;
  const emblemOpacity = useRef(new Animated.Value(0)).current;
  const haloScale = useRef(new Animated.Value(0.8)).current;
  const haloOpacity = useRef(new Animated.Value(0)).current;
  const lineWidth = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textRise = useRef(new Animated.Value(12)).current;
  const dot1 = useRef(new Animated.Value(0.3)).current;
  const dot2 = useRef(new Animated.Value(0.3)).current;
  const dot3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(emblemOpacity, {
          toValue: 1,
          duration: 500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(emblemScale, {
          toValue: 1,
          friction: 7,
          tension: 48,
          useNativeDriver: true,
        }),
        Animated.timing(haloOpacity, {
          toValue: 1,
          duration: 650,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(haloScale, {
          toValue: 1,
          friction: 8,
          tension: 30,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(lineWidth, {
          toValue: 52,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }),
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 420,
          useNativeDriver: true,
        }),
        Animated.timing(textRise, {
          toValue: 0,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    const makeWave = (anim: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, { toValue: 1, duration: 420, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0.25, duration: 420, useNativeDriver: true }),
          Animated.delay(240),
        ])
      );

    const l1 = makeWave(dot1, 0);
    const l2 = makeWave(dot2, 160);
    const l3 = makeWave(dot3, 320);
    l1.start();
    l2.start();
    l3.start();

    const timer = setTimeout(() => {
      navigation.replace('Onboarding');
    }, 2200);

    return () => {
      clearTimeout(timer);
      l1.stop();
      l2.stop();
      l3.stop();
    };
  }, [
    navigation,
    emblemScale,
    emblemOpacity,
    haloScale,
    haloOpacity,
    lineWidth,
    textOpacity,
    textRise,
    dot1,
    dot2,
    dot3,
  ]);

  const bgColors = isDark
    ? (['#111514', '#182420', '#20312C'] as const)
    : (['#FAF9F5', '#EEF3F0', '#E2ECE8'] as const);
  const titleColor = isDark ? '#EEF2F0' : '#1E2421';
  const subColor = isDark ? 'rgba(238,242,240,0.68)' : '#5E6862';
  const accentColor = isDark ? '#7CB8A6' : '#2F5D50';
  const sandColor = isDark ? '#D8BF98' : '#B08E62';

  return (
    <LinearGradient
      colors={bgColors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.root}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <View style={styles.lockup}>
        {/* Soft Serene Halo Rings */}
        <View style={styles.emblemStage}>
          <Animated.View
            style={[
              styles.haloOuter,
              {
                borderColor: isDark ? 'rgba(124,184,166,0.16)' : 'rgba(47,93,80,0.12)',
                backgroundColor: isDark ? 'rgba(124,184,166,0.05)' : 'rgba(47,93,80,0.04)',
                opacity: haloOpacity,
                transform: [{ scale: haloScale }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.haloInner,
              {
                borderColor: isDark ? 'rgba(216,191,152,0.28)' : 'rgba(176,142,98,0.3)',
                opacity: haloOpacity,
                transform: [{ scale: haloScale }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.emblemCircle,
              {
                backgroundColor: isDark ? '#274C41' : '#2F5D50',
                opacity: emblemOpacity,
                transform: [{ scale: emblemScale }],
              },
            ]}
          >
            <Text style={styles.monogram}>AF</Text>
          </Animated.View>
        </View>

        <Animated.Text
          style={[
            styles.brand,
            { color: titleColor, opacity: textOpacity, transform: [{ translateY: textRise }] },
          ]}
        >
          Ammaji Fashions
        </Animated.Text>

        <Animated.View style={[styles.rule, { width: lineWidth, backgroundColor: sandColor }]} />

        <Animated.Text
          style={[
            styles.tagline,
            { color: subColor, opacity: textOpacity, transform: [{ translateY: textRise }] },
          ]}
        >
          BESPOKE BRIDAL & SILK ATELIER
        </Animated.Text>
      </View>

      <Animated.View style={[styles.footer, { opacity: textOpacity }]}>
        <View style={styles.dotsRow}>
          {[dot1, dot2, dot3].map((anim, i) => (
            <Animated.View
              key={i}
              style={[styles.loadingDot, { backgroundColor: accentColor, opacity: anim }]}
            />
          ))}
        </View>
        <View
          style={[
            styles.cityPill,
            {
              backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.72)',
              borderColor: isDark ? 'rgba(124,184,166,0.22)' : 'rgba(47,93,80,0.14)',
            },
          ]}
        >
          <Text style={[styles.city, { color: accentColor }]}>VISAKHAPATNAM</Text>
        </View>
      </Animated.View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockup: {
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emblemStage: {
    width: 156,
    height: 156,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  haloOuter: {
    position: 'absolute',
    width: 154,
    height: 154,
    borderRadius: 77,
    borderWidth: 1,
  },
  haloInner: {
    position: 'absolute',
    width: 118,
    height: 118,
    borderRadius: 59,
    borderWidth: 1,
  },
  emblemCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1E2421',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 6,
  },
  monogram: {
    fontFamily: FONTS.sansBold,
    fontSize: 28,
    color: '#F7F5F0',
    letterSpacing: 3,
    paddingLeft: 3,
  },
  brand: {
    fontFamily: FONTS.sansBold,
    fontSize: 28,
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  rule: {
    height: 2,
    borderRadius: 1,
    marginVertical: 14,
  },
  tagline: {
    fontFamily: FONTS.sansMedium,
    fontSize: 10.5,
    letterSpacing: 2.2,
    textAlign: 'center',
  },
  footer: {
    position: 'absolute',
    bottom: 50,
    alignItems: 'center',
    gap: 14,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  loadingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  cityPill: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  city: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 2.4,
  },
});
