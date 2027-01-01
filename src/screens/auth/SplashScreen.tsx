import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Image, StyleSheet, Animated, Easing } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import * as Updates from 'expo-updates';
import { StatusBar } from 'expo-status-bar';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../context/ThemeContext';
import { FONTS } from '../../constants/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const LOGO_SIZE = 128;
const RING_SVG_SIZE = 158;
const RING_RADIUS = 74;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const MIN_DISPLAY_MS = 2200;

type Props = NativeStackScreenProps<any, 'Splash'>;

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const { isDark } = useTheme();
  const [statusLabel, setStatusLabel] = useState('VISAKHAPATNAM');

  const screenOpacity = useRef(new Animated.Value(1)).current;
  const screenScale = useRef(new Animated.Value(1)).current;

  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.86)).current;
  const logoFloat = useRef(new Animated.Value(0)).current;

  const ringProgress = useRef(new Animated.Value(0)).current;
  const shimmerX = useRef(new Animated.Value(-160)).current;

  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleRise = useRef(new Animated.Value(14)).current;

  const lineWidth = useRef(new Animated.Value(0)).current;

  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const taglineRise = useRef(new Animated.Value(10)).current;

  const footerOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let active = true;
    let exiting = false;

    const proceedToOnboarding = () => {
      if (!active || exiting) return;
      exiting = true;
      Animated.parallel([
        Animated.timing(screenOpacity, {
          toValue: 0,
          duration: 300,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(screenScale, {
          toValue: 1.025,
          duration: 300,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start(() => {
        if (active) navigation.replace('Onboarding');
      });
    };

    // #1 Circular SVG ring drawing 0 -> 360 around the emblem
    const ringAnim = Animated.timing(ringProgress, {
      toValue: 1,
      duration: 1950,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    });
    ringAnim.start();

    // Staggered editorial reveal + #2 shimmer sheen sweep across the logo
    Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 480,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 7,
          tension: 48,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(shimmerX, {
          toValue: 160,
          duration: 780,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(titleOpacity, {
          toValue: 1,
          duration: 380,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(titleRise, {
          toValue: 0,
          duration: 380,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(lineWidth, {
        toValue: 40,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.parallel([
        Animated.timing(taglineOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(taglineRise, {
          toValue: 0,
          duration: 300,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(footerOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // Gentle floating breath on the logo assembly
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(logoFloat, {
          toValue: -4,
          duration: 1350,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(logoFloat, {
          toValue: 0,
          duration: 1350,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    floatLoop.start();

    // #5 Smart Splash: check & apply OTA update during splash (with strict timeout caps)
    const runSmartGate = async () => {
      const startTime = Date.now();
      if (!__DEV__ && Updates.isEnabled) {
        try {
          const checkWithTimeout = Promise.race([
            Updates.checkForUpdateAsync(),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 2200)),
          ]);
          const res = await checkWithTimeout;
          if (res && res.isAvailable && active) {
            setStatusLabel('UPDATING APP…');
            const fetchWithTimeout = Promise.race([
              Updates.fetchUpdateAsync(),
              new Promise<null>((resolve) => setTimeout(() => resolve(null), 4500)),
            ]);
            const fetched = await fetchWithTimeout;
            if (fetched && active) {
              await Updates.reloadAsync();
              return;
            }
          }
        } catch {
          // Offline or rate-limited — continue smoothly into Onboarding
        }
      }
      const elapsed = Date.now() - startTime;
      const waitMs = Math.max(0, MIN_DISPLAY_MS - elapsed);
      setTimeout(() => {
        proceedToOnboarding();
      }, waitMs);
    };

    runSmartGate();

    return () => {
      active = false;
      floatLoop.stop();
      ringAnim.stop();
    };
  }, [
    navigation,
    screenOpacity,
    screenScale,
    logoOpacity,
    logoScale,
    logoFloat,
    ringProgress,
    shimmerX,
    titleOpacity,
    titleRise,
    lineWidth,
    taglineOpacity,
    taglineRise,
    footerOpacity,
  ]);

  const bg = isDark ? '#101010' : '#FFFFFF';
  const titleColor = isDark ? '#F2F1EE' : '#1A1A1A';
  const subColor = isDark ? '#A3A09A' : '#666460';
  const ruleColor = isDark ? '#B8A896' : '#8C7B6B';
  const trackRingColor = isDark ? 'rgba(255,255,255,0.1)' : '#EEEDE8';

  const ringOffset = ringProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [RING_CIRCUMFERENCE, 0],
  });

  return (
    <Animated.View
      style={[
        styles.root,
        {
          backgroundColor: bg,
          opacity: screenOpacity,
          transform: [{ scale: screenScale }],
        },
      ]}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <View style={styles.center}>
        {/* Emblem with Circular Drawing Ring & Diagonal Shimmer Sweep */}
        <Animated.View
          style={[
            styles.emblemStage,
            {
              opacity: logoOpacity,
              transform: [{ scale: logoScale }, { translateY: logoFloat }],
            },
          ]}
        >
          <Svg
            width={RING_SVG_SIZE}
            height={RING_SVG_SIZE}
            viewBox={`0 0 ${RING_SVG_SIZE} ${RING_SVG_SIZE}`}
            style={StyleSheet.absoluteFill}
          >
            {/* Quiet base hairline circle */}
            <Circle
              cx={RING_SVG_SIZE / 2}
              cy={RING_SVG_SIZE / 2}
              r={RING_RADIUS}
              stroke={trackRingColor}
              strokeWidth={1.6}
              fill="none"
            />
            {/* Animated warm-taupe progress ring drawing 0 -> 360° */}
            <AnimatedCircle
              cx={RING_SVG_SIZE / 2}
              cy={RING_SVG_SIZE / 2}
              r={RING_RADIUS}
              stroke={ruleColor}
              strokeWidth={2}
              strokeLinecap="round"
              strokeDasharray={`${RING_CIRCUMFERENCE}`}
              strokeDashoffset={ringOffset}
              rotation="-90"
              origin={`${RING_SVG_SIZE / 2}, ${RING_SVG_SIZE / 2}`}
              fill="none"
            />
          </Svg>

          <View
            style={[
              styles.logoFrame,
              {
                borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#EFECE6',
              },
            ]}
          >
            <Image
              source={require('../../../assets/splash-icon.png')}
              style={styles.logo}
              resizeMode="cover"
            />
            {/* Soft diagonal shimmer sweep gliding across the crest */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.shimmerWrap,
                { transform: [{ translateX: shimmerX }, { rotate: '24deg' }] },
              ]}
            >
              <LinearGradient
                colors={[
                  'rgba(255,255,255,0)',
                  'rgba(255,255,255,0.58)',
                  'rgba(255,255,255,0)',
                ]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          </View>
        </Animated.View>

        <Animated.Text
          style={[
            styles.brand,
            {
              color: titleColor,
              opacity: titleOpacity,
              transform: [{ translateY: titleRise }],
            },
          ]}
        >
          Ammaji Fashions
        </Animated.Text>

        <Animated.View
          style={[styles.rule, { width: lineWidth, backgroundColor: ruleColor }]}
        />

        <Animated.Text
          style={[
            styles.tagline,
            {
              color: subColor,
              opacity: taglineOpacity,
              transform: [{ translateY: taglineRise }],
            },
          ]}
        >
          Bespoke Bridal & Silk Atelier
        </Animated.Text>
      </View>

      <Animated.View style={[styles.footer, { opacity: footerOpacity }]}>
        <Text style={[styles.city, { color: subColor }]}>{statusLabel}</Text>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emblemStage: {
    width: RING_SVG_SIZE,
    height: RING_SVG_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  logoFrame: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: LOGO_SIZE / 2,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  shimmerWrap: {
    position: 'absolute',
    top: -40,
    bottom: -40,
    width: 46,
    left: LOGO_SIZE / 2 - 23,
  },
  brand: {
    fontFamily: FONTS.sansBold,
    fontSize: 26,
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  rule: {
    height: 1.5,
    borderRadius: 1,
    marginVertical: 12,
  },
  tagline: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  footer: {
    position: 'absolute',
    bottom: 52,
    alignItems: 'center',
    width: '100%',
  },
  city: {
    fontFamily: FONTS.sansMedium,
    fontSize: 10,
    letterSpacing: 2.8,
  },
});
