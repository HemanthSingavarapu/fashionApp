import { useTheme } from '../../context/ThemeContext';
import React, { useState, useRef, useMemo } from 'react';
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
  sanitizeName,
  sanitizeDigits,
  validateName,
  validateEmail,
  validatePhone,
  validateNewPassword,
} from '../../utils/validators';

type Props = NativeStackScreenProps<any, 'Register'>;

export const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const { register, login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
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

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar
        title="Create Account"
        subtitle="Add delivery addresses anytime in Profile"
        onBack={handleBack}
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
          <Text style={styles.heading}>Join Ammaji Fashions</Text>
          <Text style={styles.sub}>
            Set up your profile to save measurements, bookmark designs, and track tailoring live.
          </Text>

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={18} color={COLORS.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>Full name</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Lakshmi Devi"
            placeholderTextColor={COLORS.textLight}
            value={name}
            onChangeText={(v) => {
              setName(sanitizeName(v, 50));
              if (error) setError('');
            }}
            returnKeyType="next"
            onSubmitEditing={() => emailRef.current?.focus()}
            maxLength={50}
          />

          <Text style={styles.label}>Email address</Text>
          <TextInput
            ref={emailRef}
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
            returnKeyType="next"
            onSubmitEditing={() => mobileRef.current?.focus()}
            maxLength={100}
          />

          <View style={styles.labelRow}>
            <Text style={styles.label}>Mobile / WhatsApp number</Text>
            <Text style={styles.counter}>{mobile.length}/10</Text>
          </View>
          <TextInput
            ref={mobileRef}
            style={styles.input}
            placeholder="10-digit mobile number"
            placeholderTextColor={COLORS.textLight}
            value={mobile}
            onChangeText={(v) => {
              setMobile(sanitizeDigits(v, 10));
              if (error) setError('');
            }}
            keyboardType="number-pad"
            returnKeyType="next"
            onSubmitEditing={() => pwRef.current?.focus()}
            maxLength={10}
          />

          <Text style={styles.label}>Password</Text>
          <View style={styles.pwWrap}>
            <TextInput
              ref={pwRef}
              style={styles.pwInput}
              placeholder="Min 8 chars, letter & number"
              placeholderTextColor={COLORS.textLight}
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                if (error) setError('');
              }}
              secureTextEntry={!showPassword}
              returnKeyType="next"
              onSubmitEditing={() => confirmRef.current?.focus()}
              maxLength={64}
            />
            <TouchableOpacity onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={19}
                color={COLORS.textLight}
              />
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Confirm password</Text>
          <View style={styles.pwWrap}>
            <TextInput
              ref={confirmRef}
              style={styles.pwInput}
              placeholder="Re-enter password"
              placeholderTextColor={COLORS.textLight}
              value={confirmPassword}
              onChangeText={(v) => {
                setConfirmPassword(v);
                if (error) setError('');
              }}
              secureTextEntry={!showConfirmPassword}
              returnKeyType="go"
              onSubmitEditing={handleCreateAccount}
              maxLength={64}
            />
            <TouchableOpacity onPress={() => setShowConfirmPassword((v) => !v)} hitSlop={8}>
              <Ionicons
                name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                size={19}
                color={COLORS.textLight}
              />
            </TouchableOpacity>
          </View>

          <PrimaryButton
            title="Create Account"
            onPress={handleCreateAccount}
            loading={loading}
            size="lg"
            fullWidth
            style={{ marginTop: 26 }}
          />

          <TouchableOpacity
            onPress={() => navigation.replace('Login')}
            style={styles.loginRow}
          >
            <Text style={styles.loginMuted}>Already have an account? </Text>
            <Text style={styles.loginLink}>Sign in</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.xxl, paddingBottom: 56 },
  heading: { fontFamily: FONTS.serifMedium, fontSize: 24, color: COLORS.text },
  sub: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: COLORS.textMuted,
    marginTop: 5,
    marginBottom: 18,
    lineHeight: 20,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.textMuted,
    marginTop: 14,
    marginBottom: 6,
  },
  counter: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    color: COLORS.textLight,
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
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: COLORS.errorSoft,
    borderRadius: RADIUS.sm,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.error,
    marginBottom: 8,
  },
  errorText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.error,
    flex: 1,
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  loginMuted: { fontFamily: FONTS.sans, fontSize: 13.5, color: COLORS.textMuted },
  loginLink: { fontFamily: FONTS.sansSemiBold, fontSize: 13.5, color: COLORS.primary },
});
