import { useTheme } from '../../context/ThemeContext';
import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { showAtelierPrompt } from '../../components/AtelierPrompt';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { HeaderBar } from '../../components/HeaderBar';
import { MeasurementGuideSVG } from '../../components/MeasurementGuideSVG';
import { PrimaryButton } from '../../components/PrimaryButton';
import {COLORS, FONTS, RADIUS, SPACING, ThemeColors} from '../../constants/theme';
import { Measurement } from '../../types';
import { sanitizeDecimal, validateMeasurements } from '../../utils/validators';

export const MeasurementGuideScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const { requireAuth } = useAuth();
  const { savedMeasurement, saveMeasurements } = useStore();
  const [form, setForm] = useState<Measurement>({
    bust: savedMeasurement?.bust ?? '',
    waist: savedMeasurement?.waist ?? '',
    shoulder: savedMeasurement?.shoulder ?? '',
    blouseLength: savedMeasurement?.blouseLength ?? '',
    sleeveLength: savedMeasurement?.sleeveLength ?? '',
    armhole: savedMeasurement?.armhole ?? '',
    frontNeck: savedMeasurement?.frontNeck ?? '',
    backNeck: savedMeasurement?.backNeck ?? '',
    otherMeasurements: savedMeasurement?.otherMeasurements ?? '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!savedMeasurement) return;
    setForm((prev) => {
      const hasAnyInput = Object.values(prev).some((v) => String(v ?? '').trim().length > 0);
      if (hasAnyInput) return prev;
      return {
        bust: savedMeasurement.bust ?? '',
        waist: savedMeasurement.waist ?? '',
        shoulder: savedMeasurement.shoulder ?? '',
        blouseLength: savedMeasurement.blouseLength ?? '',
        sleeveLength: savedMeasurement.sleeveLength ?? '',
        armhole: savedMeasurement.armhole ?? '',
        frontNeck: savedMeasurement.frontNeck ?? '',
        backNeck: savedMeasurement.backNeck ?? '',
        otherMeasurements: savedMeasurement.otherMeasurements ?? '',
      };
    });
  }, [savedMeasurement]);

  const handleSave = async () => {
    if (
      !requireAuth(
        'Sign in to save measurements',
        'Your measurements stay saved in your account for one-tap checkout anytime.'
      )
    ) {
      return;
    }
    const measErr = validateMeasurements(form, true);
    if (measErr) {
      showAtelierPrompt('Check Measurements', measErr);
      return;
    }
    setSaving(true);
    const res = await saveMeasurements(form);
    setSaving(false);
    if (!res.success) {
      showAtelierPrompt('Save Failed', res.error || 'Could not save your measurements right now.');
      return;
    }
    showAtelierPrompt('Measurements Saved', 'You can load them in one tap during any checkout.');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar
        title="Measurement Guide"
        subtitle="Tape guide & saved fit profile"
        onBack={() => navigation.goBack()}
      />
      <KeyboardAvoidingView
        behavior="padding"
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <MeasurementGuideSVG />

          <View style={styles.card}>
            <Text style={styles.heading}>Save your measurements</Text>
            <Text style={styles.sub}>
              Prefer not to measure? Select “Send sample blouse” at checkout and our tailors will copy the exact fit.
            </Text>

            <View style={styles.grid}>
              {(
                [
                  ['bust', 'Bust (in)'],
                  ['waist', 'Waist (in)'],
                  ['shoulder', 'Shoulder (in)'],
                  ['blouseLength', 'Blouse Length (in)'],
                  ['sleeveLength', 'Sleeve Length (in)'],
                  ['armhole', 'Armhole (in)'],
                  ['frontNeck', 'Front Neck Depth'],
                  ['backNeck', 'Back Neck Depth'],
                ] as [keyof Measurement, string][]
              ).map(([key, label]) => (
                <View key={key} style={styles.field}>
                  <Text style={styles.label}>{label}</Text>
                  <TextInput
                    style={styles.input}
                    value={String(form[key] ?? '')}
                    onChangeText={(v) => setForm((p) => ({ ...p, [key]: sanitizeDecimal(v, 5) }))}
                    keyboardType="decimal-pad"
                    maxLength={5}
                    placeholder="0.0"
                    placeholderTextColor={COLORS.textLight}
                  />
                </View>
              ))}
            </View>

            <Text style={styles.label}>Extra fit notes</Text>
            <TextInput
              style={[styles.input, { height: 74, textAlignVertical: 'top', paddingTop: 10 }]}
              value={form.otherMeasurements ?? ''}
              onChangeText={(v) => setForm((p) => ({ ...p, otherMeasurements: v }))}
              placeholder="e.g. Prefer snug waist, slightly broad shoulder"
              placeholderTextColor={COLORS.textLight}
              multiline
              maxLength={250}
            />

            <PrimaryButton
              title="Save Measurements"
              icon="bookmark-outline"
              onPress={handleSave}
              loading={saving}
              fullWidth
              size="lg"
              style={{ marginTop: 20 }}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.lg, gap: 14, paddingBottom: 40 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  heading: { fontFamily: FONTS.serifMedium, fontSize: 19, color: COLORS.text },
  sub: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    color: COLORS.textMuted,
    marginTop: 4,
    marginBottom: 14,
    lineHeight: 18,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  field: { width: '48%' },
  label: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 5,
    marginTop: 8,
  },
  input: {
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    height: 44,
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.text,
  },
});
