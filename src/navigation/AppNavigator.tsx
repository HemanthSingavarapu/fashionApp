import React, { useMemo } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';
import { GuestAuthPromptModal } from '../components/GuestAuthPromptModal';
import { OrderStatusToast } from '../components/OrderStatusToast';
import { FONTS, ThemeColors } from '../constants/theme';

const navRef = createNavigationContainerRef<any>();

// Auth & onboarding screens
import { SplashScreen } from '../screens/auth/SplashScreen';
import { OnboardingScreen } from '../screens/auth/OnboardingScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';
import { ForgotPasswordScreen } from '../screens/auth/ForgotPasswordScreen';

// Main tabs
import { HomeScreen } from '../screens/main/HomeScreen';
import { CatalogueScreen } from '../screens/main/CatalogueScreen';
import { CustomStudioScreen } from '../screens/main/CustomStudioScreen';
import { ProfileScreen } from '../screens/main/ProfileScreen';
import { WishlistScreen } from '../screens/main/WishlistScreen';
import { HelpFaqScreen } from '../screens/main/HelpFaqScreen';
import { StyleGlossaryScreen } from '../screens/main/StyleGlossaryScreen';

// Order & detail screens
import { DesignDetailsScreen } from '../screens/orders/DesignDetailsScreen';
import { CheckoutScreen } from '../screens/orders/CheckoutScreen';
import { OrderSuccessScreen } from '../screens/orders/OrderSuccessScreen';
import { TrackOrderScreen } from '../screens/orders/TrackOrderScreen';
import { MyOrdersScreen } from '../screens/orders/MyOrdersScreen';
import { MeasurementGuideScreen } from '../screens/orders/MeasurementGuideScreen';
import { CompareDesignsScreen } from '../screens/orders/CompareDesignsScreen';

// Admin screen
import { AdminPortalScreen } from '../screens/admin/AdminPortalScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const bottomInset = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarAllowFontScaling: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textLight,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: 56 + bottomInset,
          paddingTop: 6,
          paddingBottom: bottomInset,
          elevation: 0,
        },
        tabBarLabelStyle: {
          fontFamily: FONTS.sansMedium,
          fontSize: 10.5,
          letterSpacing: 0.3,
          marginTop: 2,
        },
        tabBarIcon: ({ color, focused }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home-outline';
          if (route.name === 'Home') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'Catalogue') iconName = focused ? 'grid' : 'grid-outline';
          else if (route.name === 'Studio') iconName = focused ? 'cut' : 'cut-outline';
          else if (route.name === 'Profile') iconName = focused ? 'person' : 'person-outline';
          return (
            <View style={styles.tabIconWrap}>
              {focused ? <View style={styles.activeIndicator} /> : null}
              <Ionicons name={iconName} size={20} color={color} />
            </View>
          );
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Home' }} />
      <Tab.Screen name="Catalogue" component={CatalogueScreen} options={{ title: 'Catalogue' }} />
      <Tab.Screen name="Studio" component={CustomStudioScreen} options={{ title: 'Studio' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

export const AppNavigator: React.FC = () => {
  const { user, isGuest, loading, pendingAuthRoute } = useAuth();
  const { orderToast, dismissOrderToast } = useStore();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const navTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: colors.background,
        primary: colors.primary,
        card: colors.surface,
        text: colors.text,
        border: colors.border,
      },
    };
  }, [colors, isDark]);

  if (loading) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const showApp = Boolean(user || isGuest);
  // Always launch logged-out sessions through Splash → Onboarding unless a specific auth route was requested
  const authInitialRoute = pendingAuthRoute || 'Splash';

  return (
    <NavigationContainer ref={navRef} theme={navTheme}>
      <Stack.Navigator
        key={showApp ? 'app' : `auth-${authInitialRoute}`}
        initialRouteName={showApp ? 'MainTabs' : authInitialRoute}
        screenOptions={{
          headerShown: false,
          animation: 'none',
          contentStyle: { backgroundColor: colors.background },
          navigationBarColor: colors.surface,
        }}
      >
        {!showApp ? (
          <>
            <Stack.Screen name="Splash" component={SplashScreen} />
            <Stack.Screen name="Onboarding" component={OnboardingScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={MainTabs} />
            <Stack.Screen name="Wishlist" component={WishlistScreen} />
            <Stack.Screen name="HelpFaq" component={HelpFaqScreen} />
            <Stack.Screen name="StyleGlossary" component={StyleGlossaryScreen} />
            <Stack.Screen name="DesignDetails" component={DesignDetailsScreen} />
            <Stack.Screen name="Checkout" component={CheckoutScreen} />
            <Stack.Screen name="OrderSuccess" component={OrderSuccessScreen} />
            <Stack.Screen name="TrackOrder" component={TrackOrderScreen} />
            <Stack.Screen name="MyOrders" component={MyOrdersScreen} />
            <Stack.Screen name="MeasurementGuide" component={MeasurementGuideScreen} />
            <Stack.Screen name="CompareDesigns" component={CompareDesignsScreen} />
            <Stack.Screen name="AdminPortal" component={AdminPortalScreen} />
          </>
        )}
      </Stack.Navigator>
      <GuestAuthPromptModal />
      <OrderStatusToast
        toast={orderToast}
        onDismiss={dismissOrderToast}
        onPress={(orderNumber) => {
          if (navRef.isReady()) {
            navRef.navigate('TrackOrder', { orderNumber });
          }
        }}
      />
    </NavigationContainer>
  );
};

const makeStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    splash: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: COLORS.background,
    },
    tabIconWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      width: 44,
      height: 26,
    },
    activeIndicator: {
      position: 'absolute',
      top: -8,
      width: 24,
      height: 2,
      backgroundColor: COLORS.primary,
    },
  });
