import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  TouchableOpacity,
  Animated,
  Easing,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { PrimaryButton } from '../../components/PrimaryButton';
import { showAtelierPrompt } from '../../components/AtelierPrompt';
import { FONTS, RADIUS, SPACING, ThemeColors } from '../../constants/theme';
import {
  sanitizeName,
  sanitizeDigits,
  validateName,
  validateEmail,
  validatePhone,
  validateNewPassword,
} from '../../utils/validators';

type Props = NativeStackScreenProps<any, 'Register'>;
type FocusField = 'name' | 'email' | 'mobile' | 'pw' | 'confirm' | null;

export const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  const { colors: COLORS, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const { register, login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [focusedField, setFocusedField] = useState<FocusField>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const emailRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const mobileRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const pwRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const confirmRef = useRef<React.ComponentRef<typeof TextInput>>(null);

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

  // Live password requirement indicators
  const hasMinLen = password.length >= 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.replace('Login');
    }
  };

  const handleCreateAccount = async () => {
    setError('');
    const nameErr = validateName(name);
    if (nameErr) {
      setError(nameErr);
      return;
    }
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
    const pwErr = validateNewPassword(password);
    if (pwErr) {
      setError(pwErr);
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const res = await register({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      mobile: sanitizeDigits(mobile, 10),
      password,
      address: '',
      city: '',
      state: '',
      pincode: '',
    });

    if (!res.success) {
      setLoading(false);
      setError(res.error || 'Could not create account.');
      return;
    }

    const loginRes = await login(email.trim().toLowerCase(), password);
    setLoading(false);
    if (!loginRes.success) {
      showAtelierPrompt(
        'Account Created',
        'Your Ammaji Fashions account is ready. Please sign in to continue.',
        [{ text: 'Sign In', onPress: () => navigation.replace('Login') }]
      );
    }
  };

  const rulePill = (met: boolean, label: string) => (
    <View
      style={[
        styles.rulePill,
        met && { backgroundColor: COLORS.successSoft, borderColor: COLORS.success },
      ]}
    >
      <Ionicons
        name={met ? 'checkmark-circle' : 'ellipse-outline'}
        size={12}
        color={met ? COLORS.success : COLORS.textLight}
      />
      <Text style={[styles.ruleText, met && { color: COLORS.success }]}>{label}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        {/* Clean Minimal Top Bar */}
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
          <TouchableOpacity onPress={() => navigation.replace('Login')} hitSlop={10}>
            <Text style={styles.topSignIn}>Sign in</Text>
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
            <View style={styles.headerBlock}>
              <Text style={styles.eyebrow}>NEW MEMBER</Text>
              <Text style={styles.heading}>Create account</Text>
              <Text style={styles.subheading}>
                Save your measurements, shortlist designs & track every stitch live.
              </Text>
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={18} color={COLORS.error} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {/* Full Name */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Full name</Text>
              <View style={[styles.inputWrap, focusedField === 'name' && styles.inputWrapFocused]}>
                <Ionicons
                  name="person-outline"
                  size={18}
                  color={focusedField === 'name' ? COLORS.primary : COLORS.textLight}
                />
                <TextInput
                  style={styles.inputField}
                  placeholder="e.g. Lakshmi Devi"
                  placeholderTextColor={COLORS.textLight}
                  value={name}
                  onChangeText={(v) => {
                    setName(sanitizeName(v, 50));
                    if (error) setError('');
                  }}
                  onFocus={() => setFocusedField('name')}
                  onBlur={() => setFocusedField((prev) => (prev === 'name' ? null : prev))}
                  returnKeyType="next"
                  onSubmitEditing={() => emailRef.current?.focus()}
                  maxLength={50}
                />
              </View>
            </View>

            {/* Email */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email address</Text>
              <View style={[styles.inputWrap, focusedField === 'email' && styles.inputWrapFocused]}>
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color={focusedField === 'email' ? COLORS.primary : COLORS.textLight}
                />
                <TextInput
                  ref={emailRef}
                  style={styles.inputField}
                  placeholder="name@example.com"
                  placeholderTextColor={COLORS.textLight}
                  value={email}
                  onChangeText={(v) => {
                    setEmail(v.replace(/\s/g, ''));
                    if (error) setError('');
                  }}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField((prev) => (prev === 'email' ? null : prev))}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  returnKeyType="next"
                  onSubmitEditing={() => mobileRef.current?.focus()}
                  maxLength={100}
                />
              </View>
            </View>

            {/* Mobile with +91 prefix */}
            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={[styles.label, { marginBottom: 0 }]}>Mobile / WhatsApp number</Text>
                <Text
                  style={[
                    styles.counter,
                    mobile.length === 10 && { color: COLORS.success },
                  ]}
                >
                  {mobile.length}/10
                </Text>
              </View>
              <View style={[styles.inputWrap, focusedField === 'mobile' && styles.inputWrapFocused]}>
                <Text style={styles.dialPrefix}>+91</Text>
                <View style={styles.dialDivider} />
                <TextInput
                  ref={mobileRef}
                  style={styles.inputField}
                  placeholder="10-digit mobile number"
                  placeholderTextColor={COLORS.textLight}
                  value={mobile}
                  onChangeText={(v) => {
                    setMobile(sanitizeDigits(v, 10));
                    if (error) setError('');
                  }}
                  onFocus={() => setFocusedField('mobile')}
                  onBlur={() => setFocusedField((prev) => (prev === 'mobile' ? null : prev))}
                  keyboardType="number-pad"
                  returnKeyType="next"
                  onSubmitEditing={() => pwRef.current?.focus()}
                  maxLength={10}
                />
                {mobile.length === 10 ? (
                  <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
                ) : null}
              </View>
            </View>

            {/* Password */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Password</Text>
              <View style={[styles.inputWrap, focusedField === 'pw' && styles.inputWrapFocused]}>
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color={focusedField === 'pw' ? COLORS.primary : COLORS.textLight}
                />
                <TextInput
                  ref={pwRef}
                  style={styles.inputField}
                  placeholder="Create a password"
                  placeholderTextColor={COLORS.textLight}
                  value={password}
                  onChangeText={(v) => {
                    setPassword(v);
                    if (error) setError('');
                  }}
                  onFocus={() => setFocusedField('pw')}
                  onBlur={() => setFocusedField((prev) => (prev === 'pw' ? null : prev))}
                  secureTextEntry={!showPassword}
                  returnKeyType="next"
                  onSubmitEditing={() => confirmRef.current?.focus()}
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

              {password.length > 0 ? (
                <View style={styles.rulesRow}>
                  {rulePill(hasMinLen, '8+ chars')}
                  {rulePill(hasLetter, 'Letter')}
                  {rulePill(hasNumber, 'Number')}
                </View>
              ) : null}
            </View>

            {/* Confirm Password */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Confirm password</Text>
              <View
                style={[styles.inputWrap, focusedField === 'confirm' && styles.inputWrapFocused]}
              >
                <Ionicons
                  name="shield-checkmark-outline"
                  size={18}
                  color={
                    passwordsMatch
                      ? COLORS.success
                      : focusedField === 'confirm'
                      ? COLORS.primary
                      : COLORS.textLight
                  }
                />
                <TextInput
                  ref={confirmRef}
                  style={styles.inputField}
                  placeholder="Re-enter password"
                  placeholderTextColor={COLORS.textLight}
                  value={confirmPassword}
                  onChangeText={(v) => {
                    setConfirmPassword(v);
                    if (error) setError('');
                  }}
                  onFocus={() => setFocusedField('confirm')}
                  onBlur={() => setFocusedField((prev) => (prev === 'confirm' ? null : prev))}
                  secureTextEntry={!showConfirmPassword}
                  returnKeyType="go"
                  onSubmitEditing={handleCreateAccount}
                  maxLength={64}
                />
                <TouchableOpacity
                  onPress={() => setShowConfirmPassword((v) => !v)}
                  hitSlop={8}
                  accessibilityLabel={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  <Ionicons
                    name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={19}
                    color={COLORS.textLight}
                  />
                </TouchableOpacity>
              </View>
              {confirmPassword.length > 0 && !passwordsMatch ? (
                <Text style={styles.mismatchHint}>Passwords do not match yet</Text>
              ) : null}
            </View>

            <PrimaryButton
              title="Create Account"
              onPress={handleCreateAccount}
              loading={loading}
              size="lg"
              fullWidth
              style={{ marginTop: 12 }}
            />

            <Text style={styles.helperNote}>
              You can add pickup & delivery addresses anytime from Profile.
            </Text>

            <TouchableOpacity
              onPress={() => navigation.replace('Login')}
              style={styles.loginRow}
              activeOpacity={0.7}
            >
              <Text style={styles.loginMuted}>Already have an account? </Text>
              <Text style={styles.loginLink}>Sign in</Text>
            </TouchableOpacity>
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
      justifyContent: 'space-between',
      paddingHorizontal: SPACING.xl,
      paddingTop: 8,
      paddingBottom: 6,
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
    topSignIn: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 13.5,
      color: COLORS.secondaryDark,
    },
    scroll: {
      paddingHorizontal: SPACING.xl,
      paddingTop: 12,
      paddingBottom: 56,
    },
    headerBlock: {
      marginBottom: 24,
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
    errorBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      paddingHorizontal: 14,
      paddingVertical: 12,
      backgroundColor: COLORS.errorSoft,
      borderWidth: 1,
      borderColor: COLORS.errorBorder,
      borderRadius: RADIUS.md,
      marginBottom: 16,
    },
    errorText: {
      fontFamily: FONTS.sansMedium,
      fontSize: 13,
      color: COLORS.error,
      flex: 1,
      lineHeight: 18,
    },
    fieldGroup: {
      marginBottom: 15,
    },
    labelRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 7,
    },
    label: {
      fontFamily: FONTS.sansMedium,
      fontSize: 12.5,
      color: COLORS.textMuted,
      marginBottom: 7,
    },
    counter: {
      fontFamily: FONTS.sansMedium,
      fontSize: 11.5,
      color: COLORS.textLight,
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
    dialPrefix: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 14.5,
      color: COLORS.text,
    },
    dialDivider: {
      width: 1,
      height: 20,
      backgroundColor: COLORS.border,
    },
    inputField: {
      flex: 1,
      fontFamily: FONTS.sans,
      fontSize: 15,
      color: COLORS.text,
      paddingVertical: 0,
    },
    rulesRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 7,
      marginTop: 9,
    },
    rulePill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: RADIUS.pill,
      borderWidth: 1,
      borderColor: COLORS.border,
      backgroundColor: COLORS.surfaceWarm,
    },
    ruleText: {
      fontFamily: FONTS.sansMedium,
      fontSize: 11,
      color: COLORS.textLight,
    },
    mismatchHint: {
      fontFamily: FONTS.sansMedium,
      fontSize: 11.5,
      color: COLORS.error,
      marginTop: 6,
      marginLeft: 4,
    },
    helperNote: {
      fontFamily: FONTS.sans,
      fontSize: 12,
      color: COLORS.textLight,
      textAlign: 'center',
      marginTop: 14,
    },
    loginRow: {
      flexDirection: 'row',
      justifyContent: 'center',
      marginTop: 18,
    },
    loginMuted: {
      fontFamily: FONTS.sans,
      fontSize: 14,
      color: COLORS.textMuted,
    },
    loginLink: {
      fontFamily: FONTS.sansSemiBold,
      fontSize: 14,
      color: COLORS.primary,
    },
  });
