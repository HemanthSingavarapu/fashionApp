import React, { useEffect, useRef } from 'react';
import { View, Text, Image, StyleSheet, Animated, Easing } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../context/ThemeContext';
import { FONTS } from '../../constants/theme';

type Props = NativeStackScreenProps<any, 'Splash'>;

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const { isDark } = useTheme();

  const screenOpacity = useRef(new Animated.Value(1)).current;
  const screenScale = useRef(new Animated.Value(1)).current;

  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.84)).current;
  const logoFloat = useRef(new Animated.Value(0)).current;

  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleRise = useRef(new Animated.Value(14)).current;

  const lineWidth = useRef(new Animated.Value(0)).current;

  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const taglineRise = useRef(new Animated.Value(10)).current;

  const footerOpacity = useRef(new Animated.Value(0)).current;
  const barProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Staggered editorial entrance
    Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 500,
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
        toValue: 44,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.parallel([
        Animated.timing(taglineOpacity, {
          toValue: 1,
          duration: 320,
          useNativeDriver: true,
        }),
        Animated.timing(taglineRise, {
          toValue: 0,
          duration: 320,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(footerOpacity, {
          toValue: 1,
          duration: 320,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // Subtle gentle float on the emblem
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(logoFloat, {
          toValue: -5,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(logoFloat, {
          toValue: 0,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    floatLoop.start();

    // Smooth bottom progress sweep
    Animated.timing(barProgress, {
      toValue: 1,
      duration: 2150,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: false,
    }).start();

    // Silky exit fade before moving to Onboarding
    const exitTimer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(screenOpacity, {
          toValue: 0,
          duration: 280,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(screenScale, {
          toValue: 1.03,
          duration: 280,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start(() => {
        navigation.replace('Onboarding');
      });
    }, 2200);

    return () => {
      clearTimeout(exitTimer);
      floatLoop.stop();
    };
  }, [
    navigation,
    screenOpacity,
    screenScale,
    logoOpacity,
    logoScale,
    logoFloat,
    titleOpacity,
    titleRise,
    lineWidth,
    taglineOpacity,
    taglineRise,
    footerOpacity,
    barProgress,
  ]);

  const bg = isDark ? '#101010' : '#FFFFFF';
  const titleColor = isDark ? '#F2F1EE' : '#1A1A1A';
  const subColor = isDark ? '#A3A09A' : '#666460';
  const ruleColor = isDark ? '#B8A896' : '#8C7B6B';
  const trackColor = isDark ? '#2A2927' : '#ECEAE5';
  const fillColor = isDark ? '#D2CBC1' : '#1C1C1C';

  const barWidth = barProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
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
        <Animated.View
          style={[
            styles.logoFrame,
            {
              backgroundColor: '#FFFFFF',
              borderColor: isDark ? 'rgba(255,255,255,0.14)' : '#EBE9E4',
              opacity: logoOpacity,
              transform: [{ scale: logoScale }, { translateY: logoFloat }],
            },
          ]}
        >
          <Image
            source={require('../../../assets/splash-icon.png')}
            style={styles.logo}
            resizeMode="cover"
          />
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
        <View style={[styles.track, { backgroundColor: trackColor }]}>
          <Animated.View style={[styles.fill, { width: barWidth, backgroundColor: fillColor }]} />
        </View>
        <Text style={[styles.city, { color: subColor }]}>VISAKHAPATNAM</Text>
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
  logoFrame: {
    width: 130,
    height: 130,
    borderRadius: 65,
    overflow: 'hidden',
    borderWidth: 1,
    marginBottom: 24,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  logo: {
    width: '100%',
    height: '100%',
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
    bottom: 54,
    alignItems: 'center',
    width: '100%',
    gap: 12,
  },
  track: {
    width: 100,
    height: 2,
    borderRadius: 1,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 1,
  },
  city: {
    fontFamily: FONTS.sansMedium,
    fontSize: 10,
    letterSpacing: 2.8,
  },
});
