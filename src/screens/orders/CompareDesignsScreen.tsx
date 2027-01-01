import { useTheme } from '../../context/ThemeContext';
import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  FlatList,
  Share,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { HeaderBar } from '../../components/HeaderBar';
import { PrimaryButton } from '../../components/PrimaryButton';
import { showAtelierPrompt } from '../../components/AtelierPrompt';
import { formatINR } from '../../constants/config';
import { COLORS, FONTS, RADIUS, SPACING, ThemeColors } from '../../constants/theme';
import { Design } from '../../types';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=700';

function safeImageUri(url?: string | null): string {
  const raw = url?.trim() || '';
  if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('data:image/')) {
    return raw;
  }
  return FALLBACK_IMAGE;
}

export const CompareDesignsScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const { colors: COLORS, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS, isDark), [COLORS, isDark]);

  const { designs } = useStore();
  const { requireAuth } = useAuth();

  const initialIds: number[] = route.params?.designIds || [];
  const defaultA = designs.find((d) => d.id === initialIds[0]) || designs[0] || null;
  const defaultB =
    designs.find((d) => d.id === initialIds[1] && d.id !== defaultA?.id) ||
    designs.find((d) => d.id !== defaultA?.id) ||
    null;

  const [idA, setIdA] = useState<number | null>(defaultA?.id ?? null);
  const [idB, setIdB] = useState<number | null>(defaultB?.id ?? null);
  const [pickingSlot, setPickingSlot] = useState<'A' | 'B' | null>(null);

  const designA = useMemo(() => designs.find((d) => d.id === idA) || null, [designs, idA]);
  const designB = useMemo(() => designs.find((d) => d.id === idB) || null, [designs, idB]);

  const estReadyLabel = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }, []);

  const advA = designA ? Math.round(designA.price * 0.2) : 0;
  const advB = designB ? Math.round(designB.price * 0.2) : 0;
  const diff = designA && designB ? Math.abs(designA.price - designB.price) : 0;
  const cheaperSlot: 'A' | 'B' | null =
    designA && designB && designA.price !== designB.price
      ? designA.price < designB.price
        ? 'A'
        : 'B'
      : null;

  const handleOrder = (design: Design) => {
    if (
      !requireAuth(
        'Sign in to place your order',
        'Sign in to book your blouse design and track stitching live.'
      )
    ) {
      return;
    }
    navigation.navigate('Checkout', {
      draft: {
        design,
        price: design.price,
      },
    });
  };

  const handleShareCompare = async () => {
    if (!designA || !designB) return;
    const text = [
      'Ammaji Fashions — Side-by-Side Comparison',
      '',
      `1) ${designA.name} (${designA.category?.name || 'Bespoke'}) — ${formatINR(designA.price)} (20% adv: ${formatINR(advA)})`,
      `2) ${designB.name} (${designB.category?.name || 'Bespoke'}) — ${formatINR(designB.price)} (20% adv: ${formatINR(advB)})`,
      diff > 0
        ? `Price difference: ${formatINR(diff)}`
        : 'Both designs are identically priced.',
      '',
      'Which one should I pick?',
    ].join('\n');

    try {
      await Share.share(
        { title: 'Compare Blouse Designs', message: text },
        { dialogTitle: 'Share Comparison' }
      );
    } catch {
      await Clipboard.setStringAsync(text).catch(() => {});
      showAtelierPrompt(
        'Copied to Clipboard',
        'Comparison summary was copied so you can paste it anywhere.'
      );
    }
  };

  if (!designA || !designB) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <HeaderBar title="Compare Designs" onBack={() => navigation.goBack()} />
        <View style={styles.empty}>
          <Ionicons name="git-compare-outline" size={34} color={COLORS.border} />
          <Text style={styles.emptyTitle}>Need at least 2 designs</Text>
          <Text style={styles.emptySub}>
            Once two or more designs are available, you can compare them side by side here.
          </Text>
          <PrimaryButton
            title="Browse Catalogue"
            onPress={() => navigation.navigate('MainTabs', { screen: 'Catalogue' })}
            style={{ marginTop: 18 }}
          />
        </View>
      </SafeAreaView>
    );
  }

  const rows: Array<{
    label: string;
    valA: string;
    valB: string;
    highlight?: 'A' | 'B' | null;
  }> = [
    {
      label: 'Total Price',
      valA: formatINR(designA.price),
      valB: formatINR(designB.price),
      highlight: cheaperSlot,
    },
    {
      label: '20% Advance',
      valA: formatINR(advA),
      valB: formatINR(advB),
    },
    {
      label: 'Balance Due',
      valA: formatINR(designA.price - advA),
      valB: formatINR(designB.price - advB),
    },
    {
      label: 'Category',
      valA: designA.category?.name || 'Bespoke',
      valB: designB.category?.name || 'Bespoke',
    },
    {
      label: 'Collection',
      valA: designA.featured ? 'Signature Pick' : 'Atelier Classic',
      valB: designB.featured ? 'Signature Pick' : 'Atelier Classic',
    },
    {
      label: 'Est. Ready',
      valA: estReadyLabel,
      valB: estReadyLabel,
    },
    {
      label: 'Lining',
      valA: 'Cotton incl.',
      valB: 'Cotton incl.',
    },
    {
      label: 'Alteration',
      valA: 'Free guarantee',
      valB: 'Free guarantee',
    },
  ];

  const renderColumnHeader = (design: Design, slot: 'A' | 'B') => {
    const isCheaper = cheaperSlot === slot;
    return (
      <View style={styles.colCard}>
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => navigation.navigate('DesignDetails', { design })}
          style={styles.imgWrap}
        >
          <Image
            source={{ uri: safeImageUri(design.imageUrl) }}
            style={styles.img}
            contentFit="cover"
            transition={220}
            cachePolicy="memory-disk"
          />
          {isCheaper ? (
            <View style={styles.bestValuePill}>
              <Text style={styles.bestValueText}>BEST VALUE</Text>
            </View>
          ) : null}
        </TouchableOpacity>
        <Text style={styles.designName} numberOfLines={2}>
          {design.name}
        </Text>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => setPickingSlot(slot)}
          style={styles.swapPill}
        >
          <Ionicons name="swap-horizontal-outline" size={13} color={COLORS.primary} />
          <Text style={styles.swapPillText}>Change</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar
        title="Compare Designs"
        subtitle={diff > 0 ? `${formatINR(diff)} price difference` : 'Same price'}
        onBack={() => navigation.goBack()}
        rightIcon="share-social-outline"
        onRightPress={handleShareCompare}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Side-by-Side Hero Cards */}
        <View style={styles.colsRow}>
          {renderColumnHeader(designA, 'A')}
          {renderColumnHeader(designB, 'B')}
        </View>

        {/* Side-by-Side Comparison Table */}
        <View style={styles.tableCard}>
          {rows.map((row, idx) => (
            <View
              key={row.label}
              style={[styles.tableRow, idx < rows.length - 1 && styles.tableBorder]}
            >
              <Text style={styles.rowLabel}>{row.label}</Text>
              <View style={styles.rowVals}>
                <Text
                  style={[
                    styles.valText,
                    row.highlight === 'A' && { color: COLORS.success, fontFamily: FONTS.sansBold },
                  ]}
                  numberOfLines={1}
                >
                  {row.valA}
                </Text>
                <View style={styles.valDivider} />
                <Text
                  style={[
                    styles.valText,
                    row.highlight === 'B' && { color: COLORS.success, fontFamily: FONTS.sansBold },
                  ]}
                  numberOfLines={1}
                >
                  {row.valB}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Side-by-Side Order Actions */}
        <View style={styles.ctaRow}>
          <PrimaryButton
            title={`Order #1 • ${formatINR(designA.price)}`}
            size="md"
            style={{ flex: 1 }}
            onPress={() => handleOrder(designA)}
          />
          <PrimaryButton
            title={`Order #2 • ${formatINR(designB.price)}`}
            variant="outline"
            size="md"
            style={{ flex: 1 }}
            onPress={() => handleOrder(designB)}
          />
        </View>
      </ScrollView>

      {/* Swap / Pick Design Modal */}
      <Modal
        visible={pickingSlot !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setPickingSlot(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.sheetCard}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>
                Pick Design {pickingSlot === 'A' ? '#1' : '#2'}
              </Text>
              <TouchableOpacity onPress={() => setPickingSlot(null)} hitSlop={8}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={designs}
              keyExtractor={(item) => String(item.id)}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const isSelected =
                  (pickingSlot === 'A' && item.id === idA) ||
                  (pickingSlot === 'B' && item.id === idB);
                const isOther =
                  (pickingSlot === 'A' && item.id === idB) ||
                  (pickingSlot === 'B' && item.id === idA);
                return (
                  <TouchableOpacity
                    activeOpacity={0.75}
                    disabled={isOther}
                    onPress={() => {
                      if (pickingSlot === 'A') setIdA(item.id);
                      else setIdB(item.id);
                      setPickingSlot(null);
                    }}
                    style={[
                      styles.pickerRow,
                      isSelected && styles.pickerRowSelected,
                      isOther && { opacity: 0.4 },
                    ]}
                  >
                    <Image
                      source={{ uri: safeImageUri(item.imageUrl) }}
                      style={styles.pickerThumb}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pickerName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.pickerMeta}>
                        {item.category?.name || 'Bespoke'} • {formatINR(item.price)}
                      </Text>
                    </View>
                    {isSelected ? (
                      <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
                    ) : isOther ? (
                      <Text style={styles.inCompareText}>In other slot</Text>
                    ) : null}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: COLORS.background },
    scroll: { padding: SPACING.lg, gap: 16, paddingBottom: 40 },
    colsRow: { flexDirection: 'row', gap: 12 },
    colCard: {
      flex: 1,
      backgroundColor: COLORS.surface,
      borderRadius: RADIUS.lg,
      padding: 10,
      borderWidth: 1,
      borderColor: COLORS.border,
      alignItems: 'center',
    },
    imgWrap: {
      width: '100%',
      aspectRatio: 0.85,
      borderRadius: RADIUS.md,
      overflow: 'hidden',
      backgroundColor: COLORS.surfaceElevated,
      position: 'relative',
    },
    img: { width: '100%', height: '100%' },
    bestValuePill: {
      position: 'absolute',
      top: 8,
      left: 8,
      backgroundColor: COLORS.successFill,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: RADIUS.pill,
    },
    bestValueText: {
      fontFamily: FONTS.sansBold,
      fontSize: 9,
      color: '#FFFFFF',
      letterSpacing: 0.7,
    },
    designName: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 13.5,
      color: COLORS.text,
      textAlign: 'center',
      marginTop: 10,
      minHeight: 36,
    },
    swapPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      marginTop: 6,
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: RADIUS.pill,
      backgroundColor: isDark ? COLORS.surfaceElevated : COLORS.surfaceWarm,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: COLORS.border,
    },
    swapPillText: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 11.5,
      color: COLORS.primary,
    },
    tableCard: {
      backgroundColor: COLORS.surface,
      borderRadius: RADIUS.lg,
      borderWidth: 1,
      borderColor: COLORS.border,
      overflow: 'hidden',
    },
    tableRow: {
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    tableBorder: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: COLORS.borderLight,
    },
    rowLabel: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 10,
      color: COLORS.textLight,
      textTransform: 'uppercase',
      letterSpacing: 1.1,
      textAlign: 'center',
      marginBottom: 6,
    },
    rowVals: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    valText: {
      flex: 1,
      fontFamily: FONTS.sansSemiBold,
      fontSize: 13.5,
      color: COLORS.text,
      textAlign: 'center',
    },
    valDivider: {
      width: StyleSheet.hairlineWidth,
      height: 16,
      backgroundColor: COLORS.border,
    },
    ctaRow: {
      flexDirection: 'row',
      gap: 10,
    },
    empty: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 28,
    },
    emptyTitle: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 19,
      color: COLORS.text,
      marginTop: 12,
    },
    emptySub: {
      fontFamily: FONTS.sans,
      fontSize: 13.5,
      color: COLORS.textMuted,
      textAlign: 'center',
      marginTop: 6,
      lineHeight: 20,
    },
    modalBackdrop: {
      flex: 1,
      backgroundColor: COLORS.overlay,
      justifyContent: 'flex-end',
    },
    sheetCard: {
      backgroundColor: COLORS.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      maxHeight: '78%',
      padding: 18,
      paddingBottom: 28,
    },
    sheetHead: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    sheetTitle: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 18,
      color: COLORS.text,
    },
    pickerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 10,
      paddingHorizontal: 8,
      borderRadius: RADIUS.md,
    },
    pickerRowSelected: {
      backgroundColor: COLORS.primarySoft,
    },
    pickerThumb: {
      width: 48,
      height: 58,
      borderRadius: RADIUS.sm,
      backgroundColor: COLORS.surfaceElevated,
    },
    pickerName: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 14,
      color: COLORS.text,
    },
    pickerMeta: {
      fontFamily: FONTS.sans,
      fontSize: 12,
      color: COLORS.textMuted,
      marginTop: 2,
    },
    inCompareText: {
      fontFamily: FONTS.sansMedium,
      fontSize: 11,
      color: COLORS.textLight,
    },
  });
