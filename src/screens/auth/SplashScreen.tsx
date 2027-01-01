import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FONTS, RADIUS } from '../../constants/theme';

type Props = NativeStackScreenProps<any, 'Splash'>;

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const emblemScale = useRef(new Animated.Value(0.84)).current;
  const emblemOpacity = useRef(new Animated.Value(0)).current;
  const lineWidth = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textRise = useRef(new Animated.Value(10)).current;
  const pulse = useRef(new Animated.Value(0.35)).current;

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
          tension: 50,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(lineWidth, {
          toValue: 56,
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

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.35,
          duration: 650,
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();

    const timer = setTimeout(() => {
      navigation.replace('Onboarding');
    }, 2100);

    return () => {
      clearTimeout(timer);
      pulseLoop.stop();
    };
  }, [navigation, emblemScale, emblemOpacity, lineWidth, textOpacity, textRise, pulse]);

  return (
    <LinearGradient
      colors={['#4F1324', '#370C18', '#1F060D']}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={styles.root}
    >
      <StatusBar style="light" />

      <View style={styles.lockup}>
        <Animated.View
          style={[
            styles.emblemRing,
            { opacity: emblemOpacity, transform: [{ scale: emblemScale }] },
          ]}
        >
          <View style={styles.emblemInner}>
            <Text style={styles.monogram}>AF</Text>
          </View>
        </Animated.View>

        <Animated.Text
          style={[
            styles.brand,
            { opacity: textOpacity, transform: [{ translateY: textRise }] },
          ]}
        >
          Ammaji Fashions
        </Animated.Text>

        <Animated.View style={[styles.rule, { width: lineWidth }]} />

        <Animated.Text
          style={[
            styles.tagline,
            { opacity: textOpacity, transform: [{ translateY: textRise }] },
          ]}
        >
          BESPOKE BRIDAL & SILK ATELIER
        </Animated.Text>
      </View>

      <Animated.View style={[styles.footer, { opacity: textOpacity }]}>
        <View style={styles.cityPill}>
          <Animated.View style={[styles.liveDot, { opacity: pulse }]} />
          <Text style={styles.city}>VISAKHAPATNAM</Text>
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
  emblemRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 1.5,
    borderColor: 'rgba(230, 212, 174, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  emblemInner: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(230, 212, 174, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogram: {
    fontFamily: FONTS.sansBold,
    fontSize: 30,
    color: '#E6D4AE',
    letterSpacing: 3,
    paddingLeft: 3,
  },
  brand: {
    fontFamily: FONTS.sansBold,
    fontSize: 28,
    color: '#FAF7F2',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  rule: {
    height: 2,
    borderRadius: 1,
    backgroundColor: '#D4B46A',
    marginVertical: 14,
  },
  tagline: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    color: 'rgba(250, 247, 242, 0.72)',
    letterSpacing: 2.2,
    textAlign: 'center',
  },
  footer: {
    position: 'absolute',
    bottom: 48,
    alignItems: 'center',
  },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(230, 212, 174, 0.22)',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E6D4AE',
  },
  city: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
    color: '#E6D4AE',
    letterSpacing: 2.4,
  },
});
