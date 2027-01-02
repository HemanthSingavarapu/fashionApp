import { useTheme } from '../../context/ThemeContext';
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Pressable,
  TextInput,
  RefreshControl,
  Animated,
  KeyboardAvoidingView,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Polygon } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { formatStatusLabel } from '../../constants/config';
import {COLORS, FONTS, RADIUS, SHADOWS, SPACING, ThemeColors} from '../../constants/theme';
import { DesignCard } from '../../components/DesignCard';
import { SkeletonCard } from '../../components/SkeletonCard';
import { openWhatsApp } from '../../services/whatsapp';
import { clearRecentlyViewed, getRecentlyViewedIds } from '../../services/recentlyViewed';
import { BannerSlide } from '../../types';
import { sanitizeOrderId } from '../../utils/validators';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const BANNER_WIDTH = SCREEN_WIDTH - SPACING.xl * 2;
const HERO_HEIGHT = 196;

const MiniBlouseSilhouette: React.FC = () => (
  <Svg width={86} height={92} viewBox="60 95 280 180">
    <Polygon points="135,114 82,190 112,202 152,144" fill="rgba(255,255,255,0.14)" />
    <Polygon points="265,114 318,190 288,202 248,144" fill="rgba(255,255,255,0.14)" />
    <Path
      d="M 136 112 L 264 112 L 252 178 L 244 252 Q 200 262 156 252 L 148 178 Z"
      fill="rgba(255,255,255,0.16)"
      stroke="#E6D4AE"
      strokeWidth={3}
    />
    <Path
      d="M 155 112 C 172 138, 185 162, 200 172 C 215 162, 228 138, 245 112"
      fill="#1A1A1A"
      stroke="#E6D4AE"
      strokeWidth={3}
    />
  </Svg>
);

export const HomeScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors: COLORS, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS, isDark), [COLORS, isDark]);

  const { user, isGuest, requireAuth } = useAuth();
  const {
    banners,
    categories,
    designs,
    myOrders,
    wishlistIds,
    toggleWishlist,
    syncing,
    isLiveBackend,
    refreshCatalogue,
    refreshOrders,
    notificationsEnabled,
    notifPrefLoaded,
    dismissedPillKey,
    dismissActivePill,
  } = useStore();

  const activeOrder = useMemo(
    () =>
      myOrders.find(
        (o) => o.orderStatus !== 'DELIVERED' && o.orderStatus !== 'CANCELLED'
      ) || null,
    [myOrders]
  );

  const activePillKey = activeOrder
    ? `${activeOrder.orderNumber}:${activeOrder.orderStatus}`
    : null;
  const showActivePill = Boolean(
    notifPrefLoaded &&
      notificationsEnabled &&
      activeOrder &&
      activePillKey &&
      activePillKey !== dismissedPillKey
  );

  const [activeSlide, setActiveSlide] = useState(0);
  const carouselRef = useRef<any>(null);
  const mainScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const autoTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const greetFade = useRef(new Animated.Value(0)).current;
  const greetRise = useRef(new Animated.Value(10)).current;
  const lookbookFade = useRef(new Animated.Value(0)).current;
  const lookbookRise = useRef(new Animated.Value(12)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const backTopOpacity = useRef(new Animated.Value(0)).current;
  const backTopVisibleRef = useRef(false);
  const fabScale = useRef(new Animated.Value(1)).current;

  const [trackInput, setTrackInput] = useState('');
  const [selectedCatId, setSelectedCatId] = useState<number | 'ALL'>('ALL');
  const [recentIds, setRecentIds] = useState<number[]>([]);
  const [showBackTop, setShowBackTop] = useState(false);
  const [hour, setHour] = useState(() => new Date().getHours());
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getRecentlyViewedIds().then(setRecentIds).catch(() => {});
    }, [])
  );

  // Subtle entrance animation for greeting banner
  useEffect(() => {
    Animated.parallel([
      Animated.timing(greetFade, {
        toValue: 1,
        duration: 380,
        useNativeDriver: true,
      }),
      Animated.timing(greetRise, {
        toValue: 0,
        duration: 380,
        useNativeDriver: true,
      }),
    ]).start();
  }, [greetFade, greetRise]);

  // Smooth cross-fade when switching lookbook categories
  useEffect(() => {
    lookbookFade.setValue(0.35);
    lookbookRise.setValue(10);
    Animated.parallel([
      Animated.timing(lookbookFade, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }),
      Animated.timing(lookbookRise, {
        toValue: 0,
        duration: 280,
        useNativeDriver: true,
      }),
    ]).start();
  }, [selectedCatId, lookbookFade, lookbookRise]);

  // Gentle breathing pulse for active order status dot
  useEffect(() => {
    if (!showActivePill) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [showActivePill, pulseAnim]);

  useEffect(() => {
    const tick = setInterval(() => setHour(new Date().getHours()), 60000);
    return () => clearInterval(tick);
  }, []);

  const greetingMeta = useMemo(() => {
    if (hour >= 5 && hour < 12) {
      return isDark
        ? {
            eyebrow: 'MORNING EDIT',
            label: 'Good morning',
            sub: 'Ready to craft your bridal look today?',
            icon: 'sunny-outline' as const,
            colors: ['#1E1D1C', '#262422'] as const,
            titleColor: '#F2F1EE',
            subColor: 'rgba(242,241,238,0.68)',
            eyebrowColor: COLORS.secondaryLight,
            iconColor: COLORS.secondaryLight,
            iconBg: 'rgba(255,255,255,0.08)',
            borderColor: '#302D2A',
          }
        : {
            eyebrow: 'MORNING EDIT',
            label: 'Good morning',
            sub: 'Ready to craft your bridal look today?',
            icon: 'sunny-outline' as const,
            colors: ['#FBFBF9', '#F4F1EC'] as const,
            titleColor: '#1A1A1A',
            subColor: '#666460',
            eyebrowColor: '#6F6052',
            iconColor: '#6F6052',
            iconBg: 'rgba(111,96,82,0.08)',
            borderColor: '#E6E2DC',
          };
    }
    if (hour >= 12 && hour < 17) {
      return isDark
        ? {
            eyebrow: 'AFTERNOON EDIT',
            label: 'Good afternoon',
            sub: 'Explore hand-embroidered silk styles.',
            icon: 'partly-sunny-outline' as const,
            colors: ['#1D1C1B', '#252321'] as const,
            titleColor: '#F2F1EE',
            subColor: 'rgba(242,241,238,0.68)',
            eyebrowColor: COLORS.secondaryLight,
            iconColor: COLORS.secondaryLight,
            iconBg: 'rgba(255,255,255,0.08)',
            borderColor: '#302D2A',
          }
        : {
            eyebrow: 'AFTERNOON EDIT',
            label: 'Good afternoon',
            sub: 'Explore hand-embroidered silk styles.',
            icon: 'partly-sunny-outline' as const,
            colors: ['#F9F8F6', '#F1EFEA'] as const,
            titleColor: '#1A1A1A',
            subColor: '#666460',
            eyebrowColor: '#6F6052',
            iconColor: '#6F6052',
            iconBg: 'rgba(111,96,82,0.08)',
            borderColor: '#E6E2DC',
          };
    }
    if (hour >= 17 && hour < 21) {
      return isDark
        ? {
            eyebrow: 'EVENING EDIT',
            label: 'Good evening',
            sub: 'Unwind and browse custom blouse cuts.',
            icon: 'cloudy-night-outline' as const,
            colors: ['#1B1B1B', '#242322'] as const,
            titleColor: '#F2F1EE',
            subColor: 'rgba(242,241,238,0.68)',
            eyebrowColor: COLORS.secondaryLight,
            iconColor: COLORS.secondaryLight,
            iconBg: 'rgba(255,255,255,0.08)',
            borderColor: '#2E2D2B',
          }
        : {
            eyebrow: 'EVENING EDIT',
            label: 'Good evening',
            sub: 'Unwind and browse custom blouse cuts.',
            icon: 'cloudy-night-outline' as const,
            colors: ['#F7F6F4', '#EFECE7'] as const,
            titleColor: '#1A1A1A',
            subColor: '#666460',
            eyebrowColor: '#6F6052',
            iconColor: '#6F6052',
            iconBg: 'rgba(111,96,82,0.08)',
            borderColor: '#E4E0D9',
          };
    }
    return {
      eyebrow: 'LATE-NIGHT EDIT',
      label: 'Good night',
      sub: 'Save your favorite cuts to revisit anytime.',
      icon: 'moon-outline' as const,
      colors: ['#191919', '#232221'] as const,
      titleColor: '#F2F1EE',
      subColor: 'rgba(242,241,238,0.68)',
      eyebrowColor: COLORS.secondaryLight,
      iconColor: COLORS.secondaryLight,
      iconBg: 'rgba(255,255,255,0.08)',
      borderColor: '#2C2B29',
    };
  }, [hour, isDark, COLORS]);

  const displayFirstName = useMemo(() => {
    if (isGuest || !user?.name?.trim()) return '';
    return user.name.trim().split(/\s+/)[0];
  }, [isGuest, user?.name]);

  useEffect(() => {
    if (activeSlide >= banners.length && banners.length > 0) {
      setActiveSlide(0);
    }
  }, [banners.length, activeSlide]);

  const startAutoScroll = useCallback(() => {
    if (autoTimerRef.current) {
      clearInterval(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    if (banners.length <= 1) return;
    autoTimerRef.current = setInterval(() => {
      setActiveSlide((prev) => {
        const next = (prev + 1) % banners.length;
        try {
          carouselRef.current?.scrollToOffset({
            offset: next * SCREEN_WIDTH,
            animated: true,
          });
        } catch {
          // ignore before layout
        }
        return next;
      });
    }, 5500);
  }, [banners.length]);

  useEffect(() => {
    startAutoScroll();
    return () => {
      if (autoTimerRef.current) clearInterval(autoTimerRef.current);
    };
  }, [startAutoScroll]);

  const lookbook = useMemo(
    () =>
      designs
        .filter((d) => (selectedCatId === 'ALL' ? true : d.categoryId === selectedCatId))
        .slice(0, 4),
    [designs, selectedCatId]
  );

  const recentlyViewed = useMemo(() => {
    if (recentIds.length === 0 || designs.length === 0) return [];
    const byId = new Map(designs.map((d) => [d.id, d]));
    return recentIds.map((id) => byId.get(id)).filter((d): d is typeof designs[number] => Boolean(d));
  }, [recentIds, designs]);

  const estReadyLabel = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }, []);

  const handleMainScroll = (e: any) => {
    const y = e?.nativeEvent?.contentOffset?.y ?? 0;
    const shouldShow = y > 460;
    if (shouldShow !== backTopVisibleRef.current) {
      backTopVisibleRef.current = shouldShow;
      setShowBackTop(shouldShow);
      Animated.timing(backTopOpacity, {
        toValue: shouldShow ? 1 : 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  };

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refreshCatalogue(true), user ? refreshOrders(false) : Promise.resolve()]);
    setRefreshing(false);
  }, [refreshCatalogue, refreshOrders, user]);

  const handleTrack = () => {
    const clean = trackInput.trim().toUpperCase();
    navigation.navigate('TrackOrder', clean ? { orderNumber: clean } : undefined);
    setTrackInput('');
  };

  const handleBannerCta = (route: BannerSlide['ctaRoute']) => {
    if (route === 'Catalogue') navigation.navigate('Catalogue');
    else if (route === 'Studio') navigation.navigate('Studio');
    else navigation.navigate('TrackOrder');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Editorial Masthead */}
      <View style={styles.header}>
        <View style={styles.brandBlock}>
          <Text style={styles.brand}>Ammaji Fashions</Text>
          <Text style={styles.brandSub}>VISAKHAPATNAM ATELIER</Text>
        </View>
        <View style={styles.headerIcons}>
          <TouchableOpacity
            onPress={() => {
              if (
                !requireAuth(
                  'Sign in to view your wishlist',
                  'Save your favorite Maggam & silk styles to revisit anytime.'
                )
              ) {
                return;
              }
              navigation.navigate('Wishlist');
            }}
            style={styles.wishlistBtn}
            hitSlop={6}
            accessibilityLabel="Saved wishlist"
          >
            <Ionicons
              name={wishlistIds.length > 0 ? 'heart' : 'heart-outline'}
              size={17}
              color={wishlistIds.length > 0 ? COLORS.primary : COLORS.text}
            />
            {wishlistIds.length > 0 ? <View style={styles.heartDot} /> : null}
          </TouchableOpacity>
        </View>
      </View>

      {/* Quiet Offline Banner */}
      {!isLiveBackend ? (
        <View style={styles.offlineBanner}>
          <Ionicons name="cloud-offline-outline" size={13} color={COLORS.warning} />
          <Text style={styles.offlineText}>Showing cached collection — pull down to retry</Text>
        </View>
      ) : null}

      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <ScrollView
        ref={mainScrollRef}
        showsVerticalScrollIndicator={false}
        onScroll={handleMainScroll}
        scrollEventThrottle={32}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: showActivePill ? 196 : 148 },
        ]}
      >
        {/* Editorial Time-of-Day Greeting Card */}
        <Animated.View style={{ opacity: greetFade, transform: [{ translateY: greetRise }] }}>
        <LinearGradient
          colors={[...greetingMeta.colors]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.greetingStrip, { borderColor: greetingMeta.borderColor }]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.greetingEyebrow, { color: greetingMeta.eyebrowColor }]}>
              {greetingMeta.eyebrow}
            </Text>
            <Text
              style={[styles.greetingTitle, { color: greetingMeta.titleColor }]}
              numberOfLines={1}
            >
              {greetingMeta.label}
              {displayFirstName ? `, ${displayFirstName}` : ''}
            </Text>
            <Text
              style={[styles.greetingSub, { color: greetingMeta.subColor }]}
              numberOfLines={1}
            >
              {greetingMeta.sub}
            </Text>
          </View>
          <View
            style={[
              styles.greetingIconWrap,
              {
                backgroundColor: greetingMeta.iconBg,
                borderColor: greetingMeta.borderColor,
              },
            ]}
          >
            <Ionicons name={greetingMeta.icon} size={20} color={greetingMeta.iconColor} />
          </View>
        </LinearGradient>
        </Animated.View>

        {/* Full-Bleed Editorial Hero Carousel with Parallax */}
        <View style={styles.carouselWrap}>
          <Animated.FlatList
            ref={carouselRef}
            data={banners}
            keyExtractor={(item) => item.id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={Animated.event(
              [{ nativeEvent: { contentOffset: { x: scrollX } } }],
              { useNativeDriver: true }
            )}
            onScrollBeginDrag={() => {
              if (autoTimerRef.current) clearInterval(autoTimerRef.current);
            }}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
              setActiveSlide(Math.max(0, Math.min(idx, banners.length - 1)));
              startAutoScroll();
            }}
            renderItem={({ item, index }) => {
              const inputRange = [
                (index - 1) * SCREEN_WIDTH,
                index * SCREEN_WIDTH,
                (index + 1) * SCREEN_WIDTH,
              ];
              const translateX = scrollX.interpolate({
                inputRange,
                outputRange: [-28, 0, 28],
                extrapolate: 'clamp',
              });
              const scale = scrollX.interpolate({
                inputRange,
                outputRange: [1.06, 1, 1.06],
                extrapolate: 'clamp',
              });

              return (
                <View style={styles.bannerSlide}>
                  <TouchableOpacity
                    activeOpacity={0.95}
                    onPress={() => handleBannerCta(item.ctaRoute)}
                    style={styles.bannerCard}
                  >
                    <Animated.View
                      style={[
                        StyleSheet.absoluteFill,
                        { transform: [{ translateX }, { scale }] },
                      ]}
                    >
                      <Image
                        source={
                          item.localAsset
                            ? item.localAsset
                            : {
                                uri:
                                  item.imageUrl ||
                                  'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=900',
                              }
                        }
                        style={styles.bannerImage}
                        contentFit="cover"
                        transition={300}
                        cachePolicy="memory-disk"
                      />
                    </Animated.View>
                    <LinearGradient
                      colors={['rgba(20, 12, 12, 0.0)', 'rgba(20, 12, 12, 0.72)']}
                      locations={[0.25, 1]}
                      style={styles.bannerGrad}
                    >
                      <Text style={styles.bannerEyebrow}>{item.badge}</Text>
                      <Text style={styles.bannerTitle} numberOfLines={2}>
                        {item.title}
                      </Text>
                      <View style={styles.bannerCtaRow}>
                        <Text style={styles.bannerCtaText}>{item.ctaLabel}</Text>
                        <Ionicons name="arrow-forward" size={14} color={COLORS.secondaryLight} />
                      </View>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              );
            }}
          />

          {banners.length > 1 ? (
            <View style={styles.dots}>
              {banners.map((b, i) => (
                <View key={b.id} style={[styles.dot, i === activeSlide && styles.dotActive]} />
              ))}
            </View>
          ) : null}
        </View>

        {/* Minimal Quick Links Row */}
        <View style={styles.quickRow}>
          {[
            {
              key: 'studio',
              label: 'Studio',
              icon: 'cut-outline' as const,
              onPress: () => navigation.navigate('Studio'),
            },
            {
              key: 'designs',
              label: 'Catalogue',
              icon: 'grid-outline' as const,
              onPress: () => navigation.navigate('Catalogue'),
            },
            {
              key: 'fit',
              label: 'Fit Guide',
              icon: 'resize-outline' as const,
              onPress: () => navigation.navigate('MeasurementGuide'),
            },
            {
              key: 'orders',
              label: 'Orders',
              icon: 'bag-handle-outline' as const,
              onPress: () => {
                if (
                  !requireAuth(
                    'Sign in to view your orders',
                    'Track your active blouse bookings, stitching stages & invoices.'
                  )
                ) {
                  return;
                }
                navigation.navigate('MyOrders');
              },
            },
          ].map((item) => (
            <TouchableOpacity
              key={item.key}
              activeOpacity={0.75}
              onPress={item.onPress}
              style={styles.quickItem}
            >
              <View style={styles.quickIconBox}>
                <Ionicons name={item.icon} size={18} color={COLORS.primary} />
              </View>
              <Text style={styles.quickLabel} numberOfLines={1}>
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Curated Lookbook */}
        <View style={styles.sectionHead}>
          <View>
            <Text style={styles.sectionEyebrow}>COLLECTION</Text>
            <Text style={styles.sectionTitle}>Lookbook</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('Catalogue')} hitSlop={8}>
            <Text style={styles.seeAll}>View all</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          <TouchableOpacity
            onPress={() => setSelectedCatId('ALL')}
            style={[styles.chip, selectedCatId === 'ALL' && styles.chipActive]}
          >
            <Text style={[styles.chipText, selectedCatId === 'ALL' && styles.chipTextActive]}>
              All
            </Text>
          </TouchableOpacity>
          {categories.map((cat) => {
            const active = selectedCatId === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                onPress={() => setSelectedCatId(cat.id)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {syncing && designs.length === 0 ? (
          <View style={styles.grid}>
            {[1, 2, 3, 4].map((k) => (
              <SkeletonCard key={k} style={{ width: (SCREEN_WIDTH - 52) / 2 }} />
            ))}
          </View>
        ) : lookbook.length === 0 ? (
          <View style={styles.emptyLookbook}>
            <Text style={styles.emptyTitle}>No designs in this category yet</Text>
            <TouchableOpacity onPress={() => setSelectedCatId('ALL')}>
              <Text style={styles.emptyLink}>Show all designs</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <Animated.View
            style={[
              styles.grid,
              { opacity: lookbookFade, transform: [{ translateY: lookbookRise }] },
            ]}
          >
            {lookbook.map((design) => (
              <DesignCard
                key={design.id}
                design={design}
                isWishlisted={wishlistIds.includes(design.id)}
                onPress={() => navigation.navigate('DesignDetails', { design })}
                onToggleWishlist={() => {
                  if (
                    !requireAuth(
                      'Sign in to save favorites',
                      'Save your favorite designs to your wishlist and access them across devices.'
                    )
                  ) {
                    return;
                  }
                  toggleWishlist(design);
                }}
                style={{ width: (SCREEN_WIDTH - 52) / 2 }}
              />
            ))}
          </Animated.View>
        )}

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Catalogue')}
          style={styles.seeMoreBtn}
        >
          <Text style={styles.seeMoreText}>Browse full catalogue</Text>
          <Ionicons name="arrow-forward" size={15} color={COLORS.text} />
        </TouchableOpacity>

        {/* Recently Viewed Rail */}
        {recentlyViewed.length > 0 ? (
          <View style={styles.recentSection}>
            <View style={styles.recentHead}>
              <View>
                <Text style={styles.sectionEyebrow}>CONTINUE BROWSING</Text>
                <Text style={styles.recentTitle}>Recently Viewed</Text>
              </View>
              <TouchableOpacity
                hitSlop={8}
                onPress={async () => {
                  await clearRecentlyViewed();
                  setRecentIds([]);
                }}
              >
                <Text style={styles.recentClear}>Clear</Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.recentRow}
            >
              {recentlyViewed.map((design) => (
                <DesignCard
                  key={`recent-${design.id}`}
                  design={design}
                  isWishlisted={wishlistIds.includes(design.id)}
                  onPress={() => navigation.navigate('DesignDetails', { design })}
                  onToggleWishlist={() => {
                    if (
                      !requireAuth(
                        'Sign in to save favorites',
                        'Save your favorite designs to your wishlist and revisit them anytime.'
                      )
                    ) {
                      return;
                    }
                    toggleWishlist(design);
                  }}
                  style={{ width: 138 }}
                />
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* Editorial 3-Step Process Grid with Arrows */}
        <View style={styles.processSection}>
          <View style={styles.processHead}>
            <Text style={styles.sectionEyebrow}>THE PROCESS</Text>
            <View style={styles.estPill}>
              <Ionicons name="calendar-outline" size={11} color={COLORS.primary} />
              <Text style={styles.estPillText}>Est. ready {estReadyLabel}</Text>
            </View>
          </View>
          <View style={styles.processGrid}>
            {[
              {
                num: '01',
                icon: 'cut-outline' as const,
                title: 'Select or\ndesign',
                desc: 'Lookbook or\nCustom Studio',
              },
              {
                num: '02',
                icon: 'cube-outline' as const,
                title: 'Send saree\ncloth',
                desc: 'Pickup or\nsample blouse',
              },
              {
                num: '03',
                icon: 'checkmark-done-outline' as const,
                title: 'Tailored\ndelivery',
                desc: 'Ready in\n4–6 days',
              },
            ].map((step, i) => (
              <React.Fragment key={step.num}>
                <View style={styles.processCard}>
                  <Text style={styles.processNum}>{step.num}</Text>
                  <Ionicons
                    name={step.icon}
                    size={20}
                    color={COLORS.primary}
                    style={{ marginVertical: 6 }}
                  />
                  <Text style={styles.processTitle}>{step.title}</Text>
                  <Text style={styles.processDesc}>{step.desc}</Text>
                </View>
                {i < 2 ? (
                  <View style={styles.processArrow}>
                    <Ionicons name="arrow-forward" size={14} color={COLORS.secondaryDark} />
                  </View>
                ) : null}
              </React.Fragment>
            ))}
          </View>
        </View>

        {/* Split Editorial Custom Blouse Studio Card */}
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={() => navigation.navigate('Studio')}
          style={styles.studioCard}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.studioEyebrow}>MADE TO MEASURE</Text>
            <Text style={styles.studioTitle}>Custom Blouse Studio</Text>
            <View style={styles.studioRule} />
            <Text style={styles.studioSub}>
              Pair front cuts, back designs, sleeves, and zari piping with a live silhouette preview.
            </Text>
            <View style={styles.studioCtaRow}>
              <Text style={styles.studioCtaText}>Start designing</Text>
              <Ionicons name="arrow-forward" size={14} color={COLORS.secondaryLight} />
            </View>
          </View>
          <View style={styles.studioVisual}>
            <MiniBlouseSilhouette />
          </View>
        </TouchableOpacity>

        {/* Inline Order Tracker */}
        <View style={styles.trackSection}>
          <Text style={styles.sectionEyebrow}>ORDER STATUS</Text>
          <Text style={styles.trackTitle}>Track your blouse</Text>
          <View style={styles.trackBar}>
            <TextInput
              style={styles.trackInput}
              placeholder="Enter order ID (e.g. BL2026...)"
              placeholderTextColor={COLORS.textLight}
              value={trackInput}
              onChangeText={(v) => setTrackInput(sanitizeOrderId(v))}
              autoCapitalize="characters"
              maxLength={20}
              returnKeyType="search"
              onSubmitEditing={handleTrack}
            />
            <TouchableOpacity onPress={handleTrack} style={styles.trackBtn}>
              <Text style={styles.trackBtnText}>Track</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Clean Minimal Editorial Atelier Footer (centered to stay clear of FABs) */}
        <View style={styles.footer}>
          <View style={styles.footerRule} />
          <Text style={styles.footerBrand}>AMMAJI FASHIONS</Text>
          <Text style={styles.footerTagline}>Bespoke Bridal & Silk Atelier</Text>

          <View style={styles.footerLocationRow}>
            <Ionicons name="location-outline" size={13} color={COLORS.secondaryDark} />
            <Text style={styles.footerAddress}>Dwaraka Nagar, Visakhapatnam</Text>
          </View>

          <View style={styles.footerLinksRow}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => navigation.navigate('HelpFaq')}
              style={styles.footerChip}
            >
              <Ionicons name="help-circle-outline" size={13} color={COLORS.text} />
              <Text style={styles.footerChipText}>Help & FAQs</Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => navigation.navigate('MeasurementGuide')}
              style={styles.footerChip}
            >
              <Ionicons name="resize-outline" size={13} color={COLORS.text} />
              <Text style={styles.footerChipText}>Fit Guide</Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => navigation.navigate('StyleGlossary')}
              style={styles.footerChip}
            >
              <Ionicons name="book-outline" size={13} color={COLORS.text} />
              <Text style={styles.footerChipText}>Glossary</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.footerCopy}>Handcrafted with care in Visakhapatnam</Text>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>

      {/* Floating Active Order Bar */}
      {showActivePill && activeOrder && activePillKey ? (
        <View style={[styles.activeOrderPill, SHADOWS.md]}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() =>
              navigation.navigate('TrackOrder', { orderNumber: activeOrder.orderNumber })
            }
            style={styles.activePillBody}
          >
            <Animated.View style={[styles.pulseDot, { opacity: pulseAnim }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.activePillTitle} numberOfLines={1}>
                Order #{activeOrder.orderNumber}
              </Text>
              <Text style={styles.activePillSub} numberOfLines={1}>
                {formatStatusLabel(activeOrder.orderStatus)}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => dismissActivePill(activePillKey)}
            accessibilityLabel="Close active order banner"
            hitSlop={10}
            style={styles.activePillClose}
          >
            <Ionicons name="close" size={15} color={COLORS.textMuted} />
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Smooth Back-to-Top Circle Button above WhatsApp FAB */}
      {showBackTop ? (
        <Animated.View
          style={[
            styles.backTopWrap,
            {
              bottom: showActivePill ? 142 : 80,
              opacity: backTopOpacity,
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => mainScrollRef.current?.scrollTo({ y: 0, animated: true })}
            style={[styles.backTopBtn, SHADOWS.md]}
            accessibilityLabel="Scroll back to top"
          >
            <Ionicons name="arrow-up" size={20} color={COLORS.primary} />
          </TouchableOpacity>
        </Animated.View>
      ) : null}

      {/* Floating WhatsApp Atelier Button */}
      <Animated.View
        style={[
          styles.whatsappFabWrap,
          {
            bottom: showActivePill ? 78 : 16,
            transform: [{ scale: fabScale }],
          },
        ]}
      >
        <Pressable
          onPress={() =>
            openWhatsApp(
              'Namaste Ammaji Fashions! I would like to inquire about custom blouse stitching.'
            )
          }
          onPressIn={() =>
            Animated.spring(fabScale, {
              toValue: 0.92,
              useNativeDriver: true,
              speed: 45,
              bounciness: 3,
            }).start()
          }
          onPressOut={() =>
            Animated.spring(fabScale, {
              toValue: 1,
              useNativeDriver: true,
              speed: 40,
              bounciness: 5,
            }).start()
          }
          accessibilityLabel="Chat on WhatsApp"
          style={[styles.whatsappFab, SHADOWS.lg]}
        >
          <Ionicons name="logo-whatsapp" size={25} color="#FFFFFF" />
        </Pressable>
      </Animated.View>
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors, isDark: boolean) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    paddingTop: 10,
    paddingBottom: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  brandBlock: {
    gap: 1,
  },
  brand: {
    fontFamily: FONTS.serif,
    fontSize: 21,
    lineHeight: 24,
    color: COLORS.text,
    letterSpacing: 0.2,
  },
  brandSub: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 8.5,
    letterSpacing: 1.9,
    color: COLORS.secondaryDark,
  },
  greeting: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  greetingStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: SPACING.xl,
    marginTop: 14,
    marginBottom: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 14,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
  },
  greetingEyebrow: {
    fontFamily: FONTS.sansBold,
    fontSize: 9.5,
    letterSpacing: 1.8,
    marginBottom: 2,
  },
  greetingTitle: {
    fontFamily: FONTS.serifMedium,
    fontSize: 20,
    lineHeight: 25,
  },
  greetingSub: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    marginTop: 2,
  },
  greetingIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  wishlistBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: isDark ? COLORS.surfaceElevated : COLORS.surfaceWarm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartDot: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.warningSoft,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.secondaryBorder,
  },
  offlineText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.warning,
  },
  scroll: {
    paddingBottom: 152,
  },
  carouselWrap: {
    position: 'relative',
  },
  bannerSlide: {
    width: SCREEN_WIDTH,
    paddingHorizontal: SPACING.xl,
  },
  bannerCard: {
    width: BANNER_WIDTH,
    height: HERO_HEIGHT,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceElevated,
  },
  bannerImage: {
    width: BANNER_WIDTH,
    height: HERO_HEIGHT,
  },
  bannerGrad: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 18,
    paddingBottom: 16,
    justifyContent: 'flex-end',
  },
  bannerEyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 9.5,
    color: COLORS.secondaryLight,
    textTransform: 'uppercase',
    letterSpacing: 1.6,
    marginBottom: 4,
  },
  bannerTitle: {
    fontFamily: FONTS.serifMedium,
    fontSize: 19,
    color: '#FFFFFF',
    lineHeight: 24,
    maxWidth: '90%',
  },
  bannerCtaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  bannerCtaText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.secondaryLight,
    letterSpacing: 0.3,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
  },
  dot: {
    width: 10,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.border,
  },
  dotActive: {
    width: 24,
    backgroundColor: COLORS.primary,
  },
  quickRow: {
    flexDirection: 'row',
    marginHorizontal: SPACING.xl,
    marginTop: 18,
    marginBottom: 4,
    gap: 6,
  },
  quickItem: {
    flex: 1,
    alignItems: 'center',
    gap: 7,
  },
  quickIconBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: isDark ? COLORS.surfaceElevated : COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    color: COLORS.textMuted,
    letterSpacing: 0.2,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    marginTop: 28,
    marginBottom: 14,
  },
  sectionEyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    color: COLORS.secondaryDark,
    letterSpacing: 1.8,
    marginBottom: 2,
  },
  sectionTitle: {
    fontFamily: FONTS.serif,
    fontSize: 23,
    color: COLORS.text,
  },
  seeAll: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.primary,
    textDecorationLine: 'underline',
    marginBottom: 3,
  },
  chipsRow: {
    paddingHorizontal: SPACING.xl,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 15,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primaryFill,
    borderColor: COLORS.primaryFill,
  },
  chipText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.textMuted,
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontFamily: FONTS.sansSemiBold,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: SPACING.xl,
    gap: 12,
    marginTop: 18,
  },
  emptyLookbook: {
    alignItems: 'center',
    paddingVertical: 36,
    gap: 8,
  },
  emptyTitle: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13.5,
    color: COLORS.textMuted,
  },
  emptyLink: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.primary,
    textDecorationLine: 'underline',
  },
  seeMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: SPACING.xl,
    marginTop: 22,
    paddingVertical: 13,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  seeMoreText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.text,
    letterSpacing: 0.2,
  },
  studioCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: SPACING.xl,
    marginTop: 28,
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.xl,
    padding: 22,
  },
  studioVisual: {
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -4,
  },
  studioEyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    color: COLORS.secondaryLight,
    letterSpacing: 2,
  },
  studioTitle: {
    fontFamily: FONTS.serif,
    fontSize: 22,
    color: '#FFFFFF',
    marginTop: 5,
  },
  studioRule: {
    width: 34,
    height: 1.5,
    backgroundColor: COLORS.secondary,
    marginVertical: 10,
  },
  studioSub: {
    fontFamily: FONTS.sans,
    fontSize: 13,
    color: 'rgba(255,255,255,0.78)',
    lineHeight: 19,
  },
  studioCtaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
  },
  studioCtaText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.secondaryLight,
    letterSpacing: 0.3,
  },
  recentSection: {
    marginTop: 28,
  },
  recentHead: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    marginBottom: 12,
  },
  recentTitle: {
    fontFamily: FONTS.serifMedium,
    fontSize: 19,
    color: COLORS.text,
  },
  recentClear: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.textLight,
    textDecorationLine: 'underline',
    marginBottom: 2,
  },
  recentRow: {
    paddingHorizontal: SPACING.xl,
    gap: 12,
  },
  processSection: {
    marginHorizontal: SPACING.xl,
    marginTop: 30,
  },
  processHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  estPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  estPillText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
    color: COLORS.primary,
  },
  processGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  processCard: {
    flex: 1,
    backgroundColor: isDark ? COLORS.surface : COLORS.surfaceWarm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    paddingVertical: 16,
    paddingHorizontal: 8,
    alignItems: 'center',
    minHeight: 134,
  },
  processArrow: {
    width: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  processNum: {
    fontFamily: FONTS.sansBold,
    fontSize: 10,
    color: COLORS.secondaryDark,
    letterSpacing: 1.4,
  },
  processTitle: {
    fontFamily: FONTS.serifMedium,
    fontSize: 13,
    color: COLORS.text,
    textAlign: 'center',
    lineHeight: 17,
  },
  processDesc: {
    fontFamily: FONTS.sans,
    fontSize: 10.5,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 14,
  },
  trackSection: {
    marginHorizontal: SPACING.xl,
    marginTop: 26,
    paddingTop: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  trackTitle: {
    fontFamily: FONTS.serifMedium,
    fontSize: 19,
    color: COLORS.text,
    marginBottom: 12,
  },
  trackBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  trackInput: {
    flex: 1,
    height: 46,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 14,
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: COLORS.text,
  },
  trackBtn: {
    height: 46,
    backgroundColor: COLORS.primaryFill,
    paddingHorizontal: 22,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  footer: {
    alignItems: 'center',
    marginHorizontal: SPACING.xl,
    marginTop: 30,
    paddingTop: 22,
    paddingBottom: 18,
    paddingHorizontal: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  footerRule: {
    width: 28,
    height: 1.5,
    borderRadius: 1,
    backgroundColor: COLORS.secondary,
    marginBottom: 12,
  },
  footerBrand: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    letterSpacing: 2.4,
    color: COLORS.text,
  },
  footerTagline: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 3,
  },
  footerLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 10,
  },
  footerAddress: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.secondaryDark,
  },
  footerLinksRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
  },
  footerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: isDark ? COLORS.surfaceElevated : COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  footerChipText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.text,
  },
  footerCopy: {
    fontFamily: FONTS.sans,
    fontSize: 11,
    color: COLORS.textLight,
    marginTop: 16,
  },
  whatsappFabWrap: {
    position: 'absolute',
    right: 18,
    zIndex: 20,
  },
  whatsappFab: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.whatsapp,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: isDark ? 1.5 : 0,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  activeOrderPill: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    paddingVertical: 10,
    paddingLeft: 14,
    paddingRight: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  activePillBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.success,
  },
  activePillTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.text,
  },
  activePillSub: {
    fontFamily: FONTS.sans,
    fontSize: 11.5,
    color: COLORS.primary,
  },
  backTopWrap: {
    position: 'absolute',
    right: 22,
    zIndex: 19,
  },
  backTopBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activePillClose: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
