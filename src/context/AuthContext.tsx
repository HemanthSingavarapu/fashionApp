import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import api, {
  TOKEN_KEY,
  USER_KEY,
  extractApiError,
  setUnauthorizedHandler,
  prewarmBackend,
} from '../services/api';
import { getSecureItem, setSecureItem, deleteSecureItem } from '../services/secureStorage';
import { SessionDevice, User } from '../types';

export const ONBOARDING_KEY = '@ammaji_seen_onboarding';
export const USER_SCOPED_STORAGE_KEYS = [
  '@ammaji_wishlist',
  '@ammaji_measurements',
  '@ammaji_demo_orders',
  '@ammaji_saved_addresses',
];

interface LoginResult {
  success: boolean;
  error?: string;
  sessionLimit?: boolean;
  activeDevices?: SessionDevice[];
}

interface RegisterPayload {
  name: string;
  email: string;
  mobile: string;
  password: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
}

export interface AuthPromptState {
  visible: boolean;
  title: string;
  subtitle: string;
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  isGuest: boolean;
  isDemoSession: boolean;
  hasSeenOnboarding: boolean;
  logoutNotice: string | null;
  authPrompt: AuthPromptState;
  pendingAuthRoute: 'Login' | 'Register' | 'Onboarding' | null;
  markOnboardingSeen: () => Promise<void>;
  clearPendingAuthRoute: () => void;
  clearLogoutNotice: () => void;
  continueAsGuest: () => void;
  requireAuth: (title?: string, subtitle?: string) => boolean;
  closeAuthPrompt: () => void;
  exitGuestToAuth: (target: 'Login' | 'Register') => void;
  login: (identifier: string, password: string, forceLogout?: boolean) => Promise<LoginResult>;
  loginDemo: (asAdmin?: boolean) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<{ success: boolean; error?: string }>;
  verifyForgotPassword: (
    email: string,
    mobile: string
  ) => Promise<{ success: boolean; resetToken?: string; userName?: string; error?: string }>;
  resetPassword: (
    resetToken: string,
    newPassword: string
  ) => Promise<{ success: boolean; error?: string }>;
  updateLocalProfile: (updates: Partial<User>) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [loading, setLoading] = useState(true);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);
  const [logoutNotice, setLogoutNotice] = useState<string | null>(null);
  const [pendingAuthRoute, setPendingAuthRoute] = useState<'Login' | 'Register' | 'Onboarding' | null>(null);
  const [authPrompt, setAuthPrompt] = useState<AuthPromptState>({
    visible: false,
    title: 'Sign in to continue',
    subtitle: 'Sign in to save your measurements, book your slot, and track your blouse order.',
  });

  const isDemoSession = Boolean(token?.startsWith('demo-'));

  const clearUserStorage = useCallback(async () => {
    await deleteSecureItem(TOKEN_KEY);
    await AsyncStorage.multiRemove([USER_KEY, ...USER_SCOPED_STORAGE_KEYS]).catch(() => {});
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((reason) => {
      clearUserStorage();
      setToken(null);
      setUser(null);
      setIsGuest(false);
      setPendingAuthRoute('Login');
      setLogoutNotice(reason);
    });

    const restore = async () => {
      try {
        const [storedToken, storedUserPair, seenObPair] = await Promise.all([
          getSecureItem(TOKEN_KEY),
          AsyncStorage.getItem(USER_KEY),
          AsyncStorage.getItem(ONBOARDING_KEY),
        ]);
        if (seenObPair === '1') {
          setHasSeenOnboarding(true);
        }
        if (storedToken && storedUserPair) {
          const parsedUser = JSON.parse(storedUserPair) as User;
          if (parsedUser && typeof parsedUser.id === 'number') {
            setToken(storedToken);
            setUser(parsedUser);
            setIsGuest(false);
            setHasSeenOnboarding(true);
          }
        }
      } catch {
        // Ignore corrupted storage
      } finally {
        setLoading(false);
        prewarmBackend();
      }
    };
    restore();
  }, [clearUserStorage]);

  const markOnboardingSeen = useCallback(async () => {
    setHasSeenOnboarding(true);
    await AsyncStorage.setItem(ONBOARDING_KEY, '1').catch(() => {});
  }, []);

  const persistSession = useCallback(
    async (newToken: string, newUser: User) => {
      // Clear previous user's scoped cache if switching accounts
      const prevRaw = await AsyncStorage.getItem(USER_KEY).catch(() => null);
      if (prevRaw) {
        try {
          const prevUser = JSON.parse(prevRaw) as User;
          if (prevUser?.id !== newUser.id) {
            await AsyncStorage.multiRemove(USER_SCOPED_STORAGE_KEYS).catch(() => {});
          }
        } catch {
          await AsyncStorage.multiRemove(USER_SCOPED_STORAGE_KEYS).catch(() => {});
        }
      }
      await setSecureItem(TOKEN_KEY, newToken);
      await AsyncStorage.multiSet([
        [USER_KEY, JSON.stringify(newUser)],
        [ONBOARDING_KEY, '1'],
      ]);
      setHasSeenOnboarding(true);
      setToken(newToken);
      setUser(newUser);
      setIsGuest(false);
      setPendingAuthRoute(null);
      setAuthPrompt((prev) => ({ ...prev, visible: false }));
      setLogoutNotice(null);
    },
    []
  );

  const continueAsGuest = useCallback(() => {
    markOnboardingSeen();
    setUser(null);
    setToken(null);
    setIsGuest(true);
    setPendingAuthRoute(null);
  }, [markOnboardingSeen]);

  const requireAuth = useCallback(
    (
      title = 'Sign in to complete your order',
      subtitle = 'Sign in to save your measurements, book your slot, and track your blouse order.'
    ): boolean => {
      if (user) return true;
      setAuthPrompt({ visible: true, title, subtitle });
      return false;
    },
    [user]
  );

  const closeAuthPrompt = useCallback(() => {
    setAuthPrompt((prev) => ({ ...prev, visible: false }));
  }, []);

  const exitGuestToAuth = useCallback((target: 'Login' | 'Register') => {
    setAuthPrompt((prev) => ({ ...prev, visible: false }));
    setPendingAuthRoute(target);
    setIsGuest(false);
  }, []);

  const login = useCallback(
    async (identifier: string, password: string, forceLogout = false): Promise<LoginResult> => {
      try {
        const deviceInfo = `Ammaji Mobile (${
          Platform.OS === 'ios' ? 'iOS' : Platform.OS === 'android' ? 'Android' : 'Web'
        })`;
        const res = await api.post('/auth/login', {
          email: identifier.trim(),
          password,
          device_info: deviceInfo,
          force_logout: forceLogout,
        });
        const data = res.data as { token?: string; user?: User };
        if (!data?.token || !data?.user) {
          return {
            success: false,
            error: 'Unexpected response from server. Please try again.',
          };
        }
        await persistSession(data.token, data.user);
        return { success: true };
      } catch (err: any) {
        if (
          err?.response?.status === 403 &&
          err?.response?.data?.code === 'SESSION_LIMIT_EXCEEDED'
        ) {
          return {
            success: false,
            sessionLimit: true,
            activeDevices: err.response.data.activeDevices || [],
            error: err.response.data.message,
          };
        }
        return {
          success: false,
          error: extractApiError(err, 'Invalid credentials. Please check and try again.'),
        };
      }
    },
    [persistSession]
  );

  const loginDemo = useCallback(
    async (asAdmin = false) => {
      const demoUser: User = asAdmin
        ? {
            id: 9001,
            name: 'Ammaji Boutique Admin',
            email: 'admin@ammajifashions.in',
            mobile: '8341085629',
            role: 'ADMIN',
            address: 'Dwaraka Nagar, Main Road',
            city: 'Visakhapatnam',
            state: 'Andhra Pradesh',
            pincode: '530016',
          }
        : {
            id: 9002,
            name: 'Lakshmi Priya',
            email: 'lakshmi@example.com',
            mobile: '9848012345',
            role: 'USER',
            address: 'Flat 402, Beach Road Residency, MVP Colony',
            city: 'Visakhapatnam',
            state: 'Andhra Pradesh',
            pincode: '530017',
          };
      await persistSession(asAdmin ? 'demo-admin-token' : 'demo-user-token', demoUser);
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload: RegisterPayload): Promise<{ success: boolean; error?: string }> => {
      try {
        await api.post('/auth/register', payload);
        return { success: true };
      } catch (err) {
        return {
          success: false,
          error: extractApiError(err, 'Registration failed. Please verify your details.'),
        };
      }
    },
    []
  );

  const verifyForgotPassword = useCallback(async (email: string, mobile: string) => {
    try {
      const res = await api.post('/auth/forgot-password/verify', {
        email: email.trim(),
        mobile: mobile.trim(),
      });
      return {
        success: true,
        resetToken: res.data.resetToken as string,
        userName: res.data.userName as string,
      };
    } catch (err) {
      return {
        success: false,
        error: extractApiError(err, 'Could not verify your account details.'),
      };
    }
  }, []);

  const resetPassword = useCallback(async (resetToken: string, newPassword: string) => {
    try {
      await api.post('/auth/reset-password', { resetToken, newPassword });
      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: extractApiError(err, 'Could not reset password. Please try again.'),
      };
    }
  }, []);

  const updateLocalProfile = useCallback(
    async (updates: Partial<User>): Promise<{ success: boolean; error?: string }> => {
      if (!user) return { success: false, error: 'Please sign in first.' };
      if (token && !token.startsWith('demo-')) {
        try {
          const payload = {
            name: updates.name ?? user.name ?? undefined,
            mobile: updates.mobile ?? user.mobile ?? undefined,
            address: updates.address ?? user.address ?? undefined,
            city: updates.city ?? user.city ?? undefined,
            state: updates.state ?? user.state ?? undefined,
            pincode: updates.pincode ?? user.pincode ?? undefined,
          };
          const res = await api.put<User>('/auth/me', payload);
          const merged = { ...user, ...updates, ...res.data };
          setUser(merged);
          await AsyncStorage.setItem(USER_KEY, JSON.stringify(merged));
          return { success: true };
        } catch (err) {
          return {
            success: false,
            error: extractApiError(err, 'Could not update profile right now.'),
          };
        }
      }
      const updated = { ...user, ...updates };
      setUser(updated);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(updated));
      return { success: true };
    },
    [user, token]
  );

  const logout = useCallback(async () => {
    try {
      if (token && !token.startsWith('demo-')) {
        await api.post('/auth/logout');
      }
    } catch {
      // Ignore network errors on logout
    } finally {
      await clearUserStorage();
      setToken(null);
      setUser(null);
      setIsGuest(false);
      setPendingAuthRoute('Onboarding');
      setLogoutNotice(null);
    }
  }, [token, clearUserStorage]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isGuest,
        isDemoSession,
        hasSeenOnboarding,
        logoutNotice,
        authPrompt,
        pendingAuthRoute,
        markOnboardingSeen,
        clearPendingAuthRoute: () => setPendingAuthRoute(null),
        clearLogoutNotice: () => setLogoutNotice(null),
        continueAsGuest,
        requireAuth,
        closeAuthPrompt,
        exitGuestToAuth,
        login,
        loginDemo,
        register,
        verifyForgotPassword,
        resetPassword,
        updateLocalProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
