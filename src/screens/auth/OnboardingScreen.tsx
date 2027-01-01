import React, { useRef, useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Animated,
  Easing,
} from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { PrimaryButton } from '../../components/PrimaryButton';
import {
  DressFormAnimation,
  NeedleThreadAnimation,
  GiftParcelAnimation,
} from '../../components/OnboardingAnimations';
import { FONTS, RADIUS, SPACING, ThemeColors } from '../../constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface IntroSlide {
  id: string;
  tag: string;
  title: string;
  description: string;
  renderAnimation: () => React.ReactElement;
}

const INTRO_SLIDES: IntroSlide[] = [
  {
    id: 'atelier',
    tag: '01  —  BESPOKE',
    title: 'Bridal & Silk\nBlouses',
    description: 'Hand-embroidered Maggam, Aari & Zardosi work tailored in Visakhapatnam.',
    renderAnimation: () => <DressFormAnimation />,
  },
  {
    id: 'studio',
    tag: '02  —  CUSTOM FIT',
    title: 'Designed for\nYour Fit',
    description: 'Choose necklines, back cuts, sleeves & piping with live front-and-back previews.',
    renderAnimation: () => <NeedleThreadAnimation />,
  },
  {
    id: 'track',
    tag: '03  —  LIVE TRACKING',
    title: 'Tracked Until\nDelivery',
    description: 'Pay online or at our boutique and follow every stitching stage right to your door.',
    renderAnimation: () => <GiftParcelAnimation />,
  },
];

// Indicator dimensions for smooth native-driver sliding pill
const DOT_SIZE = 7;
const DOT_GAP = 10;
const PILL_WIDTH = 28;
const TRACK_WIDTH = DOT_SIZE * (INTRO_SLIDES.length - 1) + PILL_WIDTH + DOT_GAP * (INTRO_SLIDES.length - 1);

type Props = NativeStackScreenProps<any, 'Onboarding'>;

export const OnboardingScreen: React.FC<Props> = ({ navigation }) => {
  const { colors: COLORS, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const { markOnboardingSeen } = useAuth();
  const listRef = useRef<any>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const enterFade = useRef(new Animated.Value(0)).current;
  const enterRise = useRef(new Animated.Value(12)).current;
  const ctaFade = useRef(new Animated.Value(1)).current;
  const [activeIndex, setActiveIndex] = useState(0);

  const isLast = activeIndex === INTRO_SLIDES.length - 1;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(enterFade, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(enterRise, {
        toValue: 0,
        duration: 460,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [enterFade, enterRise]);

  useEffect(() => {
    ctaFade.setValue(0);
    Animated.timing(ctaFade, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [isLast, ctaFade]);

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setActiveIndex(Math.max(0, Math.min(idx, INTRO_SLIDES.length - 1)));
  };

  const goToAuth = (route: 'Login' | 'Register') => {
    markOnboardingSeen();
    navigation.replace(route);
  };

  const handleNext = () => {
    if (isLast) {
      goToAuth('Login');
      return;
    }
    const nextIdx = activeIndex + 1;
    listRef.current?.scrollToOffset({
      offset: nextIdx * SCREEN_WIDTH,
      animated: true,
    });
    setActiveIndex(nextIdx);
  };

  // Smooth native-driver dot pill shift
  const maxScroll = Math.max(1, (INTRO_SLIDES.length - 1) * SCREEN_WIDTH);
  const pillTranslateX = scrollX.interpolate({
    inputRange: [0, maxScroll],
    outputRange: [0, TRACK_WIDTH - PILL_WIDTH],
    extrapolate: 'clamp',
  });

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <Animated.View
        style={{
          flex: 1,
          opacity: enterFade,
          transform: [{ translateY: enterRise }],
        }}
      >
        {/* Minimal Luxury Header */}
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.logoFrame}>
              <Image
                source={require('../../../assets/splash-icon.png')}
                style={styles.logoImg}
                contentFit="cover"
              />
            </View>
            <Text style={styles.brandText}>AMMAJI FASHIONS</Text>
          </View>

          {!isLast ? (
            <TouchableOpacity
              onPress={() => goToAuth('Login')}
              hitSlop={12}
              activeOpacity={0.7}
            >
              <Text style={styles.skipText}>Skip</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Animated Vector Scenes */}
        <Animated.FlatList
          ref={listRef}
          data={INTRO_SLIDES}
          keyExtractor={(item: IntroSlide) => item.id}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: true }
          )}
          onMomentumScrollEnd={handleMomentumEnd}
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
            const artScale = scrollX.interpolate({
              inputRange,
              outputRange: [0.88, 1, 0.88],
              extrapolate: 'clamp',
            });
            const artOpacity = scrollX.interpolate({
              inputRange,
              outputRange: [0.25, 1, 0.25],
              extrapolate: 'clamp',
            });
            const copyLift = scrollX.interpolate({
              inputRange,
              outputRange: [18, 0, 18],
              extrapolate: 'clamp',
            });
            const copyOpacity = scrollX.interpolate({
              inputRange,
              outputRange: [0, 1, 0],
              extrapolate: 'clamp',
            });

            return (
              <View style={styles.slide}>
                <Animated.View
                  style={[
                    styles.artContainer,
                    {
                      opacity: artOpacity,
                      transform: [{ scale: artScale }],
                    },
                  ]}
                >
                  {item.renderAnimation()}
                </Animated.View>

                <Animated.View
                  style={[
                    styles.copyBlock,
                    {
                      opacity: copyOpacity,
                      transform: [{ translateY: copyLift }],
                    },
                  ]}
                >
                  <Text style={styles.tag}>{item.tag}</Text>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.desc}>{item.description}</Text>
                </Animated.View>
              </View>
            );
          }}
        />

        {/* Sleek Footer Controls */}
        <View style={styles.footer}>
          {/* Smooth native-driver sliding indicator */}
          <View style={styles.indicatorTrack}>
            <View style={styles.indicatorDots}>
              {INTRO_SLIDES.map((s) => (
                <View key={s.id} style={styles.inactiveDot} />
              ))}
            </View>
            <Animated.View
              style={[
                styles.activePill,
                { transform: [{ translateX: pillTranslateX }] },
              ]}
            />
          </View>

          <Animated.View style={{ opacity: ctaFade, width: '100%' }}>
            {isLast ? (
              <View style={styles.finalRow}>
                <PrimaryButton
                  title="Sign In"
                  onPress={() => goToAuth('Login')}
                  size="lg"
                  style={{ flex: 1 }}
                />
                <PrimaryButton
                  title="Create Account"
                  variant="outline"
                  onPress={() => goToAuth('Register')}
                  size="lg"
                  style={{ flex: 1 }}
                />
              </View>
            ) : (
              <PrimaryButton
                title="Next"
                iconRight="arrow-forward"
                onPress={handleNext}
                size="lg"
                fullWidth
              />
            )}
          </Animated.View>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: COLORS.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: SPACING.xl,
      paddingTop: 12,
      paddingBottom: 6,
    },
    brandRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
    },
    logoFrame: {
      width: 28,
      height: 28,
      borderRadius: 14,
      overflow: 'hidden',
      backgroundColor: '#FFFFFF',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: COLORS.border,
    },
    logoImg: {
      width: '100%',
      height: '100%',
    },
    brandText: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 11.5,
      color: COLORS.text,
      letterSpacing: 1.9,
    },
    skipText: {
      fontFamily: FONTS.sansMedium,
      fontSize: 14,
      color: COLORS.textMuted,
    },
    slide: {
      width: SCREEN_WIDTH,
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: SPACING.xxl,
    },
    artContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 28,
    },
    copyBlock: {
      alignItems: 'center',
      paddingHorizontal: 8,
    },
    tag: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 11,
      color: COLORS.secondaryDark,
      letterSpacing: 2.2,
      marginBottom: 12,
    },
    title: {
      fontFamily: FONTS.sansBold,
      fontSize: 30,
      lineHeight: 37,
      color: COLORS.text,
      textAlign: 'center',
      letterSpacing: -0.4,
    },
    desc: {
      fontFamily: FONTS.sans,
      fontSize: 14.5,
      lineHeight: 22,
      color: COLORS.textMuted,
      textAlign: 'center',
      marginTop: 12,
      maxWidth: 300,
    },
    footer: {
      alignItems: 'center',
      paddingHorizontal: SPACING.xl,
      paddingTop: 10,
      paddingBottom: 24,
      gap: 24,
    },
    indicatorTrack: {
      width: TRACK_WIDTH,
      height: DOT_SIZE,
      justifyContent: 'center',
    },
    indicatorDots: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: (PILL_WIDTH - DOT_SIZE) / 2,
    },
    inactiveDot: {
      width: DOT_SIZE,
      height: DOT_SIZE,
      borderRadius: RADIUS.pill,
      backgroundColor: COLORS.border,
    },
    activePill: {
      position: 'absolute',
      left: 0,
      width: PILL_WIDTH,
      height: DOT_SIZE,
      borderRadius: RADIUS.pill,
      backgroundColor: COLORS.primary,
    },
    finalRow: {
      flexDirection: 'row',
      gap: 10,
      width: '100%',
    },
  });
