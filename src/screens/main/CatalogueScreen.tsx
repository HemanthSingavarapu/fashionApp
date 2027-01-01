import { useTheme } from '../../context/ThemeContext';
import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  RefreshControl,
  Modal,
  Switch,
  Animated,
  PanResponder,
  TouchableWithoutFeedback,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { PRICE_FILTERS } from '../../constants/config';
import {COLORS, FONTS, RADIUS, SPACING, ThemeColors} from '../../constants/theme';
import { DesignCard } from '../../components/DesignCard';
import { SkeletonCard } from '../../components/SkeletonCard';
import { PrimaryButton } from '../../components/PrimaryButton';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const CatalogueScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors: COLORS, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const { requireAuth } = useAuth();
  const { categories, designs, wishlistIds, toggleWishlist, syncing, refreshCatalogue } =
    useStore();

  const [query, setQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState<number | 'ALL'>('ALL');
  const [priceKey, setPriceKey] = useState<string>('ALL');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'FEATURED' | 'LOW_HIGH' | 'HIGH_LOW'>('FEATURED');
  const [showFilters, setShowFilters] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [compareIds, setCompareIds] = useState<number[]>([]);

  const toggleCompareId = (id: number) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const sheetY = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (showFilters) sheetY.setValue(0);
  }, [showFilters, sheetY]);

  const sheetPan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) => gs.dy > 6 && Math.abs(gs.dy) > Math.abs(gs.dx),
      onPanResponderMove: (_, gs) => {
        if (gs.dy > 0) sheetY.setValue(gs.dy);
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dy > 80 || gs.vy > 0.8) {
          Animated.timing(sheetY, {
            toValue: 400,
            duration: 180,
            useNativeDriver: true,
          }).start(() => setShowFilters(false));
        } else {
          Animated.spring(sheetY, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 5,
          }).start();
        }
      },
    })
  ).current;

  const gridFade = useRef(new Animated.Value(1)).current;
  const gridRise = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    gridFade.setValue(0.35);
    gridRise.setValue(8);
    Animated.parallel([
      Animated.timing(gridFade, { toValue: 1, duration: 240, useNativeDriver: true }),
      Animated.timing(gridRise, { toValue: 0, duration: 240, useNativeDriver: true }),
    ]).start();
  }, [selectedCat, priceKey, featuredOnly, sortBy, gridFade, gridRise]);

  const activeFilterCount = (priceKey !== 'ALL' ? 1 : 0) + (featuredOnly ? 1 : 0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const priceRule = PRICE_FILTERS.find((p) => p.key === priceKey) || PRICE_FILTERS[0];

    const list = designs.filter((d) => {
      if (selectedCat !== 'ALL' && d.categoryId !== selectedCat) return false;
      if (featuredOnly && !d.featured) return false;
      if (d.price < priceRule.min || d.price > priceRule.max) return false;
      if (
        q &&
        !d.name.toLowerCase().includes(q) &&
        !(d.category?.name || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === 'LOW_HIGH') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'HIGH_LOW') return [...list].sort((a, b) => b.price - a.price);
    return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [designs, selectedCat, query, sortBy, priceKey, featuredOnly]);

  const resetFilters = () => {
    setPriceKey('ALL');
    setFeaturedOnly(false);
    setSelectedCat('ALL');
    setQuery('');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Sticky Header + Search + Category Filter Bar */}
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>ATELIER</Text>
          <Text style={styles.title}>Collection</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[styles.filterBtn, activeFilterCount > 0 && styles.filterBtnActive]}
            onPress={() => setShowFilters(true)}
          >
            <Ionicons
              name="options-outline"
              size={15}
              color={activeFilterCount > 0 ? '#FFFFFF' : COLORS.text}
            />
            <Text
              style={[
                styles.sortText,
                activeFilterCount > 0 && { color: '#FFFFFF' },
              ]}
            >
              Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.sortBtn}
            onPress={() =>
              setSortBy((prev) =>
                prev === 'FEATURED' ? 'LOW_HIGH' : prev === 'LOW_HIGH' ? 'HIGH_LOW' : 'FEATURED'
              )
            }
          >
            <Ionicons name="swap-vertical-outline" size={14} color={COLORS.text} />
            <Text style={styles.sortText}>
              {sortBy === 'FEATURED'
                ? 'Featured'
                : sortBy === 'LOW_HIGH'
                ? 'Low–High'
                : 'High–Low'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={17} color={COLORS.textLight} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search Maggam, Aari, Silk..."
          placeholderTextColor={COLORS.textLight}
          value={query}
          onChangeText={setQuery}
        />
        {query ? (
          <TouchableOpacity onPress={() => setQuery('')} hitSlop={8}>
            <Ionicons name="close-circle" size={17} color={COLORS.textLight} />
          </TouchableOpacity>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ maxHeight: 44 }}
        contentContainerStyle={styles.chipsRow}
      >
        <TouchableOpacity
          onPress={() => setSelectedCat('ALL')}
          style={[styles.chip, selectedCat === 'ALL' && styles.chipActive]}
        >
          <Text style={[styles.chipText, selectedCat === 'ALL' && styles.chipTextActive]}>
            All ({designs.length})
          </Text>
        </TouchableOpacity>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            onPress={() => setSelectedCat(cat.id)}
            style={[styles.chip, selectedCat === cat.id && styles.chipActive]}
          >
            <Text style={[styles.chipText, selectedCat === cat.id && styles.chipTextActive]}>
              {cat.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.resultBar}>
        <Text style={styles.resultText}>
          Showing {filtered.length} {filtered.length === 1 ? 'design' : 'designs'}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {filtered.length >= 2 ? (
            <TouchableOpacity
              onPress={() => {
                setCompareMode((v) => !v);
                setCompareIds([]);
              }}
              hitSlop={8}
              style={[styles.compareToggle, compareMode && styles.compareToggleActive]}
            >
              <Ionicons
                name="git-compare-outline"
                size={13}
                color={compareMode ? '#FFFFFF' : COLORS.primary}
              />
              <Text
                style={[
                  styles.compareToggleText,
                  compareMode && { color: '#FFFFFF' },
                ]}
              >
                {compareMode ? 'Done' : 'Compare'}
              </Text>
            </TouchableOpacity>
          ) : null}
          {activeFilterCount > 0 || selectedCat !== 'ALL' || query ? (
            <TouchableOpacity onPress={resetFilters} hitSlop={8}>
              <Text style={styles.clearLink}>Reset</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {priceKey !== 'ALL' || featuredOnly ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ maxHeight: 34, marginBottom: 4 }}
          contentContainerStyle={styles.activePillsRow}
        >
          {priceKey !== 'ALL' ? (
            <TouchableOpacity
              onPress={() => setPriceKey('ALL')}
              style={styles.activeFilterPill}
            >
              <Text style={styles.activeFilterPillText}>
                {(PRICE_FILTERS.find((p) => p.key === priceKey) || PRICE_FILTERS[0]).label}
              </Text>
              <Ionicons name="close" size={13} color={COLORS.primary} />
            </TouchableOpacity>
          ) : null}
          {featuredOnly ? (
            <TouchableOpacity
              onPress={() => setFeaturedOnly(false)}
              style={styles.activeFilterPill}
            >
              <Text style={styles.activeFilterPillText}>Featured only</Text>
              <Ionicons name="close" size={13} color={COLORS.primary} />
            </TouchableOpacity>
          ) : null}
        </ScrollView>
      ) : null}

      <Animated.View style={{ flex: 1, opacity: gridFade, transform: [{ translateY: gridRise }] }}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        contentContainerStyle={styles.list}
        columnWrapperStyle={{ gap: 12 }}
        refreshControl={
          <RefreshControl
            refreshing={syncing}
            onRefresh={() => refreshCatalogue(false)}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
        renderItem={({ item }) => {
          const pickedIdx = compareIds.indexOf(item.id);
          const isPicked = pickedIdx >= 0;
          return (
            <View style={{ width: (SCREEN_WIDTH - 52) / 2, marginBottom: 18, position: 'relative' }}>
              <DesignCard
                design={item}
                isWishlisted={wishlistIds.includes(item.id)}
                onPress={() => {
                  if (compareMode) {
                    toggleCompareId(item.id);
                    return;
                  }
                  navigation.navigate('DesignDetails', { design: item });
                }}
                onToggleWishlist={() => {
                  if (
                    !requireAuth(
                      'Sign in to save favorites',
                      'Save your favorite designs to your wishlist and access them across devices.'
                    )
                  ) {
                    return;
                  }
                  toggleWishlist(item);
                }}
                style={
                  isPicked
                    ? { borderWidth: 2, borderColor: COLORS.primary, borderRadius: RADIUS.md, padding: 2 }
                    : undefined
                }
              />
              {compareMode ? (
                <View
                  pointerEvents="none"
                  style={[
                    styles.comparePickBadge,
                    isPicked && { backgroundColor: COLORS.primaryFill, borderColor: COLORS.primaryFill },
                  ]}
                >
                  <Text style={styles.comparePickText}>{isPicked ? pickedIdx + 1 : '+'}</Text>
                </View>
              ) : null}
            </View>
          );
        }}
        ListEmptyComponent={
          syncing ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {[1, 2, 3, 4].map((k) => (
                <SkeletonCard key={k} style={{ width: (SCREEN_WIDTH - 52) / 2 }} />
              ))}
            </View>
          ) : (
            <View style={styles.empty}>
              <Ionicons name="search-outline" size={30} color={COLORS.border} />
              <Text style={styles.emptyTitle}>No designs match</Text>
              <Text style={styles.emptySub}>Try adjusting your search or price filter.</Text>
              <TouchableOpacity onPress={resetFilters} style={{ marginTop: 12 }}>
                <Text style={styles.clearLink}>Reset all filters</Text>
              </TouchableOpacity>
            </View>
          )
        }
      />
      </Animated.View>

      {/* Floating Compare Bar */}
      {compareMode ? (
        <View style={styles.compareBar}>
          <Text style={styles.compareBarText}>
            {compareIds.length === 0
              ? 'Tap 2 designs to compare'
              : compareIds.length === 1
              ? 'Pick 1 more design'
              : '2 designs selected'}
          </Text>
          <PrimaryButton
            title="Compare Now"
            size="sm"
            disabled={compareIds.length < 2}
            onPress={() => {
              const ids = [...compareIds];
              setCompareMode(false);
              setCompareIds([]);
              navigation.navigate('CompareDesigns', { designIds: ids });
            }}
          />
        </View>
      ) : null}

      {/* Price & Featured Filter Bottom Sheet */}
      <Modal
        visible={showFilters}
        transparent
        animationType="fade"
        onRequestClose={() => setShowFilters(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowFilters(false)}>
          <View style={styles.modalBackdrop}>
            <TouchableWithoutFeedback>
              <Animated.View
                style={[styles.sheet, { transform: [{ translateY: sheetY }] }]}
                {...sheetPan.panHandlers}
              >
                <View style={styles.handle} />
                <View style={styles.sheetHeader}>
                  <Text style={styles.sheetTitle}>Filter Collection</Text>
                  <TouchableOpacity onPress={() => setShowFilters(false)} hitSlop={8}>
                    <Ionicons name="close" size={22} color={COLORS.text} />
                  </TouchableOpacity>
                </View>

                <Text style={styles.sheetLabel}>PRICE RANGE</Text>
                <View style={styles.priceGrid}>
                  {PRICE_FILTERS.map((pf) => {
                    const active = priceKey === pf.key;
                    return (
                      <TouchableOpacity
                        key={pf.key}
                        onPress={() => setPriceKey(pf.key)}
                        style={[styles.priceChip, active && styles.priceChipActive]}
                      >
                        <Text style={[styles.priceChipText, active && { color: '#FFFFFF' }]}>
                          {pf.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.switchRow}>
                  <View>
                    <Text style={styles.switchTitle}>Featured designs only</Text>
                    <Text style={styles.switchSub}>Show atelier signature picks</Text>
                  </View>
                  <Switch
                    value={featuredOnly}
                    onValueChange={setFeaturedOnly}
                    trackColor={{
                      false: COLORS.border,
                      true: isDark ? COLORS.primaryFill : COLORS.primaryLight,
                    }}
                    thumbColor={
                      featuredOnly
                        ? isDark
                          ? COLORS.primaryLight
                          : COLORS.primary
                        : isDark
                        ? COLORS.textMuted
                        : '#FFFFFF'
                    }
                  />
                </View>

                <View style={styles.sheetActions}>
                  <PrimaryButton
                    title="Clear"
                    variant="outline"
                    onPress={() => {
                      setPriceKey('ALL');
                      setFeaturedOnly(false);
                    }}
                    style={{ flex: 0.4 }}
                  />
                  <PrimaryButton
                    title={`Show ${filtered.length} Designs`}
                    onPress={() => setShowFilters(false)}
                    style={{ flex: 0.6 }}
                  />
                </View>
              </Animated.View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: SPACING.xl,
    paddingTop: 14,
    paddingBottom: 12,
  },
  eyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    color: COLORS.secondaryDark,
    letterSpacing: 1.8,
  },
  title: { fontFamily: FONTS.serif, fontSize: 26, color: COLORS.text },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 2,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  filterBtnActive: {
    backgroundColor: COLORS.primaryFill,
    borderColor: COLORS.primaryFill,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  sortText: { fontFamily: FONTS.sansMedium, fontSize: 12, color: COLORS.text },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    marginHorizontal: SPACING.xl,
    marginBottom: 10,
    paddingHorizontal: 14,
    height: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 9,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONTS.sans,
    fontSize: 14,
    color: COLORS.text,
  },
  chipsRow: {
    paddingHorizontal: SPACING.xl,
    gap: 8,
    alignItems: 'center',
    paddingBottom: 6,
  },
  chip: {
    paddingHorizontal: 15,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primaryFill, borderColor: COLORS.primaryFill },
  chipText: { fontFamily: FONTS.sansMedium, fontSize: 12.5, color: COLORS.textMuted },
  chipTextActive: { color: '#FFFFFF', fontFamily: FONTS.sansSemiBold },
  resultBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingTop: 6,
    paddingBottom: 4,
  },
  resultText: { fontFamily: FONTS.sans, fontSize: 12, color: COLORS.textLight },
  clearLink: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.primary,
    textDecorationLine: 'underline',
  },
  compareToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primarySoft,
  },
  compareToggleActive: {
    backgroundColor: COLORS.primaryFill,
  },
  compareToggleText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: COLORS.primary,
  },
  comparePickBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(20, 12, 14, 0.72)',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  comparePickText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: '#FFFFFF',
  },
  compareBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingLeft: 18,
    paddingRight: 8,
    paddingVertical: 8,
    elevation: 5,
    shadowColor: '#1F1918',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
  },
  compareBarText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.text,
  },
  activePillsRow: {
    paddingHorizontal: SPACING.xl,
    gap: 8,
    alignItems: 'center',
  },
  activeFilterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  activeFilterPillText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: COLORS.primary,
  },
  list: { paddingHorizontal: SPACING.xl, paddingTop: 10, paddingBottom: 30 },
  empty: { alignItems: 'center', paddingVertical: 80 },
  emptyTitle: { fontFamily: FONTS.serifMedium, fontSize: 18, color: COLORS.text, marginTop: 10 },
  emptySub: { fontFamily: FONTS.sans, fontSize: 13, color: COLORS.textMuted, marginTop: 4 },
  modalBackdrop: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: SPACING.xl,
    paddingTop: 12,
    paddingBottom: 34,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sheetTitle: { fontFamily: FONTS.serifMedium, fontSize: 20, color: COLORS.text },
  sheetLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
    color: COLORS.textLight,
    letterSpacing: 1.4,
    marginBottom: 10,
  },
  priceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
  priceChip: {
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceWarm,
  },
  priceChipActive: { backgroundColor: COLORS.primaryFill, borderColor: COLORS.primaryFill },
  priceChipText: { fontFamily: FONTS.sansMedium, fontSize: 12.5, color: COLORS.text },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.border,
  },
  switchTitle: { fontFamily: FONTS.sansSemiBold, fontSize: 14, color: COLORS.text },
  switchSub: { fontFamily: FONTS.sans, fontSize: 12, color: COLORS.textMuted },
  sheetActions: { flexDirection: 'row', gap: 10, marginTop: 20 },
});
