import { useTheme } from '../../context/ThemeContext';
import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { BlousePreviewSVG } from '../../components/BlousePreviewSVG';
import { PrimaryButton } from '../../components/PrimaryButton';
import {
  BACK_DESIGN_OPTIONS,
  COLOR_SWATCHES,
  FABRIC_SWATCHES,
  FRONT_NECK_OPTIONS,
  GOLD_PIPING_PRICE,
  LINING_OPTIONS,
  PADDING_PRICE,
  PIPING_OPTIONS,
  SLEEVE_OPTIONS,
  STUDIO_BASE_PRICE,
  StudioOption,
} from '../../constants/studioOptions';
import { formatINR } from '../../constants/config';
import {COLORS, FONTS, RADIUS, SPACING, ThemeColors} from '../../constants/theme';

type StudioTab = 'FRONT' | 'BACK' | 'SLEEVES' | 'FABRIC';
const TABS: Array<{ k: StudioTab; label: string }> = [
  { k: 'FRONT', label: 'Front' },
  { k: 'BACK', label: 'Back' },
  { k: 'SLEEVES', label: 'Sleeves' },
  { k: 'FABRIC', label: 'Details' },
];

export const CustomStudioScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors: COLORS, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const { requireAuth } = useAuth();
  const [activeTab, setActiveTab] = useState<StudioTab>('FRONT');
  const [tabBarWidth, setTabBarWidth] = useState(0);
  const [frontNeck, setFrontNeck] = useState(FRONT_NECK_OPTIONS[0].name);
  const [backDesign, setBackDesign] = useState(BACK_DESIGN_OPTIONS[0].name);
  const [sleeveStyle, setSleeveStyle] = useState(SLEEVE_OPTIONS[0].name);
  const [fabricType, setFabricType] = useState(FABRIC_SWATCHES[0].id);
  const [padding, setPadding] = useState(true);
  const [lining, setLining] = useState(LINING_OPTIONS[0]);
  const [piping, setPiping] = useState(PIPING_OPTIONS[0]);
  const [previewView, setPreviewView] = useState<'front' | 'back'>('front');
  const [previewColor, setPreviewColor] = useState('Bridal Crimson');

  const indicatorX = useRef(new Animated.Value(0)).current;
  const priceScale = useRef(new Animated.Value(1)).current;

  const getPrice = (list: StudioOption[], name: string) =>
    list.find((o) => o.name === name)?.price ?? 0;

  const totalEstimate = useMemo(() => {
    const f = getPrice(FRONT_NECK_OPTIONS, frontNeck);
    const b = getPrice(BACK_DESIGN_OPTIONS, backDesign);
    const s = getPrice(SLEEVE_OPTIONS, sleeveStyle);
    const p = padding ? PADDING_PRICE : 0;
    const z = piping === 'Gold Zari Contrast Piping' ? GOLD_PIPING_PRICE : 0;
    return STUDIO_BASE_PRICE + f + b + s + p + z;
  }, [frontNeck, backDesign, sleeveStyle, padding, piping]);

  // Animate tab underline slide
  useEffect(() => {
    if (tabBarWidth <= 0) return;
    const idx = TABS.findIndex((t) => t.k === activeTab);
    Animated.spring(indicatorX, {
      toValue: (tabBarWidth / TABS.length) * idx,
      useNativeDriver: true,
      speed: 28,
      bounciness: 4,
    }).start();
  }, [activeTab, tabBarWidth, indicatorX]);

  // Subtle pop when price estimate changes
  useEffect(() => {
    priceScale.setValue(0.92);
    Animated.spring(priceScale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 35,
      bounciness: 8,
    }).start();
  }, [totalEstimate, priceScale]);

  const selectionSummary = `${frontNeck.split(' ')[0]} • ${backDesign.split(' ')[0]} Back • ${
    sleeveStyle.split(' ')[0]
  }${piping === 'Gold Zari Contrast Piping' ? ' • Gold Zari' : ''}`;

  const handleInspireMe = () => {
    const pick = <T,>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)];
    setFrontNeck(pick(FRONT_NECK_OPTIONS).name);
    setBackDesign(pick(BACK_DESIGN_OPTIONS).name);
    setSleeveStyle(pick(SLEEVE_OPTIONS).name);
    setFabricType(pick(FABRIC_SWATCHES).id);
    setPiping(pick(PIPING_OPTIONS));
    setPreviewColor(pick(COLOR_SWATCHES).name);
    setPadding(Math.random() > 0.3);
  };

  const handleResetStudio = () => {
    setFrontNeck(FRONT_NECK_OPTIONS[0].name);
    setBackDesign(BACK_DESIGN_OPTIONS[0].name);
    setSleeveStyle(SLEEVE_OPTIONS[0].name);
    setFabricType(FABRIC_SWATCHES[0].id);
    setPadding(true);
    setLining(LINING_OPTIONS[0]);
    setPiping(PIPING_OPTIONS[0]);
    setPreviewColor('Bridal Crimson');
  };

  const handleCheckout = () => {
    if (
      !requireAuth(
        'Sign in to place your order',
        'Sign in to book your custom blouse, save your fit & track stitching live.'
      )
    ) {
      return;
    }
    const summary = `${frontNeck} front, ${backDesign} back, ${sleeveStyle}. Fabric: ${fabricType} (${previewColor}). Lining: ${lining}${
      padding ? ', Padded Cups' : ''
    }, ${piping}.`;

    navigation.navigate('Checkout', {
      draft: {
        design: null,
        customDesignName: `Bespoke: ${frontNeck} & ${backDesign}`,
        customDesignDetails: summary,
        price: totalEstimate,
      },
    });
  };

  const renderOptions = (
    list: StudioOption[],
    selected: string,
    onSelect: (name: string) => void
  ) => (
    <View>
      {list.map((opt, idx) => {
        const active = selected === opt.name;
        return (
          <TouchableOpacity
            key={opt.name}
            activeOpacity={0.85}
            onPress={() => onSelect(opt.name)}
            style={[styles.optionRow, idx < list.length - 1 && styles.optionBorder]}
          >
            <View style={[styles.radio, active && styles.radioActive]}>
              {active ? <View style={styles.radioDot} /> : null}
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.optionName,
                  active && { color: COLORS.primary, fontFamily: FONTS.sansSemiBold },
                ]}
                numberOfLines={1}
              >
                {opt.name}
              </Text>
              <Text style={styles.optionDesc} numberOfLines={1}>
                {opt.desc}
              </Text>
            </View>
            <Text style={styles.optionPrice}>
              {opt.price > 0 ? `+${formatINR(opt.price)}` : 'Incl.'}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>MADE TO MEASURE</Text>
          <Text style={styles.title}>Custom Studio</Text>
        </View>
        <View style={styles.studioActions}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => navigation.navigate('StyleGlossary')}
            style={styles.resetIconBtn}
            accessibilityLabel="Style Glossary"
            hitSlop={6}
          >
            <Ionicons name="book-outline" size={16} color={COLORS.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleInspireMe}
            style={styles.inspirePill}
            accessibilityLabel="Inspire me with a random blouse combination"
          >
            <Ionicons name="sparkles-outline" size={14} color={COLORS.primary} />
            <Text style={styles.inspireText}>Inspire me</Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleResetStudio}
            style={styles.resetIconBtn}
            accessibilityLabel="Reset selections"
            hitSlop={6}
          >
            <Ionicons name="refresh-outline" size={16} color={COLORS.textMuted} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <BlousePreviewSVG
          frontNeck={frontNeck}
          backDesign={backDesign}
          sleeveStyle={sleeveStyle}
          padding={padding}
          piping={piping}
          activeView={previewView}
          onViewChange={setPreviewView}
          selectedColor={previewColor}
          onColorChange={setPreviewColor}
        />

        {/* Animated Sliding Underline Tab Bar */}
        <View
          style={styles.tabBar}
          onLayout={(e) => setTabBarWidth(e.nativeEvent.layout.width)}
        >
          {TABS.map((tabItem) => {
            const active = activeTab === tabItem.k;
            return (
              <TouchableOpacity
                key={tabItem.k}
                onPress={() => {
                  setActiveTab(tabItem.k);
                  if (tabItem.k === 'FRONT') setPreviewView('front');
                  if (tabItem.k === 'BACK') setPreviewView('back');
                }}
                style={styles.tabItem}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tabItem.label}
                </Text>
              </TouchableOpacity>
            );
          })}
          {tabBarWidth > 0 ? (
            <Animated.View
              style={[
                styles.tabIndicator,
                {
                  width: tabBarWidth / TABS.length,
                  transform: [{ translateX: indicatorX }],
                },
              ]}
            />
          ) : null}
        </View>

        <View style={styles.panel}>
          {activeTab === 'FRONT'
            ? renderOptions(FRONT_NECK_OPTIONS, frontNeck, (name) => {
                setFrontNeck(name);
                setPreviewView('front');
              })
            : null}

          {activeTab === 'BACK'
            ? renderOptions(BACK_DESIGN_OPTIONS, backDesign, (name) => {
                setBackDesign(name);
                setPreviewView('back');
              })
            : null}

          {activeTab === 'SLEEVES'
            ? renderOptions(SLEEVE_OPTIONS, sleeveStyle, (name) => setSleeveStyle(name))
            : null}

          {activeTab === 'FABRIC' ? (
            <View style={{ gap: 16, paddingVertical: 10 }}>
              <View>
                <Text style={styles.label}>Fabric</Text>
                <View style={styles.pillWrap}>
                  {FABRIC_SWATCHES.map((fab) => {
                    const active = fabricType === fab.id;
                    return (
                      <TouchableOpacity
                        key={fab.id}
                        onPress={() => setFabricType(fab.id)}
                        style={[styles.miniPill, active && styles.miniPillActive]}
                      >
                        <Text style={[styles.miniPillText, active && { color: '#fff' }]}>
                          {fab.tag}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.switchRow}>
                <View>
                  <Text style={styles.switchTitle}>Padded Cups</Text>
                  <Text style={styles.switchSub}>+{formatINR(PADDING_PRICE)}</Text>
                </View>
                <Switch
                  value={padding}
                  onValueChange={setPadding}
                  trackColor={{
                    false: COLORS.border,
                    true: isDark ? COLORS.primaryFill : COLORS.primaryLight,
                  }}
                  thumbColor={
                    padding
                      ? isDark
                        ? COLORS.primaryLight
                        : COLORS.primary
                      : isDark
                      ? COLORS.textMuted
                      : '#FFFFFF'
                  }
                />
              </View>

              <View>
                <Text style={styles.label}>Piping</Text>
                <View style={styles.pillWrap}>
                  {PIPING_OPTIONS.map((p) => {
                    const active = piping === p;
                    return (
                      <TouchableOpacity
                        key={p}
                        onPress={() => setPiping(p)}
                        style={[styles.miniPill, active && styles.miniPillActive]}
                      >
                        <Text style={[styles.miniPillText, active && { color: '#fff' }]}>
                          {p === 'Gold Zari Contrast Piping'
                            ? `Gold Zari (+₹${GOLD_PIPING_PRICE})`
                            : 'Matching'}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View>
                <Text style={styles.label}>Lining</Text>
                <View style={styles.pillWrap}>
                  {LINING_OPTIONS.map((l) => {
                    const active = lining === l;
                    return (
                      <TouchableOpacity
                        key={l}
                        onPress={() => setLining(l)}
                        style={[styles.miniPill, active && styles.miniPillActive]}
                      >
                        <Text style={[styles.miniPillText, active && { color: '#fff' }]}>{l}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <Text style={styles.summaryLine} numberOfLines={1}>
          {selectionSummary}
        </Text>
        <View style={styles.bottomRow}>
          <View>
            <Animated.Text style={[styles.estPrice, { transform: [{ scale: priceScale }] }]}>
              {formatINR(totalEstimate)}
            </Animated.Text>
            <Text style={styles.estSub}>
              20% advance {formatINR(Math.round(totalEstimate * 0.2))}
            </Text>
          </View>
          <PrimaryButton
            title="Order Custom Fit"
            iconRight="arrow-forward"
            onPress={handleCheckout}
            size="md"
          />
        </View>
      </View>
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
  studioActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  inspirePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  inspireText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.primary,
  },
  resetIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    paddingHorizontal: SPACING.xl,
    paddingTop: 4,
    paddingBottom: 124,
    gap: 14,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
    position: 'relative',
  },
  tabItem: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
  },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    height: 2,
    backgroundColor: COLORS.primary,
  },
  tabText: { fontFamily: FONTS.sansMedium, fontSize: 13, color: COLORS.textLight },
  tabTextActive: { fontFamily: FONTS.sansSemiBold, color: COLORS.primary },
  panel: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
  },
  optionBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderLight,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: COLORS.primary },
  radioDot: { width: 9, height: 9, borderRadius: 4.5, backgroundColor: COLORS.primary },
  optionName: {
    fontFamily: FONTS.sansMedium,
    fontSize: 14,
    color: COLORS.text,
  },
  optionDesc: {
    fontFamily: FONTS.sans,
    fontSize: 11.5,
    color: COLORS.textLight,
    marginTop: 1,
  },
  optionPrice: { fontFamily: FONTS.sansSemiBold, fontSize: 12.5, color: COLORS.secondaryDark },
  label: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  pillWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  miniPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  miniPillActive: { backgroundColor: COLORS.primaryFill, borderColor: COLORS.primaryFill },
  miniPillText: { fontFamily: FONTS.sansMedium, fontSize: 12, color: COLORS.text },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.borderLight,
  },
  switchTitle: { fontFamily: FONTS.sansSemiBold, fontSize: 14, color: COLORS.text },
  switchSub: { fontFamily: FONTS.sans, fontSize: 12, color: COLORS.secondaryDark },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.xl,
    paddingTop: 8,
    paddingBottom: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    gap: 6,
  },
  summaryLine: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    color: COLORS.textLight,
    letterSpacing: 0.2,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  estPrice: { fontFamily: FONTS.serif, fontSize: 21, color: COLORS.primary },
  estSub: { fontFamily: FONTS.sans, fontSize: 11.5, color: COLORS.textMuted },
});
