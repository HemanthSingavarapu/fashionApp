import { useTheme } from '../../context/ThemeContext';
import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { HeaderBar } from '../../components/HeaderBar';
import { PrimaryButton } from '../../components/PrimaryButton';
import { COLORS, FONTS, RADIUS, SPACING, ThemeColors } from '../../constants/theme';

type GlossaryGroup = 'ALL' | 'WORK' | 'NECK' | 'SLEEVE' | 'FIT';

interface GlossaryItem {
  term: string;
  group: Exclude<GlossaryGroup, 'ALL'>;
  tag: string;
  summary: string;
  bestFor: string;
}

const GLOSSARY_ITEMS: GlossaryItem[] = [
  {
    term: 'Maggam Work',
    group: 'WORK',
    tag: 'Embroidery',
    summary:
      'Traditional hand-embroidery done on a wooden frame (maggam) using beads, kundan, pearls, and zari threads for rich raised detail.',
    bestFor: 'Bridal muhurtham sarees, heavy Kanjeevaram silk',
  },
  {
    term: 'Aari Work',
    group: 'WORK',
    tag: 'Embroidery',
    summary:
      'Fine chain-stitch embroidery using a hooked needle. Lighter and more delicate than heavy Maggam, with crisp floral and temple motifs.',
    bestFor: 'Festive occasions, receptions & silk cotton sarees',
  },
  {
    term: 'Zardosi Work',
    group: 'WORK',
    tag: 'Embroidery',
    summary:
      'Royal metallic threadwork using gold or silver coils (dabka & nakshi) combined with sequins or stones for a grand shimmer.',
    bestFor: 'Wedding receptions, sangeet & velvet/silk blouses',
  },
  {
    term: 'Sweetheart Neck',
    group: 'NECK',
    tag: 'Neckline',
    summary:
      'Shaped like the top curve of a heart — gently dips at the center while framing the collarbone gracefully.',
    bestFor: 'Bridal silks, broad necklaces & choker sets',
  },
  {
    term: 'Boat Neck',
    group: 'NECK',
    tag: 'Neckline',
    summary:
      'Wide horizontal neckline that sits near the collarbone without dipping low. Neat, modern, and very comfortable.',
    bestFor: 'Kanjeevaram pattu, office wear & statement earrings',
  },
  {
    term: 'Pot / Keyhole Back',
    group: 'NECK',
    tag: 'Back Cut',
    summary:
      'Classic South Indian rounded pot opening or closed button-top with a decorative drop/keyhole cutout, often finished with tassels.',
    bestFor: 'Traditional weddings, temple borders & silk sarees',
  },
  {
    term: 'Elbow Sleeves',
    group: 'SLEEVE',
    tag: 'Sleeve',
    summary:
      'Ends right at or just above the elbow. Offers generous canvas space for Maggam or zari border work and suits almost all body types.',
    bestFor: 'Heavy embroidery borders & classic bridal looks',
  },
  {
    term: 'Puff Sleeves',
    group: 'SLEEVE',
    tag: 'Sleeve',
    summary:
      'Softly gathered pleats at the shoulder or cuff that add charming vintage volume. Pairs beautifully with short or elbow length.',
    bestFor: 'Pattu half-sarees, light silk & festive day events',
  },
  {
    term: 'Princess Cut',
    group: 'FIT',
    tag: 'Construction',
    summary:
      'Curved vertical seams running from armhole to waist instead of horizontal darts, creating a smooth, sculpted modern fit.',
    bestFor: 'Padded blouses, boat necks & crisp tailored silhouettes',
  },
  {
    term: 'Pre-Washed Cotton Lining',
    group: 'FIT',
    tag: 'Finish',
    summary:
      'Breathable cotton inner layer shrunk before cutting so your blouse does not tighten or warp after stitching and ironing.',
    bestFor: 'All silk, pattu & embroidered blouses (included standard)',
  },
];

const GROUPS: Array<{ key: GlossaryGroup; label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'WORK', label: 'Work' },
  { key: 'NECK', label: 'Necklines' },
  { key: 'SLEEVE', label: 'Sleeves' },
  { key: 'FIT', label: 'Fit & Lining' },
];

export const StyleGlossaryScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const [group, setGroup] = useState<GlossaryGroup>('ALL');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_ITEMS.filter((item) => {
      if (group !== 'ALL' && item.group !== group) return false;
      if (
        q &&
        !item.term.toLowerCase().includes(q) &&
        !item.summary.toLowerCase().includes(q) &&
        !item.bestFor.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [group, query]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar
        title="Style Glossary"
        subtitle="Simple guide to cuts, work & sleeves"
        onBack={() => navigation.goBack()}
      />

      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={17} color={COLORS.textLight} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search Maggam, Boat Neck, Puff..."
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
        {GROUPS.map((g) => {
          const active = group === g.key;
          return (
            <TouchableOpacity
              key={g.key}
              onPress={() => setGroup(g.key)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {g.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {filtered.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="book-outline" size={30} color={COLORS.border} />
            <Text style={styles.emptyText}>No styles match "{query}"</Text>
          </View>
        ) : (
          filtered.map((item) => (
            <View key={item.term} style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.term}>{item.term}</Text>
                <View style={styles.tagPill}>
                  <Text style={styles.tagText}>{item.tag}</Text>
                </View>
              </View>
              <Text style={styles.summary}>{item.summary}</Text>
              <View style={styles.bestForRow}>
                <Ionicons name="sparkles-outline" size={13} color={COLORS.secondaryDark} />
                <Text style={styles.bestForText}>Best for: {item.bestFor}</Text>
              </View>
            </View>
          ))
        )}

        <View style={styles.ctaBox}>
          <Text style={styles.ctaTitle}>Ready to try these cuts?</Text>
          <Text style={styles.ctaSub}>
            Preview necklines, sleeves, and gold zari piping live in Custom Studio.
          </Text>
          <PrimaryButton
            title="Open Custom Studio"
            iconRight="arrow-forward"
            onPress={() => navigation.navigate('MainTabs', { screen: 'Studio' })}
            style={{ marginTop: 12 }}
            fullWidth
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: COLORS.background },
    searchWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      marginHorizontal: SPACING.lg,
      marginTop: 12,
      marginBottom: 10,
      paddingHorizontal: 14,
      height: 44,
      borderRadius: RADIUS.md,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    searchInput: {
      flex: 1,
      fontFamily: FONTS.sans,
      fontSize: 13.5,
      color: COLORS.text,
    },
    chipsRow: {
      paddingHorizontal: SPACING.lg,
      gap: 8,
      alignItems: 'center',
    },
    chip: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: RADIUS.pill,
      borderWidth: 1,
      borderColor: COLORS.border,
      backgroundColor: 'transparent',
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
      fontFamily: FONTS.sansSemiBold,
      color: '#FFFFFF',
    },
    list: {
      padding: SPACING.lg,
      gap: 12,
      paddingBottom: 40,
    },
    card: {
      backgroundColor: COLORS.surface,
      borderRadius: RADIUS.md,
      padding: 15,
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    cardTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 10,
    },
    term: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 16,
      color: COLORS.text,
      flex: 1,
    },
    tagPill: {
      paddingHorizontal: 9,
      paddingVertical: 3,
      borderRadius: RADIUS.pill,
      backgroundColor: COLORS.primarySoft,
    },
    tagText: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 10.5,
      color: COLORS.primary,
    },
    summary: {
      fontFamily: FONTS.sans,
      fontSize: 13,
      color: COLORS.textMuted,
      lineHeight: 19,
      marginTop: 7,
    },
    bestForRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 10,
      paddingTop: 9,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: COLORS.borderLight,
    },
    bestForText: {
      fontFamily: FONTS.sansMedium,
      fontSize: 12,
      color: COLORS.secondaryDark,
      flex: 1,
    },
    empty: {
      alignItems: 'center',
      paddingVertical: 50,
      gap: 8,
    },
    emptyText: {
      fontFamily: FONTS.sansMedium,
      fontSize: 13.5,
      color: COLORS.textMuted,
    },
    ctaBox: {
      marginTop: 6,
      backgroundColor: COLORS.surfaceWarm,
      borderRadius: RADIUS.lg,
      padding: 18,
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    ctaTitle: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 16,
      color: COLORS.text,
    },
    ctaSub: {
      fontFamily: FONTS.sans,
      fontSize: 12.5,
      color: COLORS.textMuted,
      marginTop: 3,
      lineHeight: 18,
    },
  });
