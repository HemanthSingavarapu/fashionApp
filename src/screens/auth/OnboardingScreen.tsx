import React, { useRef, useState, useEffect } from 'react';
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
import { Image, ImageContentPosition } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext';
import { FONTS, RADIUS, SPACING } from '../../constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PARALLAX_BLEED = 28;
const PROGRESS_TRACK_WIDTH = SCREEN_WIDTH - SPACING.xl * 2;

interface IntroSlide {
  id: string;
  step: string;
  title: string;
  subtitle: string;
  image: number;
  contentPosition: ImageContentPosition;
}

// Tailored focal positions so each 16:9 editorial photograph frames its main subject cleanly on portrait phones
const INTRO_SLIDES: IntroSlide[] = [
  {
    id: 'bridal',
    step: '01',
    title: 'Bridal & Silk\nBlouses',
    subtitle: 'Handcrafted Maggam, Aari & Zardosi work tailored in Visakhapatnam.',
    image: require('../../../assets/carousel/carousel4.jpg'),
    contentPosition: { left: '80%', top: '0%' },
  },
  {
    id: 'fit',
    step: '02',
    title: 'Tailored to\nYour Fit',
    subtitle: 'Customize necklines, back cuts, sleeves & piping with live previews.',
    image: require('../../../assets/carousel/carousel3.jpg'),
    contentPosition: { left: '74%', top: '12%' },
  },
  {
    id: 'track',
    step: '03',
    title: 'Tracked Until\nDelivery',
    subtitle: 'Pay online or at our boutique and follow every stitching stage live.',
    image: require('../../../assets/carousel/track_order.jpg'),
    contentPosition: { left: '61%', top: '50%' },
  },
];

type Props = NativeStackScreenProps<any, 'Onboarding'>;

export const OnboardingScreen: React.FC<Props> = ({ navigation }) => {
  const { markOnboardingSeen } = useAuth();
  const listRef = useRef<any>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const mountFade = useRef(new Animated.Value(0)).current;
  const copyRise = useRef(new Animated.Value(16)).current;
  const ctaFade = useRef(new Animated.Value(0)).current;
  const kenBurns = useRef(new Animated.Value(0)).current;
  const [activeIndex, setActiveIndex] = useState(0);

  const isLast = activeIndex === INTRO_SLIDES.length - 1;

  // Initial subtle entrance
  useEffect(() => {
    Animated.parallel([
      Animated.timing(mountFade, {
        toValue: 1,
        duration: 480,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(copyRise, {
        toValue: 0,
        duration: 520,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [mountFade, copyRise]);

  // Gentle breathing Ken Burns motion on hero photos
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(kenBurns, {
          toValue: 1,
          duration: 7500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(kenBurns, {
          toValue: 0,
          duration: 7500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [kenBurns]);

  // Smooth fade when switching to final Sign In / Create Account row
  useEffect(() => {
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

  const segmentWidth = PROGRESS_TRACK_WIDTH / INTRO_SLIDES.length;
  const maxScroll = Math.max(1, (INTRO_SLIDES.length - 1) * SCREEN_WIDTH);
  const progressTranslateX = scrollX.interpolate({
    inputRange: [0, maxScroll],
    outputRange: [0, PROGRESS_TRACK_WIDTH - segmentWidth],
    extrapolate: 'clamp',
  });

  const gentleZoom = kenBurns.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.055],
  });

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* Full-Screen Magazine Photo Slides */}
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
          const parallaxX = scrollX.interpolate({
            inputRange,
            outputRange: [-22, 0, 22],
            extrapolate: 'clamp',
          });
          const textOpacity = scrollX.interpolate({
            inputRange,
            outputRange: [0, 1, 0],
            extrapolate: 'clamp',
          });
          const textShiftY = scrollX.interpolate({
            inputRange,
            outputRange: [18, 0, 18],
            extrapolate: 'clamp',
          });

          return (
            <View style={styles.slide}>
              {/* Edge-to-edge bleed photo with parallax + subtle zoom */}
              <Animated.View
                style={[
                  styles.photoLayer,
                  {
                    transform: [
                      { translateX: parallaxX },
                      { scale: gentleZoom },
                    ],
                  },
                ]}
              >
                <Image
                  source={item.image}
                  style={styles.photo}
                  contentFit="cover"
                  contentPosition={item.contentPosition}
                  priority="high"
                  transition={200}
                />
              </Animated.View>

              {/* Editorial vignette: radiant center photo, crisp dark top & bottom */}
              <LinearGradient
                colors={[
                  'rgba(12,10,9,0.42)',
                  'rgba(12,10,9,0.0)',
                  'rgba(12,10,9,0.18)',
                  'rgba(12,10,9,0.88)',
                ]}
                locations={[0, 0.24, 0.54, 1]}
                style={StyleSheet.absoluteFill}
              />

              {/* Floating Editorial Text above footer */}
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.copyOverlay,
                  {
                    opacity: textOpacity,
                    transform: [{ translateY: textShiftY }],
                  },
                ]}
              >
                <Animated.View
                  style={{
                    opacity: mountFade,
                    transform: [{ translateY: copyRise }],
                  }}
                >
                  <Text style={styles.stepLabel}>
                    {item.step}  /  0{INTRO_SLIDES.length}
                  </Text>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.subtitle}>{item.subtitle}</Text>
                </Animated.View>
              </Animated.View>
            </View>
          );
        }}
      />

      {/* Minimal Floating Top Bar */}
      <SafeAreaView style={styles.topBarSafe} edges={['top']} pointerEvents="box-none">
        <Animated.View style={[styles.topBar, { opacity: mountFade }]}>
          <View style={styles.brandRow}>
            <View style={styles.logoCircle}>
              <Image
                source={require('../../../assets/splash-icon.png')}
                style={styles.logoImage}
                contentFit="cover"
              />
            </View>
            <Text style={styles.brandWordmark}>AMMAJI FASHIONS</Text>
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
        </Animated.View>
      </SafeAreaView>

      {/* Floating Bottom Progress & Pill Actions */}
      <SafeAreaView style={styles.bottomSafe} edges={['bottom']} pointerEvents="box-none">
        <Animated.View style={[styles.bottomBar, { opacity: mountFade }]}>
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

          <Animated.View style={{ opacity: ctaFade }}>
            {isLast ? (
              <View style={styles.finalRow}>
                <TouchableOpacity
                  activeOpacity={0.88}
                  onPress={() => goToAuth('Login')}
                  style={[styles.primaryPill, { flex: 1 }]}
                >
                  <Text style={styles.primaryPillText}>Sign In</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.82}
                  onPress={() => goToAuth('Register')}
                  style={[styles.glassPill, { flex: 1 }]}
                >
                  <Text style={styles.glassPillText}>Create Account</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={handleNext}
                style={styles.primaryPill}
              >
                <Text style={styles.primaryPillText}>Next</Text>
                <Ionicons name="arrow-forward" size={18} color="#1A1A1A" />
              </TouchableOpacity>
            )}
          </Animated.View>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#12100E',
  },
  slide: {
    width: SCREEN_WIDTH,
    height: '100%',
    overflow: 'hidden',
    backgroundColor: '#12100E',
  },
  photoLayer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: -PARALLAX_BLEED,
    width: SCREEN_WIDTH + PARALLAX_BLEED * 2,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  topBarSafe: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    paddingTop: 12,
    paddingBottom: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  brandWordmark: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: '#FFFFFF',
    letterSpacing: 2,
  },
  skipText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    letterSpacing: 0.2,
  },
  copyOverlay: {
    position: 'absolute',
    left: SPACING.xl,
    right: SPACING.xl,
    bottom: 138,
  },
  stepLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    color: 'rgba(255,255,255,0.72)',
    letterSpacing: 2.2,
    marginBottom: 10,
  },
  title: {
    fontFamily: FONTS.sansBold,
    fontSize: 34,
    lineHeight: 40,
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontFamily: FONTS.sans,
    fontSize: 14.5,
    lineHeight: 22,
    color: 'rgba(255,255,255,0.84)',
    marginTop: 10,
    maxWidth: 320,
  },
  bottomSafe: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  bottomBar: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: 20,
    paddingTop: 8,
    gap: 18,
  },
  progressTrack: {
    width: PROGRESS_TRACK_WIDTH,
    height: 2,
    borderRadius: 1,
    backgroundColor: 'rgba(255,255,255,0.28)',
    overflow: 'hidden',
  },
  progressThumb: {
    height: '100%',
    borderRadius: 1,
    backgroundColor: '#FFFFFF',
  },
  finalRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryPill: {
    height: 52,
    borderRadius: RADIUS.pill,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryPillText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    color: '#1A1A1A',
    letterSpacing: 0.2,
  },
  glassPill: {
    height: 52,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.52)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassPillText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
});
