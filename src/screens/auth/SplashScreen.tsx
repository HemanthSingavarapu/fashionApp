import React, { useEffect, useRef } from 'react';
import { View, Text, Image, StyleSheet, Animated, Easing } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../context/ThemeContext';
import { FONTS } from '../../constants/theme';

type Props = NativeStackScreenProps<any, 'Splash'>;

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const { isDark } = useTheme();

  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.94)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const barProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(logoScale, {
          toValue: 1,
          duration: 550,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 380,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.timing(barProgress, {
      toValue: 1,
      duration: 1850,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: false,
    }).start();

    const timer = setTimeout(() => {
      navigation.replace('Onboarding');
    }, 2000);

    return () => clearTimeout(timer);
  }, [navigation, logoOpacity, logoScale, textOpacity, barProgress]);

  const bg = isDark ? '#101010' : '#FFFFFF';
  const titleColor = isDark ? '#F2F1EE' : '#1A1A1A';
  const subColor = isDark ? '#A3A09A' : '#666460';
  const trackColor = isDark ? '#2A2927' : '#ECEAE5';
  const fillColor = isDark ? '#B8A896' : '#1C1C1C';

  const barWidth = barProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={[styles.root, { backgroundColor: bg }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <View style={styles.center}>
        <Animated.View
          style={[
            styles.logoFrame,
            {
              backgroundColor: '#FFFFFF',
              borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#EBE9E4',
              opacity: logoOpacity,
              transform: [{ scale: logoScale }],
            },
          ]}
        >
          <Image
            source={require('../../../assets/splash-icon.png')}
            style={styles.logo}
            resizeMode="cover"
          />
        </Animated.View>

        <Animated.Text style={[styles.brand, { color: titleColor, opacity: textOpacity }]}>
          Ammaji Fashions
        </Animated.Text>
        <Animated.Text style={[styles.tagline, { color: subColor, opacity: textOpacity }]}>
          Bespoke Bridal & Silk Atelier
        </Animated.Text>
      </View>

      <Animated.View style={[styles.footer, { opacity: textOpacity }]}>
        <View style={[styles.track, { backgroundColor: trackColor }]}>
          <Animated.View style={[styles.fill, { width: barWidth, backgroundColor: fillColor }]} />
        </View>
        <Text style={[styles.city, { color: subColor }]}>VISAKHAPATNAM</Text>
      </Animated.View>
    </View>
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
    width: 124,
    height: 124,
    borderRadius: 62,
    overflow: 'hidden',
    borderWidth: 1,
    marginBottom: 22,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  brand: {
    fontFamily: FONTS.sansBold,
    fontSize: 25,
    letterSpacing: 0.4,
  },
  tagline: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    marginTop: 4,
    letterSpacing: 0.3,
  },
  footer: {
    position: 'absolute',
    bottom: 52,
    alignItems: 'center',
    width: '100%',
    gap: 12,
  },
  track: {
    width: 96,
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
