import { useTheme } from '../../context/ThemeContext';
import React, { useRef, useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Image,
  TouchableOpacity,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Animated,
  Easing,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext';
import { PrimaryButton } from '../../components/PrimaryButton';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING, ThemeColors } from '../../constants/theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CARD_HEIGHT = Math.min(Math.round(SCREEN_HEIGHT * 0.51), 430);

interface IntroSlide {
  id: string;
  indexLabel: string;
  tag: string;
  title: string;
  description: string;
  image: number;
}

const INTRO_SLIDES: IntroSlide[] = [
  {
    id: 'explore',
    indexLabel: '01 / 04',
    tag: 'Maggam • Aari • Zardosi',
    title: 'Hand-Embroidered Bridal & Silk Blouses',
    description:
      'Curated silk and bridal blouse designs crafted by master tailors in Visakhapatnam.',
    image: require('../../../assets/carousel/carousel4.jpg'),
  },
  {
    id: 'studio',
    indexLabel: '02 / 04',
    tag: 'Live Front & Back Preview',
    title: 'Design Every Cut Before You Stitch',
    description:
      'Choose necklines, back cuts, sleeves, zari piping, and lining with instant preview.',
    image: require('../../../assets/carousel/carousel2.jpg'),
  },
  {
    id: 'fit',
    indexLabel: '03 / 04',
    tag: 'Saved Fit • Sample Pickup',
    title: 'Exact Fit Without Guesswork',
    description:
      'Save your measurements once, follow our tape guide, or send a sample blouse.',
    image: require('../../../assets/carousel/carousel3.jpg'),
  },
  {
    id: 'track',
    indexLabel: '04 / 04',
    tag: '20% Advance • Live Updates',
    title: 'Book Early & Track Every Stage',
    description:
      'Pay safely online or at our boutique, download invoices, and follow all 9 stages live.',
    image: require('../../../assets/carousel/track_order.jpg'),
  },
];

type Props = NativeStackScreenProps<any, 'Onboarding'>;

export const OnboardingScreen: React.FC<Props> = ({ navigation }) => {
  const { colors: COLORS, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS, isDark), [COLORS, isDark]);

  const { markOnboardingSeen } = useAuth();
  const flatListRef = useRef<any>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const mountFade = useRef(new Animated.Value(0)).current;
  const mountRise = useRef(new Animated.Value(14)).current;
  const finalScale = useRef(new Animated.Value(0.94)).current;
  const [activeIndex, setActiveIndex] = useState(0);

  const isLast = activeIndex === INTRO_SLIDES.length - 1;

  // Smooth first-frame entrance
  useEffect(() => {
    Animated.parallel([
      Animated.timing(mountFade, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(mountRise, {
        toValue: 0,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [mountFade, mountRise]);

  // Subtle spring pop when final slide buttons appear
  useEffect(() => {
    if (isLast) {
      finalScale.setValue(0.94);
      Animated.spring(finalScale, {
        toValue: 1,
        friction: 7,
        tension: 65,
        useNativeDriver: true,
      }).start();
    }
  }, [isLast, finalScale]);

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setActiveIndex(Math.max(0, Math.min(idx, INTRO_SLIDES.length - 1)));
  };

  const handleNext = () => {
    if (isLast) {
      markOnboardingSeen();
      navigation.replace('Login');
      return;
    }
    const nextIdx = activeIndex + 1;
    flatListRef.current?.scrollToIndex({ index: nextIdx, animated: true });
    setActiveIndex(nextIdx);
  };

  const handleSkipToLogin = () => {
    markOnboardingSeen();
    navigation.replace('Login');
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <Animated.View
        style={{
          flex: 1,
          opacity: mountFade,
          transform: [{ translateY: mountRise }],
        }}
      >
        {/* Minimal Top Header */}
        <View style={styles.topRow}>
          <View style={styles.brandLockup}>
            <View style={styles.logoMiniWrap}>
              <Image
                source={require('../../../assets/splash-icon.png')}
                style={styles.logoMini}
                resizeMode="cover"
              />
            </View>
            <Text style={styles.brandMark}>AMMAJI FASHIONS</Text>
          </View>
          {!isLast ? (
            <TouchableOpacity
              onPress={handleSkipToLogin}
              activeOpacity={0.75}
              style={styles.skipPill}
              hitSlop={8}
            >
              <Text style={styles.skipText}>Skip</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ width: 54 }} />
          )}
        </View>

        {/* Scroll-Linked Parallax Intro Slides */}
        <Animated.FlatList
          ref={flatListRef}
          data={INTRO_SLIDES}
          keyExtractor={(item: IntroSlide) => item.id}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: true }
          )}
          onMomentumScrollEnd={handleScrollEnd}
          getItemLayout={(_: any, index: number) => ({
            length: SCREEN_WIDTH,
            offset: SCREEN_WIDTH * index,
            index,
          })}
          renderItem={({ item, index }: { item: IntroSlide; index: number }) => {
            const inputRange = [
              (index - 1) * SCREEN_WIDTH,
              index * SCREEN_WIDTH,
              (index + 1) * SCREEN_WIDTH,
            ];
            const imgTranslateX = scrollX.interpolate({
              inputRange,
              outputRange: [-32, 0, 32],
              extrapolate: 'clamp',
            });
            const imgScale = scrollX.interpolate({
              inputRange,
              outputRange: [1.08, 1, 1.08],
              extrapolate: 'clamp',
            });
            const textOpacity = scrollX.interpolate({
              inputRange,
              outputRange: [0.25, 1, 0.25],
              extrapolate: 'clamp',
            });
            const textTranslateY = scrollX.interpolate({
              inputRange,
              outputRange: [16, 0, 16],
              extrapolate: 'clamp',
            });

            return (
              <View style={[styles.slide, { width: SCREEN_WIDTH }]}>
                <View style={[styles.imageCard, SHADOWS.md]}>
                  <Animated.View
                    style={[
                      StyleSheet.absoluteFill,
                      {
                        transform: [{ translateX: imgTranslateX }, { scale: imgScale }],
                      },
                    ]}
                  >
                    <Image source={item.image} style={styles.image} resizeMode="cover" />
                  </Animated.View>
                  <LinearGradient
                    colors={['rgba(16, 16, 16, 0.0)', 'rgba(16, 16, 16, 0.58)']}
                    locations={[0.5, 1]}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={styles.cardOverlayRow}>
                    <View style={styles.stepPill}>
                      <Text style={styles.stepPillText}>{item.indexLabel}</Text>
                    </View>
                    <View style={styles.tagPill}>
                      <Text style={styles.tagPillText}>{item.tag}</Text>
                    </View>
                  </View>
                </View>

                <Animated.View
                  style={[
                    styles.body,
                    {
                      opacity: textOpacity,
                      transform: [{ translateY: textTranslateY }],
                    },
                  ]}
                >
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.desc}>{item.description}</Text>
                </Animated.View>
              </View>
            );
          }}
        />

        {/* Bottom Controls + Native-Driver Animated Indicators */}
        <View style={styles.bottomBar}>
          <View style={styles.dotsRow}>
            {INTRO_SLIDES.map((s, idx) => {
              const inputRange = [
                (idx - 1) * SCREEN_WIDTH,
                idx * SCREEN_WIDTH,
                (idx + 1) * SCREEN_WIDTH,
              ];
              const dotScaleX = scrollX.interpolate({
                inputRange,
                outputRange: [1, 2.8, 1],
                extrapolate: 'clamp',
              });
              const dotOpacity = scrollX.interpolate({
                inputRange,
                outputRange: [0.3, 1, 0.3],
                extrapolate: 'clamp',
              });
              return (
                <Animated.View
                  key={s.id}
                  style={[
                    styles.dot,
                    {
                      opacity: dotOpacity,
                      transform: [{ scaleX: dotScaleX }],
                    },
                  ]}
                />
              );
            })}
          </View>

          {isLast ? (
            <Animated.View style={[styles.finalBtns, { transform: [{ scale: finalScale }] }]}>
              <PrimaryButton
                title="Sign In"
                onPress={() => {
                  markOnboardingSeen();
                  navigation.replace('Login');
                }}
                size="lg"
                style={{ flex: 1 }}
              />
              <PrimaryButton
                title="Create Account"
                variant="outline"
                onPress={() => {
                  markOnboardingSeen();
                  navigation.replace('Register');
                }}
                size="lg"
                style={{ flex: 1 }}
              />
            </Animated.View>
          ) : (
            <PrimaryButton
              title="Continue"
              iconRight="arrow-forward"
              onPress={handleNext}
              size="lg"
              fullWidth
            />
          )}
        </View>
      </Animated.View>
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: COLORS.background,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: SPACING.xl,
      paddingTop: 10,
      paddingBottom: 14,
    },
    brandLockup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
    },
    logoMiniWrap: {
      width: 30,
      height: 30,
      borderRadius: 15,
      overflow: 'hidden',
      backgroundColor: '#FFFFFF',
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    logoMini: {
      width: '100%',
      height: '100%',
    },
    brandMark: {
      fontFamily: FONTS.sansBold,
      fontSize: 11.5,
      color: COLORS.text,
      letterSpacing: 1.8,
    },
    skipPill: {
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: RADIUS.pill,
      backgroundColor: isDark ? COLORS.surfaceElevated : COLORS.surfaceWarm,
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    skipText: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 12.5,
      color: COLORS.textMuted,
    },
    slide: {
      flex: 1,
      paddingHorizontal: SPACING.xl,
    },
    imageCard: {
      width: '100%',
      height: CARD_HEIGHT,
      borderRadius: 24,
      overflow: 'hidden',
      backgroundColor: COLORS.surfaceElevated,
      position: 'relative',
    },
    image: {
      width: '100%',
      height: '100%',
    },
    cardOverlayRow: {
      position: 'absolute',
      left: 14,
      right: 14,
      bottom: 14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    stepPill: {
      paddingHorizontal: 11,
      paddingVertical: 5,
      borderRadius: RADIUS.pill,
      backgroundColor: 'rgba(18, 18, 18, 0.72)',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: 'rgba(255, 255, 255, 0.2)',
    },
    stepPillText: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 10.5,
      color: '#FFFFFF',
      letterSpacing: 1,
    },
    tagPill: {
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: RADIUS.pill,
      backgroundColor: 'rgba(247, 245, 240, 0.94)',
    },
    tagPillText: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 10.5,
      color: '#1A1A1A',
    },
    body: {
      flex: 1,
      paddingTop: 24,
      paddingHorizontal: 4,
    },
    title: {
      fontFamily: FONTS.sansBold,
      fontSize: 24,
      color: COLORS.text,
      lineHeight: 31,
    },
    desc: {
      fontFamily: FONTS.sans,
      fontSize: 14,
      color: COLORS.textMuted,
      lineHeight: 21,
      marginTop: 8,
    },
    bottomBar: {
      paddingHorizontal: SPACING.xl,
      paddingBottom: 16,
      paddingTop: 8,
      backgroundColor: COLORS.background,
    },
    dotsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 14,
      marginBottom: 20,
    },
    dot: {
      width: 8,
      height: 4,
      borderRadius: 2,
      backgroundColor: COLORS.primary,
    },
    finalBtns: {
      flexDirection: 'row',
      gap: 10,
    },
  });
