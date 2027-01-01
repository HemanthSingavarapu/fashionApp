import { useTheme } from '../../context/ThemeContext';
import React, { useRef, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Dimensions,
  Image,
  TouchableOpacity,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext';
import { PrimaryButton } from '../../components/PrimaryButton';
import {COLORS, FONTS, RADIUS, SHADOWS, SPACING, ThemeColors} from '../../constants/theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CARD_HEIGHT = Math.min(Math.round(SCREEN_HEIGHT * 0.5), 420);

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
      'Pay safely via UPI, download your invoice, and follow all 9 workshop stages live.',
    image: require('../../../assets/carousel/track_order.jpg'),
  },
];

type Props = NativeStackScreenProps<any, 'Onboarding'>;

export const OnboardingScreen: React.FC<Props> = ({ navigation }) => {
  const { colors: COLORS, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS, isDark), [COLORS, isDark]);

  const { markOnboardingSeen } = useAuth();
  const flatListRef = useRef<FlatList<IntroSlide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const isLast = activeIndex === INTRO_SLIDES.length - 1;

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

      {/* Clean Top Bar */}
      <View style={styles.topRow}>
        <View style={styles.brandLockup}>
          <View style={styles.brandDot}>
            <Text style={styles.brandDotText}>AF</Text>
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

      <FlatList
        ref={flatListRef}
        data={INTRO_SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScrollEnd}
        getItemLayout={(_, index) => ({
          length: SCREEN_WIDTH,
          offset: SCREEN_WIDTH * index,
          index,
        })}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width: SCREEN_WIDTH }]}>
            <View style={[styles.imageCard, SHADOWS.md]}>
              <Image source={item.image} style={styles.image} resizeMode="cover" />
              <LinearGradient
                colors={['rgba(18, 10, 12, 0.0)', 'rgba(18, 10, 12, 0.62)']}
                locations={[0.48, 1]}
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

            <View style={styles.body}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.desc}>{item.description}</Text>
            </View>
          </View>
        )}
      />

      <View style={styles.bottomBar}>
        <View style={styles.dotsRow}>
          {INTRO_SLIDES.map((s, idx) => (
            <View
              key={s.id}
              style={[styles.dot, idx === activeIndex && styles.dotActive]}
            />
          ))}
        </View>

        {isLast ? (
          <View style={styles.finalBtns}>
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
          </View>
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
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors, isDark: boolean) => StyleSheet.create({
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
    gap: 8,
  },
  brandDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primaryFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandDotText: {
    fontFamily: FONTS.sansBold,
    fontSize: 10.5,
    color: '#FFFFFF',
    letterSpacing: 0.8,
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
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(20, 12, 14, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  stepPillText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  tagPill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(230, 212, 174, 0.92)',
  },
  tagPillText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
    color: '#1F1918',
  },
  body: {
    flex: 1,
    paddingTop: 22,
    paddingHorizontal: 2,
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
    gap: 6,
    marginBottom: 18,
  },
  dot: {
    width: 8,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.border,
  },
  dotActive: {
    width: 26,
    backgroundColor: COLORS.primaryFill,
  },
  finalBtns: {
    flexDirection: 'row',
    gap: 10,
  },
});
