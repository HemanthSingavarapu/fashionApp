import { useTheme } from '../../context/ThemeContext';
import React, { useMemo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Share,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useStore } from '../../context/StoreContext';
import { DesignCard } from '../../components/DesignCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { HeaderBar } from '../../components/HeaderBar';
import { showAtelierPrompt } from '../../components/AtelierPrompt';
import { formatINR } from '../../constants/config';
import { COLORS, FONTS, RADIUS, SPACING, ThemeColors } from '../../constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const WishlistScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const { designs, wishlistIds, toggleWishlist } = useStore();
  const saved = useMemo(
    () => designs.filter((d) => wishlistIds.includes(d.id)),
    [designs, wishlistIds]
  );
  const totalValue = useMemo(
    () => saved.reduce((sum, d) => sum + Number(d.price || 0), 0),
    [saved]
  );

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const riseAnim = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 320, useNativeDriver: true }),
      Animated.timing(riseAnim, { toValue: 0, duration: 320, useNativeDriver: true }),
    ]).start();
  }, [fadeAnim, riseAnim]);

  const handleShareShortlist = async () => {
    if (saved.length === 0) return;
    const lines = saved.map(
      (d, idx) => `${idx + 1}. ${d.name} — ${formatINR(d.price)}`
    );
    const text = `My Ammaji Fashions Wishlist:\n\n${lines.join('\n')}\n\nTotal estimate: ${formatINR(totalValue)}`;
    try {
      await Share.share(
        { title: 'Ammaji Fashions Wishlist', message: text },
        { dialogTitle: 'Share Wishlist' }
      );
    } catch {
      await Clipboard.setStringAsync(text).catch(() => {});
      showAtelierPrompt(
        'Copied to Clipboard',
        'Share menu could not open on this device, so your wishlist was copied for you to paste anywhere.'
      );
    }
  };

  const handleClearAll = () => {
    showAtelierPrompt(
      'Clear wishlist?',
      `Remove all ${saved.length} saved designs from your wishlist?`,
      [
        { text: 'Keep Saved', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: () => {
            saved.forEach((d) => toggleWishlist(d));
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar
        title="Wishlist"
        subtitle={`${saved.length} saved`}
        onBack={() => navigation.goBack()}
        rightLabel={saved.length > 0 ? 'Clear' : undefined}
        onRightPress={saved.length > 0 ? handleClearAll : undefined}
      />

      {saved.length > 0 ? (
        <View style={styles.summaryBar}>
          <View style={{ flex: 1 }}>
            <Text style={styles.summaryEyebrow}>SHORTLIST VALUE</Text>
            <Text style={styles.summaryAmt}>
              {formatINR(totalValue)}{' '}
              <Text style={styles.summaryCount}>• {saved.length} items</Text>
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {saved.length >= 2 ? (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() =>
                  navigation.navigate('CompareDesigns', {
                    designIds: [saved[0].id, saved[1].id],
                  })
                }
                style={styles.shareBtn}
              >
                <Ionicons name="git-compare-outline" size={14} color={COLORS.primary} />
                <Text style={styles.shareBtnText}>Compare</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleShareShortlist}
              style={styles.shareBtn}
            >
              <Ionicons name="share-social-outline" size={14} color={COLORS.primary} />
              <Text style={styles.shareBtnText}>Share</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      <Animated.View style={{ flex: 1, opacity: fadeAnim, transform: [{ translateY: riseAnim }] }}>
        <FlatList
          data={saved}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          contentContainerStyle={styles.list}
          columnWrapperStyle={{ gap: 12 }}
          renderItem={({ item }) => (
            <DesignCard
              design={item}
              isWishlisted
              onPress={() => navigation.navigate('DesignDetails', { design: item })}
              onToggleWishlist={() => toggleWishlist(item)}
              style={{ width: (SCREEN_WIDTH - 44) / 2, marginBottom: 16 }}
            />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="heart-outline" size={34} color={COLORS.border} />
              <Text style={styles.emptyTitle}>Your wishlist is empty</Text>
              <Text style={styles.emptySub}>
                Tap the heart on any Maggam, Aari, or silk design to save it for later.
              </Text>
              <PrimaryButton
                title="Explore Catalogue"
                onPress={() => navigation.navigate('MainTabs', { screen: 'Catalogue' })}
                style={{ marginTop: 20 }}
              />
            </View>
          }
        />
      </Animated.View>
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: SPACING.lg,
    marginTop: 12,
    marginBottom: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryEyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 9.5,
    color: COLORS.textLight,
    letterSpacing: 1.4,
  },
  summaryAmt: {
    fontFamily: FONTS.sansBold,
    fontSize: 17,
    color: COLORS.text,
    marginTop: 1,
  },
  summaryCount: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.textMuted,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  shareBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.primary,
  },
  list: { padding: SPACING.lg, flexGrow: 1 },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 90,
    paddingHorizontal: 32,
  },
  emptyTitle: { fontFamily: FONTS.serifMedium, fontSize: 21, color: COLORS.text, marginTop: 12 },
  emptySub: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
});
