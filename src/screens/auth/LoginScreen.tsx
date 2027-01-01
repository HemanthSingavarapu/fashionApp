import { useTheme } from '../../context/ThemeContext';
import React, { useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext';
import { PrimaryButton } from '../../components/PrimaryButton';
import {COLORS, FONTS, RADIUS, SPACING, ThemeColors} from '../../constants/theme';
import { SessionDevice } from '../../types';
import { validateEmailOrPhone, validateLoginPassword } from '../../utils/validators';

type Props = NativeStackScreenProps<any, 'Login'>;

export const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const { colors: COLORS, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const { login, logoutNotice, clearLogoutNotice } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sessionDevices, setSessionDevices] = useState<SessionDevice[] | null>(null);
  const passwordInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const handleLogin = async (forceLogout = false) => {
    setError('');
    clearLogoutNotice();
    const idErr = validateEmailOrPhone(identifier);
    if (idErr) {
      setError(idErr);
      return;
    }
    const pwErr = validateLoginPassword(password);
    if (pwErr) {
      setError(pwErr);
      return;
    }
    setLoading(true);
    const res = await login(identifier.trim(), password, forceLogout);
    setLoading(false);

    if (res.success) {
      setSessionDevices(null);
      return;
    }
    if (res.sessionLimit) {
      setSessionDevices(res.activeDevices || []);
      setError(res.error || 'Maximum 2 devices already signed in.');
      return;
    }
    setError(res.error || 'Login failed. Please check your credentials.');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <KeyboardAvoidingView
        behavior="padding"
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Editorial Masthead */}
          <View style={styles.brandBlock}>
            <View style={styles.crestCircle}>
              <Text style={styles.crestText}>AF</Text>
            </View>
            <Text style={styles.brandEyebrow}>BESPOKE ATELIER</Text>
            <Text style={styles.brandName}>Ammaji Fashions</Text>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.heading}>Sign in</Text>
            <Text style={styles.subheading}>
              Access your saved measurements, custom designs, and live order status.
            </Text>

            {logoutNotice ? (
              <View style={styles.noticeBox}>
                <Ionicons name="information-circle-outline" size={18} color={COLORS.warning} />
                <Text style={styles.noticeText}>{logoutNotice}</Text>
              </View>
            ) : null}

            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={18} color={COLORS.error} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {sessionDevices ? (
              <View style={styles.sessionBox}>
                <Text style={styles.sessionTitle}>Active Devices (Limit: 2)</Text>
                {sessionDevices.map((d) => (
                  <Text key={d.id} style={styles.sessionDevice}>
                    • {d.deviceInfo}
                    {d.lastActive ? ` — ${d.lastActive}` : ''}
                  </Text>
                ))}
                <PrimaryButton
                  title="Sign Out Other Devices & Continue"
                  variant="secondary"
                  size="sm"
                  style={{ marginTop: 10 }}
                  onPress={() => handleLogin(true)}
                  loading={loading}
                />
              </View>
            ) : null}

            <Text style={styles.label}>Email or mobile number</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="person-outline" size={18} color={COLORS.textLight} />
              <TextInput
                style={styles.inputField}
                placeholder="name@example.com or 9848012345"
                placeholderTextColor={COLORS.textLight}
                value={identifier}
                onChangeText={(v) => {
                  setIdentifier(v);
                  if (error) setError('');
                }}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                returnKeyType="next"
                onSubmitEditing={() => passwordInputRef.current?.focus()}
                maxLength={100}
              />
            </View>

            <Text style={styles.label}>Password</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="lock-closed-outline" size={18} color={COLORS.textLight} />
              <TextInput
                ref={passwordInputRef}
                style={styles.inputField}
                placeholder="Enter your password"
                placeholderTextColor={COLORS.textLight}
                value={password}
                onChangeText={(v) => {
                  setPassword(v);
                  if (error) setError('');
                }}
                secureTextEntry={!showPassword}
                returnKeyType="go"
                onSubmitEditing={() => handleLogin(false)}
                maxLength={64}
              />
              <TouchableOpacity
                onPress={() => setShowPassword((v) => !v)}
                hitSlop={8}
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={19}
                  color={COLORS.textLight}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => navigation.navigate('ForgotPassword')}
              style={styles.forgotLink}
            >
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>

            <PrimaryButton
              title="Sign In"
              onPress={() => handleLogin(false)}
              loading={loading}
              size="lg"
              fullWidth
            />

            <View style={styles.registerRow}>
              <Text style={styles.registerMuted}>New to Ammaji Fashions? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                <Text style={styles.registerLink}>Create account</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
    paddingTop: 28,
    paddingBottom: 44,
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: 24,
  },
  crestCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primaryFill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  crestText: {
    fontFamily: FONTS.sansBold,
    fontSize: 22,
    color: '#FFFFFF',
    letterSpacing: 1.5,
  },
  brandEyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    color: COLORS.secondaryDark,
    letterSpacing: 2.4,
    marginBottom: 4,
  },
  brandName: {
    fontFamily: FONTS.serif,
    fontSize: 28,
    color: COLORS.text,
    letterSpacing: 0.2,
  },
  formCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 22,
  },
  heading: {
    fontFamily: FONTS.serifMedium,
    fontSize: 24,
    color: COLORS.text,
  },
  subheading: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: COLORS.textMuted,
    marginTop: 4,
    marginBottom: 20,
    lineHeight: 20,
  },
  noticeBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: COLORS.warningSoft,
    padding: 12,
    borderRadius: RADIUS.sm,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.warning,
    marginBottom: 14,
    alignItems: 'center',
  },
  noticeText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.warning,
    flex: 1,
    lineHeight: 18,
  },
  errorBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: COLORS.errorSoft,
    padding: 12,
    borderRadius: RADIUS.sm,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.error,
    marginBottom: 14,
    alignItems: 'center',
  },
  errorText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.error,
    flex: 1,
    lineHeight: 18,
  },
  sessionBox: {
    backgroundColor: COLORS.secondarySoft,
    padding: 14,
    borderRadius: RADIUS.md,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
  },
  sessionTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.secondaryDark,
    marginBottom: 4,
  },
  sessionDevice: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    color: COLORS.text,
    marginTop: 2,
  },
  label: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.textMuted,
    marginBottom: 6,
    marginTop: 12,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    height: 50,
    gap: 10,
  },
  inputField: {
    flex: 1,
    fontFamily: FONTS.sans,
    fontSize: 14.5,
    color: COLORS.text,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginTop: 10,
    marginBottom: 20,
  },
  forgotText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.primary,
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
  },
  registerMuted: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: COLORS.textMuted,
  },
  registerLink: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.primary,
  },
});
