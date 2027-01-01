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
import Svg, { Path, Circle } from 'react-native-svg';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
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
  highlightIcon: keyof typeof Ionicons.glyphMap;
  highlightText: string;
  renderAnimation: () => React.ReactElement;
}

const INTRO_SLIDES: IntroSlide[] = [
  {
    id: 'atelier',
    tag: '01  —  BESPOKE',
    title: 'Bridal & Silk\nBlouses',
    description: 'Hand-embroidered Maggam, Aari & Zardosi work tailored in Visakhapatnam.',
    highlightIcon: 'sparkles-outline',
    highlightText: 'Maggam  ·  Aari  ·  Zardosi',
    renderAnimation: () => <DressFormAnimation />,
  },
  {
    id: 'studio',
    tag: '02  —  CUSTOM FIT',
    title: 'Designed for\nYour Fit',
    description: 'Choose necklines, back cuts, sleeves & piping with live front-and-back previews.',
    highlightIcon: 'cut-outline',
    highlightText: 'Live Preview  ·  Free Fit Guide',
    renderAnimation: () => <NeedleThreadAnimation />,
  },
  {
    id: 'track',
    tag: '03  —  LIVE TRACKING',
    title: 'Tracked Until\nDelivery',
    description: 'Pay online or at our boutique and follow every stitching stage right to your door.',
    highlightIcon: 'shield-checkmark-outline',
    highlightText: 'Online or Boutique  ·  48h Hold',
    renderAnimation: () => <GiftParcelAnimation />,
  },
];

// Indicator dimensions for smooth native-driver sliding pill
const DOT_SIZE = 7;
const DOT_GAP = 10;
const PILL_WIDTH = 28;
const TRACK_WIDTH =
  DOT_SIZE * (INTRO_SLIDES.length - 1) + PILL_WIDTH + DOT_GAP * (INTRO_SLIDES.length - 1);

// Continuous silk thread dimensions spanning all 3 slides horizontally
const THREAD_WIDTH = SCREEN_WIDTH * INTRO_SLIDES.length;
const THREAD_HEIGHT = 120;
const W = SCREEN_WIDTH;
const SILK_THREAD_PATH = [
  `M 0 64`,
  `C ${W * 0.25} 18, ${W * 0.5} 106, ${W * 0.78} 54`,
  `S ${W * 1.18} 18, ${W * 1.5} 72`,
  `S ${W * 2.02} 108, ${W * 2.38} 50`,
  `S ${W * 2.75} 22, ${W * 3} 62`,
].join(' ');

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

  const maxScroll = Math.max(1, (INTRO_SLIDES.length - 1) * SCREEN_WIDTH);
  const pillTranslateX = scrollX.interpolate({
    inputRange: [0, maxScroll],
    outputRange: [0, TRACK_WIDTH - PILL_WIDTH],
    extrapolate: 'clamp',
  });
  // Continuous silk thread glides smoothly across all 3 slides
  const threadTranslateX = scrollX.interpolate({
    inputRange: [0, maxScroll],
    outputRange: [0, -maxScroll],
    extrapolate: 'clamp',
  });

  const threadColor = isDark ? 'rgba(184,168,150,0.18)' : 'rgba(140,123,107,0.18)';
  const threadEcho = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(28,28,28,0.06)';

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

        {/* Continuous Faint Silk Thread connecting all 3 slides */}
        <View pointerEvents="none" style={styles.threadLayer}>
          <Animated.View
            style={{
              width: THREAD_WIDTH,
              height: THREAD_HEIGHT,
              transform: [{ translateX: threadTranslateX }],
            }}
          >
            <Svg width={THREAD_WIDTH} height={THREAD_HEIGHT} viewBox={`0 0 ${THREAD_WIDTH} ${THREAD_HEIGHT}`}>
              <Path
                d={SILK_THREAD_PATH}
                stroke={threadColor}
                strokeWidth={1.3}
                fill="none"
              />
              <Path
                d={SILK_THREAD_PATH}
                stroke={threadEcho}
                strokeWidth={1}
                strokeDasharray="3 9"
                transform="translate(0, 14)"
                fill="none"
              />
              {/* Delicate stitch knots at slide transitions */}
              <Circle cx={W} cy={46} r={3.2} fill={COLORS.secondary} opacity={0.45} />
              <Circle cx={W * 2} cy={78} r={3.2} fill={COLORS.secondary} opacity={0.45} />
            </Svg>
          </Animated.View>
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

                  {/* #9 Clean borderless craft highlight strip */}
                  <View style={styles.highlightRow}>
                    <Ionicons
                      name={item.highlightIcon}
                      size={13}
                      color={COLORS.secondaryDark}
                    />
                    <Text style={styles.highlightText}>{item.highlightText}</Text>
                  </View>
                </Animated.View>
              </View>
            );
          }}
        />

        {/* Sleek Footer Controls */}
        <View style={styles.footer}>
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
      zIndex: 2,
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
    threadLayer: {
      position: 'absolute',
      top: '27%',
      left: 0,
      right: 0,
      height: THREAD_HEIGHT,
      overflow: 'hidden',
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
      marginBottom: 26,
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
    highlightRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 18,
      paddingTop: 14,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: COLORS.border,
    },
    highlightText: {
      fontFamily: FONTS.sansMedium,
      fontSize: 12,
      color: COLORS.secondaryDark,
      letterSpacing: 0.4,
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
