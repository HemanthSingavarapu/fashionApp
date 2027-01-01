import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Animated,
  Easing,
} from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { PrimaryButton } from '../../components/PrimaryButton';
import { FONTS, RADIUS, SPACING, ThemeColors } from '../../constants/theme';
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
  const [focusedField, setFocusedField] = useState<'id' | 'pw' | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sessionDevices, setSessionDevices] = useState<SessionDevice[] | null>(null);
  const passwordInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const enterFade = useRef(new Animated.Value(0)).current;
  const enterRise = useRef(new Animated.Value(14)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(enterFade, {
        toValue: 1,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(enterRise, {
        toValue: 0,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [enterFade, enterRise]);

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.replace('Onboarding');
    }
  };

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

      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        {/* Minimal Top Navigation */}
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={handleBack}
            style={styles.backCircle}
            hitSlop={8}
            activeOpacity={0.7}
            accessibilityLabel="Back"
          >
            <Ionicons name="arrow-back" size={19} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={{
              opacity: enterFade,
              transform: [{ translateY: enterRise }],
            }}
          >
            {/* Clean Editorial Brand Header */}
            <View style={styles.brandBlock}>
              <View style={styles.logoFrame}>
                <Image
                  source={require('../../../assets/splash-icon.png')}
                  style={styles.logoImage}
                  contentFit="cover"
                />
              </View>
              <Text style={styles.eyebrow}>AMMAJI FASHIONS</Text>
              <Text style={styles.heading}>Welcome back</Text>
              <Text style={styles.subheading}>
                Sign in to view your saved fit, custom designs & live orders.
              </Text>
            </View>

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
                  style={{ marginTop: 12 }}
                  onPress={() => handleLogin(true)}
                  loading={loading}
                />
              </View>
            ) : null}

            {/* Open Form Fields with Crisp Focus States */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email or mobile number</Text>
              <View style={[styles.inputWrap, focusedField === 'id' && styles.inputWrapFocused]}>
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color={focusedField === 'id' ? COLORS.primary : COLORS.textLight}
                />
                <TextInput
                  style={styles.inputField}
                  placeholder="name@example.com or 9848012345"
                  placeholderTextColor={COLORS.textLight}
                  value={identifier}
                  onChangeText={(v) => {
                    setIdentifier(v);
                    if (error) setError('');
                  }}
                  onFocus={() => setFocusedField('id')}
                  onBlur={() => setFocusedField((prev) => (prev === 'id' ? null : prev))}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  returnKeyType="next"
                  onSubmitEditing={() => passwordInputRef.current?.focus()}
                  maxLength={100}
                />
                {identifier.length > 0 ? (
                  <TouchableOpacity
                    onPress={() => setIdentifier('')}
                    hitSlop={8}
                    accessibilityLabel="Clear email or mobile"
                  >
                    <Ionicons name="close-circle" size={17} color={COLORS.textLight} />
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={[styles.label, { marginBottom: 0 }]}>Password</Text>
                <TouchableOpacity
                  onPress={() => navigation.navigate('ForgotPassword')}
                  hitSlop={8}
                >
                  <Text style={styles.forgotText}>Forgot?</Text>
                </TouchableOpacity>
              </View>
              <View style={[styles.inputWrap, focusedField === 'pw' && styles.inputWrapFocused]}>
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color={focusedField === 'pw' ? COLORS.primary : COLORS.textLight}
                />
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
                  onFocus={() => setFocusedField('pw')}
                  onBlur={() => setFocusedField((prev) => (prev === 'pw' ? null : prev))}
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
            </View>

            <PrimaryButton
              title="Sign In"
              onPress={() => handleLogin(false)}
              loading={loading}
              size="lg"
              fullWidth
              style={{ marginTop: 28 }}
            />

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            <PrimaryButton
              title="Create Account"
              variant="outline"
              onPress={() => navigation.navigate('Register')}
              size="lg"
              fullWidth
            />

            <Text style={styles.footNote}>
              Bespoke Bridal & Silk Blouse Atelier • Visakhapatnam
            </Text>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: COLORS.background,
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: SPACING.xl,
      paddingTop: 8,
      paddingBottom: 4,
    },
    backCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: COLORS.surfaceWarm,
      borderWidth: 1,
      borderColor: COLORS.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    scroll: {
      flexGrow: 1,
      justifyContent: 'center',
      paddingHorizontal: SPACING.xl,
      paddingTop: 12,
      paddingBottom: 48,
    },
    brandBlock: {
      marginBottom: 28,
    },
    logoFrame: {
      width: 56,
      height: 56,
      borderRadius: 28,
      overflow: 'hidden',
      backgroundColor: '#FFFFFF',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: COLORS.border,
      marginBottom: 18,
    },
    logoImage: {
      width: '100%',
      height: '100%',
    },
    eyebrow: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 10.5,
      color: COLORS.secondaryDark,
      letterSpacing: 2.2,
      marginBottom: 6,
    },
    heading: {
      fontFamily: FONTS.sansBold,
      fontSize: 30,
      lineHeight: 36,
      color: COLORS.text,
      letterSpacing: -0.4,
    },
    subheading: {
      fontFamily: FONTS.sans,
      fontSize: 14.5,
      color: COLORS.textMuted,
      marginTop: 6,
      lineHeight: 21,
      maxWidth: 320,
    },
    noticeBox: {
      flexDirection: 'row',
      gap: 9,
      backgroundColor: COLORS.warningSoft,
      borderWidth: 1,
      borderColor: COLORS.border,
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderRadius: RADIUS.md,
      marginBottom: 16,
      alignItems: 'center',
    },
    noticeText: {
      fontFamily: FONTS.sansMedium,
      fontSize: 13,
      color: COLORS.warning,
      flex: 1,
      lineHeight: 18,
    },
    errorBox: {
      flexDirection: 'row',
      gap: 9,
      backgroundColor: COLORS.errorSoft,
      borderWidth: 1,
      borderColor: COLORS.errorBorder,
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderRadius: RADIUS.md,
      marginBottom: 16,
      alignItems: 'center',
    },
    errorText: {
      fontFamily: FONTS.sansMedium,
      fontSize: 13,
      color: COLORS.error,
      flex: 1,
      lineHeight: 18,
    },
    sessionBox: {
      backgroundColor: COLORS.secondarySoft,
      padding: 15,
      borderRadius: RADIUS.md,
      marginBottom: 16,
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
      fontSize: 12.5,
      color: COLORS.text,
      marginTop: 2,
    },
    fieldGroup: {
      marginBottom: 16,
    },
    labelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 7,
    },
    label: {
      fontFamily: FONTS.sansMedium,
      fontSize: 12.5,
      color: COLORS.textMuted,
      marginBottom: 7,
    },
    forgotText: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 12.5,
      color: COLORS.secondaryDark,
    },
    inputWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.surfaceWarm,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderRadius: RADIUS.lg,
      paddingHorizontal: 16,
      height: 54,
      gap: 11,
    },
    inputWrapFocused: {
      backgroundColor: COLORS.surface,
      borderColor: COLORS.primary,
      borderWidth: 1.4,
    },
    inputField: {
      flex: 1,
      fontFamily: FONTS.sans,
      fontSize: 15,
      color: COLORS.text,
      paddingVertical: 0,
    },
    dividerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginVertical: 18,
    },
    dividerLine: {
      flex: 1,
      height: StyleSheet.hairlineWidth,
      backgroundColor: COLORS.border,
    },
    dividerText: {
      fontFamily: FONTS.sans,
      fontSize: 12.5,
      color: COLORS.textLight,
    },
    footNote: {
      fontFamily: FONTS.sans,
      fontSize: 11.5,
      color: COLORS.textLight,
      textAlign: 'center',
      marginTop: 28,
    },
  });
