import { useTheme } from '../../context/ThemeContext';
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  LayoutAnimation,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { HeaderBar } from '../../components/HeaderBar';
import { PrimaryButton } from '../../components/PrimaryButton';
import { HOME_FAQS } from '../../constants/fallbackData';
import { APP_CONFIG } from '../../constants/config';
import {COLORS, FONTS, RADIUS, SPACING, ThemeColors} from '../../constants/theme';
import { openWhatsApp } from '../../services/whatsapp';

export const HelpFaqScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (idx: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar
        title="Help & FAQs"
        subtitle="Common questions about stitching & delivery"
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>FREQUENTLY ASKED</Text>
        <View style={styles.list}>
          {HOME_FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <TouchableOpacity
                key={item.q}
                activeOpacity={0.8}
                onPress={() => toggle(idx)}
                style={[styles.item, idx < HOME_FAQS.length - 1 && styles.itemBorder]}
              >
                <View style={styles.qRow}>
                  <Text style={styles.qText}>{item.q}</Text>
                  <Ionicons
                    name={isOpen ? 'remove-outline' : 'add-outline'}
                    size={20}
                    color={COLORS.primary}
                  />
                </View>
                {isOpen ? <Text style={styles.aText}>{item.a}</Text> : null}
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.supportCard}>
          <Text style={styles.supportTitle}>Still have a question?</Text>
          <Text style={styles.supportSub}>
            Our Visakhapatnam atelier responds quickly on WhatsApp (+{APP_CONFIG.boutiquePhone}).
          </Text>
          <PrimaryButton
            title="Chat on WhatsApp"
            variant="whatsapp"
            icon="logo-whatsapp"
            onPress={() =>
              openWhatsApp('Namaste Ammaji Fashions! I have a question about my blouse order.')
            }
            fullWidth
            style={{ marginTop: 14 }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.xl, paddingBottom: 40 },
  eyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    color: COLORS.secondaryDark,
    letterSpacing: 1.8,
    marginBottom: 10,
  },
  list: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
  },
  item: { paddingVertical: 15 },
  itemBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderLight,
  },
  qRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  qText: {
    flex: 1,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 20,
  },
  aText: {
    fontFamily: FONTS.sans,
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 20,
    marginTop: 8,
  },
  supportCard: {
    marginTop: 24,
    padding: 18,
    backgroundColor: COLORS.surfaceWarm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  supportTitle: { fontFamily: FONTS.serifMedium, fontSize: 18, color: COLORS.text },
  supportSub: {
    fontFamily: FONTS.sans,
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 4,
    lineHeight: 19,
  },
});
