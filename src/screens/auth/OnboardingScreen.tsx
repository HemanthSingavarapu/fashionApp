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
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { PrimaryButton } from '../../components/PrimaryButton';
import { FONTS, RADIUS, SPACING, ThemeColors } from '../../constants/theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const IMAGE_HEIGHT = Math.min(Math.round(SCREEN_HEIGHT * 0.54), 460);
const PROGRESS_TRACK_WIDTH = SCREEN_WIDTH - SPACING.xl * 2;

interface IntroSlide {
  id: string;
  step: string;
  title: string;
  description: string;
  image: number;
}

const INTRO_SLIDES: IntroSlide[] = [
  {
    id: 'explore',
    step: '01',
    title: 'Bridal & Silk Blouses',
    description: 'Hand-embroidered Maggam, Aari & Zardosi designs tailored in Visakhapatnam.',
    image: require('../../../assets/carousel/carousel4.jpg'),
  },
  {
    id: 'studio',
    step: '02',
    title: 'Design It Your Way',
    description: 'Pick necklines, back cuts, sleeves & piping with a live front-and-back preview.',
    image: require('../../../assets/carousel/carousel2.jpg'),
  },
  {
    id: 'track',
    step: '03',
    title: 'Track Every Stitch',
    description: 'Pay online or at our boutique and follow every workshop stage until delivery.',
    image: require('../../../assets/carousel/track_order.jpg'),
  },
];

type Props = NativeStackScreenProps<any, 'Onboarding'>;

export const OnboardingScreen: React.FC<Props> = ({ navigation }) => {
  const { colors: COLORS, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const { markOnboardingSeen } = useAuth();
  const listRef = useRef<any>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const enterFade = useRef(new Animated.Value(0)).current;
  const enterRise = useRef(new Animated.Value(12)).current;
  const ctaFade = useRef(new Animated.Value(0)).current;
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
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [enterFade, enterRise]);

  useEffect(() => {
    if (!isLast) return;
    ctaFade.setValue(0);
    Animated.timing(ctaFade, {
      toValue: 1,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [isLast, ctaFade]);

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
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
    listRef.current?.scrollToOffset({
      offset: nextIdx * SCREEN_WIDTH,
      animated: true,
    });
    setActiveIndex(nextIdx);
  };

  const handleSkip = () => {
    markOnboardingSeen();
    navigation.replace('Login');
  };

  // Smooth native-driver hairline progress bar across slides
  const segmentWidth = PROGRESS_TRACK_WIDTH / INTRO_SLIDES.length;
  const maxScroll = Math.max(1, (INTRO_SLIDES.length - 1) * SCREEN_WIDTH);
  const progressTranslateX = scrollX.interpolate({
    inputRange: [0, maxScroll],
    outputRange: [0, PROGRESS_TRACK_WIDTH - segmentWidth],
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
        {/* Simple Minimal Header */}
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.miniLogoWrap}>
              <Image
                source={require('../../../assets/splash-icon.png')}
                style={styles.miniLogo}
                contentFit="cover"
              />
            </View>
            <Text style={styles.brandText}>Ammaji Fashions</Text>
          </View>

          {!isLast ? (
            <TouchableOpacity onPress={handleSkip} hitSlop={10} activeOpacity={0.7}>
              <Text style={styles.skipText}>Skip</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Smooth Parallax Slides */}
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
            const imageShift = scrollX.interpolate({
              inputRange,
              outputRange: [-28, 0, 28],
              extrapolate: 'clamp',
            });
            const imageScale = scrollX.interpolate({
              inputRange,
              outputRange: [1.06, 1, 1.06],
              extrapolate: 'clamp',
            });
            const copyOpacity = scrollX.interpolate({
              inputRange,
              outputRange: [0.2, 1, 0.2],
              extrapolate: 'clamp',
            });
            const copyLift = scrollX.interpolate({
              inputRange,
              outputRange: [14, 0, 14],
              extrapolate: 'clamp',
            });

            return (
              <View style={[styles.slide, { width: SCREEN_WIDTH }]}>
                <View style={styles.imageCard}>
                  <Animated.View
                    style={[
                      StyleSheet.absoluteFill,
                      { transform: [{ translateX: imageShift }, { scale: imageScale }] },
                    ]}
                  >
                    <Image
                      source={item.image}
                      style={styles.image}
                      contentFit="cover"
                      transition={220}
                    />
                  </Animated.View>
                  <LinearGradient
                    colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.34)']}
                    locations={[0.6, 1]}
                    style={StyleSheet.absoluteFill}
                  />
                </View>

                <Animated.View
                  style={[
                    styles.copyBlock,
                    {
                      opacity: copyOpacity,
                      transform: [{ translateY: copyLift }],
                    },
                  ]}
                >
                  <Text style={styles.stepLabel}>
                    {item.step} — 0{INTRO_SLIDES.length}
                  </Text>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.desc}>{item.description}</Text>
                </Animated.View>
              </View>
            );
          }}
        />

        {/* Sleek Progress Track & Controls */}
        <View style={styles.footer}>
          <View style={styles.progressTrack}>
            <Animated.View
              style={[
                styles.progressThumb,
                {
                  width: segmentWidth,
                  transform: [{ translateX: progressTranslateX }],
                },
              ]}
            />
          </View>

          {isLast ? (
            <Animated.View style={[styles.finalRow, { opacity: ctaFade }]}>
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
              title="Next"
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
      paddingTop: 10,
      paddingBottom: 14,
    },
    brandRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
    },
    miniLogoWrap: {
      width: 28,
      height: 28,
      borderRadius: 14,
      overflow: 'hidden',
      backgroundColor: '#FFFFFF',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: COLORS.border,
    },
    miniLogo: {
      width: '100%',
      height: '100%',
    },
    brandText: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 14.5,
      color: COLORS.text,
      letterSpacing: 0.2,
    },
    skipText: {
      fontFamily: FONTS.sansMedium,
      fontSize: 14,
      color: COLORS.textMuted,
    },
    slide: {
      flex: 1,
      paddingHorizontal: SPACING.xl,
    },
    imageCard: {
      width: '100%',
      height: IMAGE_HEIGHT,
      borderRadius: RADIUS.xl + 4,
      overflow: 'hidden',
      backgroundColor: COLORS.surfaceElevated,
    },
    image: {
      width: '100%',
      height: '100%',
    },
    copyBlock: {
      paddingTop: 22,
      paddingHorizontal: 2,
    },
    stepLabel: {
      fontFamily: FONTS.sansMedium,
      fontSize: 11.5,
      color: COLORS.secondaryDark,
      letterSpacing: 1.6,
      marginBottom: 8,
    },
    title: {
      fontFamily: FONTS.sansBold,
      fontSize: 25,
      color: COLORS.text,
      lineHeight: 32,
    },
    desc: {
      fontFamily: FONTS.sans,
      fontSize: 14.5,
      color: COLORS.textMuted,
      lineHeight: 22,
      marginTop: 8,
    },
    footer: {
      paddingHorizontal: SPACING.xl,
      paddingBottom: 18,
      paddingTop: 10,
      gap: 18,
    },
    progressTrack: {
      width: PROGRESS_TRACK_WIDTH,
      height: 2.5,
      borderRadius: 2,
      backgroundColor: COLORS.border,
      overflow: 'hidden',
    },
    progressThumb: {
      height: '100%',
      borderRadius: 2,
      backgroundColor: COLORS.primary,
    },
    finalRow: {
      flexDirection: 'row',
      gap: 10,
    },
  });
