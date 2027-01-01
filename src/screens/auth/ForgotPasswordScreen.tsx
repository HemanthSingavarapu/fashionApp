import { useTheme } from '../../context/ThemeContext';
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { showAtelierPrompt } from '../../components/AtelierPrompt';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { HeaderBar } from '../../components/HeaderBar';
import { PrimaryButton } from '../../components/PrimaryButton';
import {COLORS, FONTS, RADIUS, SPACING, ThemeColors} from '../../constants/theme';
import {
  sanitizeDigits,
  validateEmail,
  validatePhone,
  validateNewPassword,
} from '../../utils/validators';

type Props = NativeStackScreenProps<any, 'ForgotPassword'>;

export const ForgotPasswordScreen: React.FC<Props> = ({ navigation }) => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const { verifyForgotPassword, resetPassword } = useAuth();
  const [step, setStep] = useState<'VERIFY' | 'RESET'>('VERIFY');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [userName, setUserName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleVerify = async () => {
    setError('');
    const emailErr = validateEmail(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    const phoneErr = validatePhone(mobile);
    if (phoneErr) {
      setError(phoneErr);
      return;
    }
    setLoading(true);
    const res = await verifyForgotPassword(email.trim().toLowerCase(), sanitizeDigits(mobile, 10));
    setLoading(false);
    if (!res.success || !res.resetToken) {
      setError(res.error || 'Could not verify your identity.');
      return;
    }
    setResetToken(res.resetToken);
    setUserName(res.userName || 'Customer');
    setStep('RESET');
  };

  const handleReset = async () => {
    setError('');
    const pwErr = validateNewPassword(newPassword);
    if (pwErr) {
      setError(pwErr);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    const res = await resetPassword(resetToken, newPassword);
    setLoading(false);
    if (!res.success) {
      setError(res.error || 'Could not reset password.');
      return;
    }
    showAtelierPrompt('Password Updated', 'Please sign in with your new password.', [
      { text: 'Go to Sign In', onPress: () => navigation.replace('Login') },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar
        title="Reset Password"
        subtitle={step === 'VERIFY' ? 'Step 1 of 2 — Verify identity' : 'Step 2 of 2 — New password'}
        onBack={() =>
          step === 'RESET'
            ? setStep('VERIFY')
            : navigation.canGoBack()
            ? navigation.goBack()
            : navigation.replace('Login')
        }
      />
      <KeyboardAvoidingView
        behavior="padding"
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={18} color={COLORS.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {step === 'VERIFY' ? (
            <>
              <Text style={styles.title}>Verify your account</Text>
              <Text style={styles.sub}>
                Enter your registered email and mobile number to unlock password reset.
              </Text>

              <Text style={styles.label}>Registered email</Text>
              <TextInput
                style={styles.input}
                placeholder="name@example.com"
                placeholderTextColor={COLORS.textLight}
                value={email}
                onChangeText={(v) => {
                  setEmail(v.replace(/\s/g, ''));
                  if (error) setError('');
                }}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                maxLength={100}
              />

              <Text style={styles.label}>Registered mobile number</Text>
              <TextInput
                style={styles.input}
                placeholder="10-digit mobile number"
                placeholderTextColor={COLORS.textLight}
                value={mobile}
                onChangeText={(v) => {
                  setMobile(sanitizeDigits(v, 10));
                  if (error) setError('');
                }}
                keyboardType="number-pad"
                maxLength={10}
              />

              <PrimaryButton
                title="Verify Identity"
                onPress={handleVerify}
                loading={loading}
                size="lg"
                fullWidth
                style={{ marginTop: 26 }}
              />
            </>
          ) : (
            <>
              <Text style={styles.title}>Welcome back, {userName}</Text>
              <Text style={styles.sub}>Choose a strong new password for your account.</Text>

              <Text style={styles.label}>New password</Text>
              <View style={styles.pwWrap}>
                <TextInput
                  style={styles.pwInput}
                  placeholder="Min 8 chars, letter & number"
                  placeholderTextColor={COLORS.textLight}
                  value={newPassword}
                  onChangeText={(v) => {
                    setNewPassword(v);
                    if (error) setError('');
                  }}
                  secureTextEntry={!showNewPw}
                  maxLength={64}
                />
                <TouchableOpacity onPress={() => setShowNewPw((v) => !v)} hitSlop={8}>
                  <Ionicons
                    name={showNewPw ? 'eye-off-outline' : 'eye-outline'}
                    size={19}
                    color={COLORS.textLight}
                  />
                </TouchableOpacity>
              </View>

              <Text style={styles.label}>Confirm new password</Text>
              <View style={styles.pwWrap}>
                <TextInput
                  style={styles.pwInput}
                  placeholder="Re-enter new password"
                  placeholderTextColor={COLORS.textLight}
                  value={confirmPassword}
                  onChangeText={(v) => {
                    setConfirmPassword(v);
                    if (error) setError('');
                  }}
                  secureTextEntry={!showConfirmPw}
                  maxLength={64}
                />
                <TouchableOpacity onPress={() => setShowConfirmPw((v) => !v)} hitSlop={8}>
                  <Ionicons
                    name={showConfirmPw ? 'eye-off-outline' : 'eye-outline'}
                    size={19}
                    color={COLORS.textLight}
                  />
                </TouchableOpacity>
              </View>

              <PrimaryButton
                title="Save New Password"
                onPress={handleReset}
                loading={loading}
                size="lg"
                fullWidth
                style={{ marginTop: 26 }}
              />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.xxl, paddingBottom: 56 },
  title: {
    fontFamily: FONTS.serifMedium,
    fontSize: 24,
    color: COLORS.text,
  },
  sub: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: COLORS.textMuted,
    marginTop: 6,
    marginBottom: 18,
    lineHeight: 20,
  },
  label: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.textMuted,
    marginTop: 14,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 14,
    height: 48,
    fontFamily: FONTS.sans,
    fontSize: 14.5,
    color: COLORS.text,
  },
  pwWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 14,
    height: 48,
    gap: 8,
  },
  pwInput: {
    flex: 1,
    fontFamily: FONTS.sans,
    fontSize: 14.5,
    color: COLORS.text,
  },
  errorBox: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    backgroundColor: COLORS.errorSoft,
    borderRadius: RADIUS.sm,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.error,
    marginBottom: 10,
    alignItems: 'center',
  },
  errorText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.error,
    flex: 1,
  },
});
