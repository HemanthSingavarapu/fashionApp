import { useTheme } from '../../context/ThemeContext';
import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  Dimensions,
  Animated,
  PanResponder,
  KeyboardAvoidingView,
  Platform,
  Share,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import {COLORS, FONTS, RADIUS, SPACING, ThemeColors} from '../../constants/theme';
import { formatINR } from '../../constants/config';
import { PrimaryButton } from '../../components/PrimaryButton';
import { HeaderBar } from '../../components/HeaderBar';
import { DesignCard } from '../../components/DesignCard';
import { showAtelierPrompt } from '../../components/AtelierPrompt';
import { inquireDesignOnWhatsApp } from '../../services/whatsapp';
import { recordRecentlyViewed } from '../../services/recentlyViewed';
import { Design } from '../../types';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=900';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const HERO_HEIGHT = 400;

export const DesignDetailsScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const { colors: COLORS, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS, isDark), [COLORS, isDark]);

  const design: Design | undefined = route.params?.design;
  const insets = useSafeAreaInsets();
  const { requireAuth } = useAuth();
  const { designs, wishlistIds, toggleWishlist } = useStore();
  const [notes, setNotes] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);

  const scrollY = useRef(new Animated.Value(0)).current;
  const sharingRef = useRef(false);

  useEffect(() => {
    setImgFailed(false);
    if (design?.id) {
      recordRecentlyViewed(design.id).catch(() => {});
    }
  }, [design?.id, design?.imageUrl]);

  const handleShareDesign = async () => {
    if (!design || sharingRef.current) return;
    sharingRef.current = true;
    const cat = design.category?.name ? ` (${design.category.name})` : '';
    const rawUrl = design.imageUrl?.trim() || '';
    const shareUrl =
      rawUrl.startsWith('http://') || rawUrl.startsWith('https://') ? rawUrl : '';
    const text = [
      `Check out "${design.name}"${cat} on Ammaji Fashions`,
      `Price: ${formatINR(design.price)} (Book with 20% advance)`,
      shareUrl,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await Share.share(
        {
          title: design.name,
          message: text,
        },
        { dialogTitle: `Share ${design.name}` }
      );
    } catch {
      await Clipboard.setStringAsync(text).catch(() => {});
      showAtelierPrompt(
        'Copied to Clipboard',
        'Share menu could not open on this device, so the design details were copied for you to paste anywhere.'
      );
    } finally {
      setTimeout(() => {
        sharingRef.current = false;
      }, 350);
    }
  };

  const similarDesigns = useMemo(() => {
    if (!design) return [];
    const sameCat = designs.filter(
      (d) => d.id !== design.id && d.categoryId && d.categoryId === design.categoryId
    );
    const others = designs.filter(
      (d) => d.id !== design.id && (!d.categoryId || d.categoryId !== design.categoryId)
    );
    return [...sameCat, ...others].slice(0, 6);
  }, [design, designs]);

  // Pinch-to-zoom lightbox state
  const [showZoom, setShowZoom] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const baseScale = useRef(1);
  const lastPan = useRef({ x: 0, y: 0 });
  const initialDistance = useRef<number | null>(null);
  const startScale = useRef(1);
  const wasPinching = useRef(false);
  const lastTap = useRef(0);

  const clampPan = (x: number, y: number, scale: number) => {
    const maxX = Math.max(0, ((scale - 1) * SCREEN_WIDTH) / 2);
    const maxY = Math.max(0, ((scale - 1) * SCREEN_HEIGHT * 0.72) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  };

  const resetZoom = () => {
    baseScale.current = 1;
    lastPan.current = { x: 0, y: 0 };
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }),
      Animated.spring(translateX, { toValue: 0, useNativeDriver: true }),
      Animated.spring(translateY, { toValue: 0, useNativeDriver: true }),
    ]).start();
  };

  const getDistance = (touches: readonly { pageX: number; pageY: number }[]) => {
    const dx = touches[0].pageX - touches[1].pageX;
    const dy = touches[0].pageY - touches[1].pageY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        const touches = evt.nativeEvent.touches;
        if (touches.length === 2) {
          wasPinching.current = true;
          initialDistance.current = getDistance(touches);
          startScale.current = baseScale.current;
        } else if (touches.length === 1) {
          wasPinching.current = false;
          const now = Date.now();
          if (now - lastTap.current < 260) {
            if (baseScale.current > 1.1) {
              resetZoom();
            } else {
              baseScale.current = 2.2;
              Animated.spring(scaleAnim, { toValue: 2.2, useNativeDriver: true }).start();
            }
          }
          lastTap.current = now;
        }
      },
      onPanResponderMove: (evt, gestureState) => {
        const touches = evt.nativeEvent.touches;
        if (touches.length === 2) {
          wasPinching.current = true;
          const dist = getDistance(touches);
          if (initialDistance.current == null) {
            initialDistance.current = dist;
            startScale.current = baseScale.current;
            return;
          }
          const next = Math.max(
            1,
            Math.min(4, startScale.current * (dist / initialDistance.current))
          );
          baseScale.current = next;
          scaleAnim.setValue(next);
        } else if (touches.length === 1 && !wasPinching.current && baseScale.current > 1.05) {
          const clamped = clampPan(
            lastPan.current.x + gestureState.dx,
            lastPan.current.y + gestureState.dy,
            baseScale.current
          );
          translateX.setValue(clamped.x);
          translateY.setValue(clamped.y);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        initialDistance.current = null;
        if (baseScale.current <= 1.05) {
          resetZoom();
        } else if (!wasPinching.current) {
          const clamped = clampPan(
            lastPan.current.x + gestureState.dx,
            lastPan.current.y + gestureState.dy,
            baseScale.current
          );
          lastPan.current = clamped;
        } else {
          const clamped = clampPan(lastPan.current.x, lastPan.current.y, baseScale.current);
          lastPan.current = clamped;
          translateX.setValue(clamped.x);
          translateY.setValue(clamped.y);
        }
        wasPinching.current = false;
      },
      onPanResponderTerminate: () => {
        initialDistance.current = null;
        wasPinching.current = false;
      },
    })
  ).current;

  if (!design) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <HeaderBar title="Design" onBack={() => navigation.goBack()} />
        <View style={styles.missingWrap}>
          <Text style={styles.missingTitle}>Design unavailable</Text>
          <PrimaryButton
            title="Back to Catalogue"
            onPress={() => navigation.goBack()}
            style={{ marginTop: 14 }}
          />
        </View>
      </SafeAreaView>
    );
  }

  const isWishlisted = wishlistIds.includes(design.id);
  const advanceAmt = Math.round(design.price * 0.2);

  const rawUrl = design.imageUrl?.trim() || '';
  const isValidUri =
    rawUrl.startsWith('http://') ||
    rawUrl.startsWith('https://') ||
    rawUrl.startsWith('data:image/');
  const imageUri = !imgFailed && isValidUri ? rawUrl : FALLBACK_IMAGE;

  const stickyOpacity = scrollY.interpolate({
    inputRange: [HERO_HEIGHT - 120, HERO_HEIGHT - 56],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const heroTranslateY = scrollY.interpolate({
    inputRange: [-120, 0, HERO_HEIGHT],
    outputRange: [-30, 0, 72],
    extrapolate: 'clamp',
  });
  const heroScale = scrollY.interpolate({
    inputRange: [-140, 0],
    outputRange: [1.15, 1],
    extrapolate: 'clamp',
  });

  const handleProceedCheckout = () => {
    if (
      !requireAuth(
        'Sign in to place your order',
        'Choose your fit, schedule pickup & drop, and receive your invoice.'
      )
    ) {
      return;
    }
    navigation.navigate('Checkout', {
      draft: {
        design,
        customDesignDetails: notes.trim() || undefined,
        price: design.price,
      },
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Collapsing Sticky Header on Scroll */}
      <Animated.View
        pointerEvents="box-none"
        style={[
          styles.stickyHeader,
          { top: insets.top, opacity: stickyOpacity },
        ]}
      >
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.stickyIconBtn}
          hitSlop={8}
        >
          <Ionicons name="chevron-back" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.stickyTitle} numberOfLines={1}>
          {design.name}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <TouchableOpacity
            onPress={handleShareDesign}
            style={styles.stickyIconBtn}
            hitSlop={8}
            accessibilityLabel="Share design"
          >
            <Ionicons name="share-social-outline" size={18} color={COLORS.text} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              if (!requireAuth('Sign in to save favorites', 'Save designs to your wishlist.')) return;
              toggleWishlist(design);
            }}
            style={styles.stickyIconBtn}
            hitSlop={8}
          >
            <Ionicons
              name={isWishlisted ? 'heart' : 'heart-outline'}
              size={19}
              color={isWishlisted ? COLORS.primary : COLORS.text}
            />
          </TouchableOpacity>
        </View>
      </Animated.View>

      <KeyboardAvoidingView
        behavior="padding"
        style={{ flex: 1 }}
      >
        <Animated.ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: true }
          )}
          contentContainerStyle={{ paddingBottom: 100 + insets.bottom }}
        >
          <View style={styles.imageWrap}>
            <TouchableOpacity
              activeOpacity={0.95}
              onPress={() => {
                resetZoom();
                setShowZoom(true);
              }}
              style={StyleSheet.absoluteFill}
            >
              <Animated.View
                style={[
                  StyleSheet.absoluteFill,
                  { transform: [{ translateY: heroTranslateY }, { scale: heroScale }] },
                ]}
              >
                <Image
                  source={{ uri: imageUri }}
                  onError={() => setImgFailed(true)}
                  style={styles.image}
                  contentFit="cover"
                  transition={260}
                  cachePolicy="memory-disk"
                />
              </Animated.View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.overlayBtn, styles.backBtn]}
              onPress={() => navigation.goBack()}
              hitSlop={8}
            >
              <Ionicons name="chevron-back" size={20} color={COLORS.text} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.overlayBtn, styles.shareOverlayBtn]}
              hitSlop={8}
              onPress={handleShareDesign}
              accessibilityLabel="Share design"
            >
              <Ionicons name="share-social-outline" size={18} color={COLORS.text} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.overlayBtn, styles.heartBtn]}
              hitSlop={8}
              onPress={() => {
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
            >
              <Ionicons
                name={isWishlisted ? 'heart' : 'heart-outline'}
                size={19}
                color={isWishlisted ? COLORS.primary : COLORS.text}
              />
            </TouchableOpacity>

            <View pointerEvents="none" style={styles.zoomHint}>
              <Ionicons name="expand-outline" size={13} color={COLORS.text} />
              <Text style={styles.zoomHintText}>Tap to zoom</Text>
            </View>
          </View>

          <View style={styles.content}>
            {design.category?.name ? (
              <Text style={styles.catText}>{design.category.name}</Text>
            ) : null}

            <Text style={styles.title}>{design.name}</Text>

            <View style={styles.priceRow}>
              <Text style={styles.price}>{formatINR(design.price)}</Text>
              <Text style={styles.advText}>Book at {formatINR(advanceAmt)} (20% advance)</Text>
            </View>
            <Text style={styles.priceSub}>
              Custom stitching • Pre-washed cotton lining included
            </Text>

            {/* Transparent Price Breakdown (#30) */}
            {(() => {
              const total = Math.max(0, Math.round(design.price || 0));
              const liningFee = total >= 1200 ? 180 : 120;
              const finishingFee = total >= 1500 ? 120 : 80;
              const baseTailoring = Math.min(900, Math.max(400, total - liningFee - finishingFee));
              const workTier = Math.max(0, total - baseTailoring - liningFee - finishingFee);
              return (
                <View style={styles.breakdownCard}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setShowBreakdown((v) => !v)}
                    style={styles.breakdownHead}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="receipt-outline" size={14} color={COLORS.primary} />
                      <Text style={styles.breakdownHeadText}>View price breakdown</Text>
                    </View>
                    <Ionicons
                      name={showBreakdown ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={COLORS.textMuted}
                    />
                  </TouchableOpacity>
                  {showBreakdown ? (
                    <View style={styles.breakdownBody}>
                      <View style={styles.breakdownRow}>
                        <Text style={styles.breakdownK}>Base tailoring & pattern cut</Text>
                        <Text style={styles.breakdownV}>{formatINR(baseTailoring)}</Text>
                      </View>
                      {workTier > 0 ? (
                        <View style={styles.breakdownRow}>
                          <Text style={styles.breakdownK}>
                            {design.category?.name || 'Design'} work & embroidery
                          </Text>
                          <Text style={styles.breakdownV}>{formatINR(workTier)}</Text>
                        </View>
                      ) : null}
                      <View style={styles.breakdownRow}>
                        <Text style={styles.breakdownK}>Pre-washed cotton lining</Text>
                        <Text style={styles.breakdownV}>{formatINR(liningFee)}</Text>
                      </View>
                      <View style={styles.breakdownRow}>
                        <Text style={styles.breakdownK}>Piping & concealed finishing</Text>
                        <Text style={styles.breakdownV}>{formatINR(finishingFee)}</Text>
                      </View>
                      <View style={styles.breakdownRow}>
                        <Text style={styles.breakdownK}>Post-delivery alteration</Text>
                        <Text style={[styles.breakdownV, { color: COLORS.success }]}>Free</Text>
                      </View>
                      <View style={styles.breakdownDivider} />
                      <View style={styles.breakdownRow}>
                        <Text style={styles.breakdownTotalK}>Total estimate</Text>
                        <Text style={styles.breakdownTotalV}>{formatINR(total)}</Text>
                      </View>
                    </View>
                  ) : null}
                </View>
              );
            })()}

            <View style={styles.divider} />

            <Text style={styles.desc}>
              {design.description ||
                'Handcrafted to your exact measurements by our master tailors in Visakhapatnam. Finished with neat concealed piping and complimentary fitting adjustments.'}
            </Text>

            <View style={styles.specsRow}>
              {[
                { label: 'Fit', value: 'Custom / Sample' },
                { label: 'Turnaround', value: '4–6 Days' },
                { label: 'Transit', value: 'Pickup & Drop' },
                { label: 'Alteration', value: 'Complimentary' },
              ].map((item) => (
                <View key={item.label} style={styles.specItem}>
                  <Text style={styles.specLabel}>{item.label}</Text>
                  <Text style={styles.specValue}>{item.value}</Text>
                </View>
              ))}
            </View>

            <Text style={styles.notesLabel}>Tailoring notes (optional)</Text>
            <TextInput
              style={styles.notesInput}
              placeholder="Gold zari piping, deep back with tassels, elbow sleeves..."
              placeholderTextColor={COLORS.textLight}
              value={notes}
              onChangeText={setNotes}
              multiline
              maxLength={250}
            />

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => inquireDesignOnWhatsApp(design)}
              style={styles.waRow}
            >
              <Ionicons name="logo-whatsapp" size={18} color={COLORS.whatsapp} />
              <View style={{ flex: 1 }}>
                <Text style={styles.waTitle}>Questions about this design?</Text>
                <Text style={styles.waSub}>Chat with our stylist on WhatsApp</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textLight} />
            </TouchableOpacity>

            {similarDesigns.length > 0 ? (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() =>
                  navigation.navigate('CompareDesigns', {
                    designIds: [design.id, similarDesigns[0].id],
                  })
                }
                style={styles.waRow}
              >
                <Ionicons name="git-compare-outline" size={18} color={COLORS.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.waTitle}>Compare with similar design</Text>
                  <Text style={styles.waSub}>
                    View side-by-side against {similarDesigns[0].name}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={COLORS.textLight} />
              </TouchableOpacity>
            ) : null}

            {/* Similar Designs Rail */}
            {similarDesigns.length > 0 ? (
              <View style={styles.similarSection}>
                <Text style={styles.similarEyebrow}>YOU MAY ALSO LIKE</Text>
                <Text style={styles.similarTitle}>Similar designs</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 12, paddingTop: 12 }}
                >
                  {similarDesigns.map((sim) => (
                    <DesignCard
                      key={sim.id}
                      design={sim}
                      isWishlisted={wishlistIds.includes(sim.id)}
                      onPress={() => navigation.push('DesignDetails', { design: sim })}
                      onToggleWishlist={() => {
                        if (!requireAuth('Sign in to save favorites', 'Save designs to your wishlist.')) return;
                        toggleWishlist(sim);
                      }}
                      style={{ width: 152 }}
                    />
                  ))}
                </ScrollView>
              </View>
            ) : null}
          </View>
        </Animated.ScrollView>

        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View>
            <Text style={styles.barLabel}>TOTAL STITCHING</Text>
            <Text style={styles.barPrice}>{formatINR(design.price)}</Text>
          </View>
          <PrimaryButton
            title="Proceed to Checkout"
            iconRight="arrow-forward"
            onPress={handleProceedCheckout}
            size="md"
          />
        </View>
      </KeyboardAvoidingView>

      {/* Full-Screen Zoom Lightbox */}
      <Modal
        visible={showZoom}
        transparent
        animationType="fade"
        onRequestClose={() => setShowZoom(false)}
      >
        <View style={styles.zoomModalBg}>
          <SafeAreaView style={styles.zoomTopBar} edges={['top']}>
            <Text style={styles.zoomTitle} numberOfLines={1}>
              {design.name}
            </Text>
            <TouchableOpacity onPress={() => setShowZoom(false)} style={styles.zoomCloseBtn}>
              <Ionicons name="close" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </SafeAreaView>

          <View style={styles.zoomGestureArea} {...panResponder.panHandlers}>
            <Animated.View
              style={{
                width: SCREEN_WIDTH,
                height: SCREEN_HEIGHT * 0.78,
                transform: [{ translateX }, { translateY }, { scale: scaleAnim }],
              }}
            >
              <Image
                source={{ uri: imageUri }}
                style={{ width: '100%', height: '100%' }}
                contentFit="contain"
              />
            </Animated.View>
          </View>

          <SafeAreaView edges={['bottom']} style={styles.zoomHintFooter}>
            <Text style={styles.zoomFooterText}>Pinch or double-tap to zoom</Text>
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors, isDark: boolean) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  stickyHeader: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 52,
    zIndex: 20,
    backgroundColor: COLORS.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    gap: 12,
  },
  stickyIconBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickyTitle: {
    flex: 1,
    fontFamily: FONTS.serifMedium,
    fontSize: 16.5,
    color: COLORS.text,
    textAlign: 'center',
  },
  missingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  missingTitle: { fontFamily: FONTS.serifMedium, fontSize: 19, color: COLORS.text },
  imageWrap: {
    width: '100%',
    height: HERO_HEIGHT,
    backgroundColor: COLORS.surfaceElevated,
    position: 'relative',
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  overlayBtn: {
    position: 'absolute',
    top: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: isDark ? 'rgba(28, 21, 22, 0.84)' : 'rgba(255,255,255,0.92)',
    borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtn: { left: 16 },
  shareOverlayBtn: { right: 62 },
  heartBtn: { right: 16 },
  zoomHint: {
    position: 'absolute',
    bottom: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: isDark ? 'rgba(28, 21, 22, 0.84)' : 'rgba(255,255,255,0.9)',
    borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
    borderColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  zoomHintText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    color: COLORS.text,
  },
  content: {
    paddingHorizontal: SPACING.xl,
    paddingTop: 20,
    backgroundColor: COLORS.background,
  },
  catText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
    color: COLORS.secondaryDark,
    textTransform: 'uppercase',
    letterSpacing: 1.6,
    marginBottom: 6,
  },
  title: {
    fontFamily: FONTS.serif,
    fontSize: 25,
    color: COLORS.text,
    lineHeight: 31,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 12,
    marginTop: 8,
    flexWrap: 'wrap',
  },
  price: {
    fontFamily: FONTS.sansBold,
    fontSize: 22,
    color: COLORS.primary,
  },
  advText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.secondaryDark,
  },
  priceSub: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    color: COLORS.textLight,
    marginTop: 2,
  },
  breakdownCard: {
    marginTop: 12,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  breakdownHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  breakdownHeadText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.primary,
  },
  breakdownBody: {
    paddingHorizontal: 14,
    paddingBottom: 12,
    paddingTop: 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.borderLight,
    gap: 6,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  breakdownK: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    color: COLORS.textMuted,
  },
  breakdownV: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.text,
  },
  breakdownDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.border,
    marginVertical: 4,
  },
  breakdownTotalK: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.text,
  },
  breakdownTotalV: {
    fontFamily: FONTS.sansBold,
    fontSize: 14.5,
    color: COLORS.primary,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.border,
    marginVertical: 18,
  },
  desc: {
    fontFamily: FONTS.sans,
    fontSize: 14,
    color: COLORS.textMuted,
    lineHeight: 22,
  },
  specsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 18,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
    paddingVertical: 12,
    rowGap: 12,
  },
  specItem: { width: '50%' },
  specLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 10.5,
    color: COLORS.textLight,
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
  specValue: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.text,
    marginTop: 2,
  },
  notesLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.textMuted,
    marginTop: 20,
    marginBottom: 8,
  },
  notesInput: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    minHeight: 74,
    textAlignVertical: 'top',
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: COLORS.text,
  },
  waRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    marginTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },
  waTitle: { fontFamily: FONTS.sansSemiBold, fontSize: 13.5, color: COLORS.text },
  waSub: { fontFamily: FONTS.sans, fontSize: 12, color: COLORS.textMuted },
  similarSection: {
    marginTop: 26,
  },
  similarEyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    color: COLORS.secondaryDark,
    letterSpacing: 1.6,
  },
  similarTitle: {
    fontFamily: FONTS.serifMedium,
    fontSize: 20,
    color: COLORS.text,
    marginTop: 2,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.xl,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  barLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 10,
    color: COLORS.textLight,
    letterSpacing: 0.8,
  },
  barPrice: { fontFamily: FONTS.serif, fontSize: 21, color: COLORS.primary },
  zoomModalBg: {
    flex: 1,
    backgroundColor: 'rgba(18, 12, 12, 0.96)',
  },
  zoomTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    gap: 12,
  },
  zoomTitle: {
    fontFamily: FONTS.serifRegular,
    fontSize: 17,
    color: '#FFFFFF',
    flex: 1,
  },
  zoomCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomGestureArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  zoomHintFooter: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  zoomFooterText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: 'rgba(255,255,255,0.65)',
  },
});
