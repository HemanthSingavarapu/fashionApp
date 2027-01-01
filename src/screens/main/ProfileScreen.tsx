import { useTheme } from '../../context/ThemeContext';
import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Switch,
  KeyboardAvoidingView,
  Platform,
  Animated,
  PanResponder,
  ActivityIndicator,
} from 'react-native';
import * as Updates from 'expo-updates';
import { showAtelierPrompt } from '../../components/AtelierPrompt';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { PrimaryButton } from '../../components/PrimaryButton';
import { APP_CONFIG } from '../../constants/config';
import {COLORS, FONTS, RADIUS, SPACING, ThemeColors} from '../../constants/theme';
import { openWhatsApp } from '../../services/whatsapp';
import { fetchLiveLocationAddress } from '../../services/location';
import { SavedAddress } from '../../types';
import {
  sanitizeName,
  sanitizeCityState,
  sanitizeDigits,
  validateName,
  validatePhone,
  validateAddress,
  validatePincode,
} from '../../utils/validators';

function formatSavedAddressLine(a: SavedAddress): string {
  const parts = [a.address, a.city, a.state].filter((p) => p && p.trim());
  const base = parts.join(', ');
  return a.pincode?.trim() ? `${base} — ${a.pincode.trim()}` : base;
}

export const ProfileScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors: COLORS, isDark, toggleTheme } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const { user, isGuest, requireAuth, exitGuestToAuth, updateLocalProfile, logout } = useAuth();
  const {
    myOrders,
    wishlistIds,
    savedMeasurement,
    savedAddresses,
    addOrUpdateAddress,
    deleteAddress,
    setDefaultAddress,
    notificationsEnabled,
    setNotificationsEnabled,
  } = useStore();

  // Edit Profile Modal
  const [showEdit, setShowEdit] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [mobile, setMobile] = useState(user?.mobile || '');

  // Saved Addresses Manager Modal
  const [showAddresses, setShowAddresses] = useState(false);
  const [editingAddrId, setEditingAddrId] = useState<string | null>(null);
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPincode, setAddrPincode] = useState('');
  const [locating, setLocating] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  const shortUpdateId = Updates.isEnabled && Updates.updateId ? Updates.updateId.slice(0, 7) : null;

  const handleCheckForUpdate = async () => {
    if (__DEV__ || !Updates.isEnabled) {
      showAtelierPrompt(
        'Updates Not Active',
        'Live app updates are only active inside the installed APK build.'
      );
      return;
    }
    setCheckingUpdate(true);
    try {
      const res = await Updates.checkForUpdateAsync();
      if (!res.isAvailable) {
        showAtelierPrompt(
          'Up to Date',
          `You are on the latest version (v1.0.0${shortUpdateId ? ` • Update ${shortUpdateId}` : ''}).`
        );
        return;
      }
      await Updates.fetchUpdateAsync();
      showAtelierPrompt(
        'Update Ready',
        'The latest version has been downloaded. Restart now to apply it.',
        [
          { text: 'Later', style: 'cancel' },
          {
            text: 'Restart Now',
            onPress: () => {
              Updates.reloadAsync().catch(() => {});
            },
          },
        ]
      );
    } catch {
      showAtelierPrompt(
        'Check Failed',
        'Could not check for updates right now. Please check your internet connection.'
      );
    } finally {
      setCheckingUpdate(false);
    }
  };

  const editSheetY = useRef(new Animated.Value(0)).current;
  const addrSheetY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (showEdit) editSheetY.setValue(0);
  }, [showEdit, editSheetY]);

  useEffect(() => {
    if (showAddresses) addrSheetY.setValue(0);
  }, [showAddresses, addrSheetY]);

  const editPan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) => gs.dy > 8 && Math.abs(gs.dy) > Math.abs(gs.dx),
      onPanResponderMove: (_, gs) => {
        if (gs.dy > 0) editSheetY.setValue(gs.dy);
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dy > 80 || gs.vy > 0.8) {
          Animated.timing(editSheetY, { toValue: 400, duration: 180, useNativeDriver: true }).start(
            () => setShowEdit(false)
          );
        } else {
          Animated.spring(editSheetY, { toValue: 0, useNativeDriver: true, bounciness: 5 }).start();
        }
      },
    })
  ).current;

  const addrPan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) => gs.dy > 8 && Math.abs(gs.dy) > Math.abs(gs.dx),
      onPanResponderMove: (_, gs) => {
        if (gs.dy > 0) addrSheetY.setValue(gs.dy);
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dy > 90 || gs.vy > 0.8) {
          Animated.timing(addrSheetY, { toValue: 500, duration: 180, useNativeDriver: true }).start(
            () => {
              setShowAddrForm(false);
              setShowAddresses(false);
            }
          );
        } else {
          Animated.spring(addrSheetY, { toValue: 0, useNativeDriver: true, bounciness: 5 }).start();
        }
      },
    })
  ).current;

  const handleUseLiveLocation = async () => {
    setLocating(true);
    const res = await fetchLiveLocationAddress();
    setLocating(false);
    if (res.error || !res.data) {
      showAtelierPrompt('Location Unavailable', res.error || 'Could not detect location.');
      return;
    }
    setAddrStreet(res.data.address);
    setAddrCity(sanitizeCityState(res.data.city, 40));
    setAddrState(sanitizeCityState(res.data.state, 40));
    setAddrPincode(sanitizeDigits(res.data.pincode, 6));
  };

  const handleSaveProfile = async () => {
    const nameErr = validateName(name);
    if (nameErr) {
      showAtelierPrompt('Invalid Name', nameErr);
      return;
    }
    const phoneErr = validatePhone(mobile);
    if (phoneErr) {
      showAtelierPrompt('Invalid Mobile Number', phoneErr);
      return;
    }
    setSavingProfile(true);
    const res = await updateLocalProfile({
      name: name.trim(),
      mobile: sanitizeDigits(mobile, 10),
    });
    setSavingProfile(false);
    if (!res.success) {
      showAtelierPrompt('Update Failed', res.error || 'Could not save profile changes.');
      return;
    }
    setShowEdit(false);
    showAtelierPrompt('Profile Updated', 'Your profile details have been saved.');
  };

  const openNewAddrForm = () => {
    setEditingAddrId(null);
    setAddrLabel('Home');
    setAddrName(user?.name || '');
    setAddrPhone(sanitizeDigits(user?.mobile || '', 10));
    setAddrStreet('');
    setAddrCity('');
    setAddrState('');
    setAddrPincode('');
    setShowAddrForm(true);
  };

  const openEditAddrForm = (a: SavedAddress) => {
    setEditingAddrId(a.id);
    setAddrLabel(a.label || 'Home');
    setAddrName(a.recipientName || user?.name || '');
    setAddrPhone(sanitizeDigits(a.phone || user?.mobile || '', 10));
    setAddrStreet(a.address);
    setAddrCity(a.city);
    setAddrState(a.state);
    setAddrPincode(a.pincode);
    setShowAddrForm(true);
  };

  const handleSaveAddress = async () => {
    const recNameErr = validateName(addrName, 'Recipient name');
    if (recNameErr) {
      showAtelierPrompt('Invalid Name', recNameErr);
      return;
    }
    const recPhoneErr = validatePhone(addrPhone, 'Phone number');
    if (recPhoneErr) {
      showAtelierPrompt('Invalid Phone Number', recPhoneErr);
      return;
    }
    const streetErr = validateAddress(addrStreet, 'Street address');
    if (streetErr) {
      showAtelierPrompt('Incomplete Address', streetErr);
      return;
    }
    const cityErr = validateName(addrCity, 'City');
    if (cityErr) {
      showAtelierPrompt('Invalid City', cityErr);
      return;
    }
    const pinErr = validatePincode(addrPincode);
    if (pinErr) {
      showAtelierPrompt('Invalid Pincode', pinErr);
      return;
    }
    const stateErr = addrState.trim() ? validateName(addrState, 'State') : null;
    if (stateErr) {
      showAtelierPrompt('Invalid State', stateErr);
      return;
    }
    await addOrUpdateAddress({
      id: editingAddrId || undefined,
      label: addrLabel,
      recipientName: addrName.trim(),
      phone: sanitizeDigits(addrPhone, 10),
      address: addrStreet.trim(),
      city: addrCity.trim(),
      state: addrState.trim(),
      pincode: sanitizeDigits(addrPincode, 6),
    });
    setShowAddrForm(false);
    setEditingAddrId(null);
  };

  const handleDeleteAddress = (id: string) => {
    showAtelierPrompt('Remove Address', 'Delete this saved address?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteAddress(id) },
    ]);
  };

  const handleLogout = () => {
    showAtelierPrompt('Sign Out', 'Do you want to sign out of Ammaji Fashions?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  const openOrders = () => {
    if (
      !requireAuth(
        'Sign in to view your orders',
        'Check your past bookings, invoices & live stitching progress.'
      )
    ) {
      return;
    }
    navigation.navigate('MyOrders');
  };

  const openWishlist = () => {
    if (
      !requireAuth(
        'Sign in to view your wishlist',
        'Save your favorite Maggam & silk styles across your devices.'
      )
    ) {
      return;
    }
    navigation.navigate('Wishlist');
  };

  const isAdmin = user?.role === 'ADMIN';

  const menuItems = [
    ...(isAdmin
      ? [
          {
            icon: 'shield-checkmark-outline' as const,
            title: 'Admin Portal',
            subtitle: 'Orders, UTR verification & catalogue',
            onPress: () => navigation.navigate('AdminPortal'),
          },
        ]
      : []),
    {
      icon: 'location-outline' as const,
      title: 'Saved Addresses',
      subtitle: `${savedAddresses.length} saved`,
      onPress: () => {
        if (
          !requireAuth(
            'Sign in to manage addresses',
            'Save multiple pickup & delivery addresses for faster checkout.'
          )
        ) {
          return;
        }
        setShowAddrForm(false);
        setShowAddresses(true);
      },
    },
    {
      icon: 'bag-handle-outline' as const,
      title: 'My Orders',
      subtitle: myOrders.length > 0 ? `${myOrders.length} orders` : 'View order history',
      onPress: openOrders,
    },
    {
      icon: 'locate-outline' as const,
      title: 'Track Order',
      subtitle: 'Live workshop status',
      onPress: () => navigation.navigate('TrackOrder'),
    },
    {
      icon: 'resize-outline' as const,
      title: 'Measurements & Guide',
      subtitle: savedMeasurement ? 'Measurements saved' : 'Illustrated tape guide',
      onPress: () => navigation.navigate('MeasurementGuide'),
    },
    {
      icon: 'book-outline' as const,
      title: 'Style Glossary',
      subtitle: 'Maggam, Aari, necklines & sleeves',
      onPress: () => navigation.navigate('StyleGlossary'),
    },
    {
      icon: 'heart-outline' as const,
      title: 'Wishlist',
      subtitle: `${wishlistIds.length} saved designs`,
      onPress: openWishlist,
    },
    {
      icon: 'help-circle-outline' as const,
      title: 'Help & FAQs',
      subtitle: 'Sizing, courier & payment answers',
      onPress: () => navigation.navigate('HelpFaq'),
    },
    {
      icon: 'logo-whatsapp' as const,
      title: 'WhatsApp Support',
      subtitle: `+${APP_CONFIG.boutiquePhone}`,
      onPress: () => openWhatsApp('Namaste Ammaji Fashions! I need help with my order.'),
    },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View>
          <Text style={styles.eyebrow}>ACCOUNT</Text>
          <Text style={styles.pageTitle}>Profile</Text>
        </View>

        {/* Editorial Account Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            {isGuest ? (
              <Ionicons name="person-outline" size={24} color={COLORS.primary} />
            ) : (
              <Text style={styles.avatarText}>
                {(user?.name || 'A').slice(0, 1).toUpperCase()}
              </Text>
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>
              {isGuest ? 'Guest' : user?.name || 'Customer'}
            </Text>
            <Text style={styles.email} numberOfLines={1}>
              {isGuest
                ? 'Sign in to place orders & save fit'
                : user?.email || user?.mobile || 'Visakhapatnam Atelier'}
            </Text>
          </View>
          {!isGuest ? (
            <TouchableOpacity
              onPress={() => {
                setName(user?.name || '');
                setMobile(sanitizeDigits(user?.mobile || '', 10));
                setShowEdit(true);
              }}
              hitSlop={8}
            >
              <Text style={styles.editLink}>Edit</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {isGuest ? (
          <View style={styles.guestCta}>
            <PrimaryButton
              title="Sign In"
              onPress={() => exitGuestToAuth('Login')}
              fullWidth
            />
            <TouchableOpacity
              onPress={() => exitGuestToAuth('Register')}
              style={{ marginTop: 10, alignSelf: 'center' }}
            >
              <Text style={styles.guestSubText}>
                New here? <Text style={styles.guestSignupLink}>Create an account</Text>
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Hairline Stats Row (properly auth-gated) */}
        <View style={styles.statsRow}>
          <TouchableOpacity style={styles.statItem} onPress={openOrders}>
            <Text style={styles.statNum}>{isGuest ? '—' : myOrders.length}</Text>
            <Text style={styles.statLabel}>Orders</Text>
          </TouchableOpacity>
          <View style={styles.statDivider} />
          <TouchableOpacity style={styles.statItem} onPress={openWishlist}>
            <Text style={styles.statNum}>{isGuest ? '—' : wishlistIds.length}</Text>
            <Text style={styles.statLabel}>Wishlist</Text>
          </TouchableOpacity>
          <View style={styles.statDivider} />
          <TouchableOpacity
            style={styles.statItem}
            onPress={() => navigation.navigate('MeasurementGuide')}
          >
            <Text style={styles.statNum}>{savedMeasurement ? 'Saved' : '—'}</Text>
            <Text style={styles.statLabel}>Fit Size</Text>
          </TouchableOpacity>
        </View>

        {/* Appearance Toggle */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={toggleTheme}
          style={styles.toggleRow}
        >
          <View style={styles.rowIconWrap}>
            <Ionicons
              name={isDark ? 'moon-outline' : 'sunny-outline'}
              size={19}
              color={COLORS.secondaryDark}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.menuTitle}>Dark mode</Text>
            <Text style={styles.menuSub}>
              {isDark ? 'Midnight couture theme active' : 'Silk ivory light theme active'}
            </Text>
          </View>
          <Switch
            value={isDark}
            onValueChange={toggleTheme}
            trackColor={{
              false: COLORS.border,
              true: isDark ? COLORS.primaryFill : COLORS.primaryLight,
            }}
            thumbColor={isDark ? COLORS.primaryLight : '#FFFFFF'}
          />
        </TouchableOpacity>

        {/* Notifications Toggle */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setNotificationsEnabled(!notificationsEnabled)}
          style={styles.toggleRow}
        >
          <View style={styles.rowIconWrap}>
            <Ionicons
              name={notificationsEnabled ? 'notifications-outline' : 'notifications-off-outline'}
              size={19}
              color={notificationsEnabled ? COLORS.primary : COLORS.textLight}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.menuTitle}>Order notifications</Text>
            <Text style={styles.menuSub}>
              {notificationsEnabled ? 'Live status alerts enabled' : 'Alerts muted'}
            </Text>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={setNotificationsEnabled}
            trackColor={{
              false: COLORS.border,
              true: isDark ? COLORS.primaryFill : COLORS.primaryLight,
            }}
            thumbColor={
              notificationsEnabled
                ? isDark
                  ? COLORS.primaryLight
                  : COLORS.primary
                : isDark
                ? COLORS.textMuted
                : '#FFFFFF'
            }
          />
        </TouchableOpacity>

        {/* Clean Grouped Menu */}
        <View style={styles.menuSection}>
          {menuItems.map((m, i) => (
            <TouchableOpacity
              key={m.title}
              activeOpacity={0.7}
              onPress={m.onPress}
              style={[styles.menuRow, i < menuItems.length - 1 && styles.menuBorder]}
            >
              <View style={styles.rowIconWrap}>
                <Ionicons
                  name={m.icon}
                  size={19}
                  color={m.icon === 'logo-whatsapp' ? COLORS.whatsapp : COLORS.text}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.menuTitle}>{m.title}</Text>
                {m.subtitle ? <Text style={styles.menuSub}>{m.subtitle}</Text> : null}
              </View>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textLight} />
            </TouchableOpacity>
          ))}
        </View>

        {!isGuest ? (
          <PrimaryButton
            title="Sign Out"
            variant="outline"
            icon="log-out-outline"
            onPress={handleLogout}
            fullWidth
            style={{ marginTop: 24 }}
          />
        ) : null}

        <View style={styles.footerWrap}>
          <Text style={styles.footer}>
            {APP_CONFIG.brandName} • {APP_CONFIG.location}
          </Text>
          <Text style={styles.versionText}>
            {`v1.0.0 • ${shortUpdateId ? `Update ${shortUpdateId}` : 'Embedded build'}`}
          </Text>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleCheckForUpdate}
            disabled={checkingUpdate}
            style={styles.updateBtn}
          >
            {checkingUpdate ? (
              <ActivityIndicator size="small" color={COLORS.secondaryDark} />
            ) : (
              <Ionicons name="refresh-outline" size={13} color={COLORS.secondaryDark} />
            )}
            <Text style={styles.updateBtnText}>
              {checkingUpdate ? 'Checking...' : 'Check for updates'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={showEdit}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEdit(false)}
      >
        <KeyboardAvoidingView
          behavior="padding"
          style={styles.modalBackdrop}
        >
          <Animated.View style={[styles.modalCard, { transform: [{ translateY: editSheetY }] }]}>
            <View {...editPan.panHandlers}>
              <View style={styles.sheetHandle} />
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Edit Profile</Text>
                <TouchableOpacity onPress={() => setShowEdit(false)} hitSlop={8}>
                  <Ionicons name="close" size={22} color={COLORS.text} />
                </TouchableOpacity>
              </View>
            </View>
            <Text style={styles.label}>Full name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={(v) => setName(sanitizeName(v, 50))}
              maxLength={50}
              placeholder="Your full name"
              placeholderTextColor={COLORS.textLight}
            />
            <Text style={styles.label}>Mobile number ({mobile.length}/10)</Text>
            <TextInput
              style={styles.input}
              value={mobile}
              onChangeText={(v) => setMobile(sanitizeDigits(v, 10))}
              keyboardType="number-pad"
              maxLength={10}
              placeholder="10-digit mobile number"
              placeholderTextColor={COLORS.textLight}
            />
            <PrimaryButton
              title="Save Changes"
              onPress={handleSaveProfile}
              loading={savingProfile}
              fullWidth
              style={{ marginTop: 20 }}
            />
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Saved Addresses Manager Modal */}
      <Modal
        visible={showAddresses}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (showAddrForm) setShowAddrForm(false);
          else setShowAddresses(false);
        }}
      >
        <KeyboardAvoidingView
          behavior="padding"
          style={styles.modalBackdrop}
        >
          <Animated.View
            style={[
              styles.modalCard,
              { maxHeight: '88%', transform: [{ translateY: addrSheetY }] },
            ]}
          >
            <View {...addrPan.panHandlers}>
              <View style={styles.sheetHandle} />
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {showAddrForm
                    ? editingAddrId
                      ? 'Edit Address'
                      : 'Add New Address'
                    : 'Saved Addresses'}
                </Text>
                <TouchableOpacity
                  hitSlop={8}
                  onPress={() => {
                    if (showAddrForm) setShowAddrForm(false);
                    else setShowAddresses(false);
                  }}
                >
                  <Ionicons name="close" size={22} color={COLORS.text} />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {!showAddrForm ? (
                <>
                  {savedAddresses.length === 0 ? (
                    <View style={styles.emptyAddr}>
                      <Ionicons name="location-outline" size={30} color={COLORS.border} />
                      <Text style={styles.emptyAddrText}>
                        No saved addresses yet. Add Home, Work, or family addresses for quick checkout.
                      </Text>
                    </View>
                  ) : (
                    savedAddresses.map((a) => (
                      <View
                        key={a.id}
                        style={[styles.addrCard, a.isDefault && styles.addrCardDefault]}
                      >
                        <View style={styles.addrTop}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                            <Text style={styles.addrRecipient} numberOfLines={1}>
                              {a.recipientName || user?.name || 'Customer'}
                            </Text>
                            <View style={styles.addrLabelPill}>
                              <Text style={styles.addrLabelText}>{a.label}</Text>
                            </View>
                          </View>
                          {a.isDefault ? (
                            <Text style={styles.defaultTag}>Default</Text>
                          ) : (
                            <TouchableOpacity onPress={() => setDefaultAddress(a.id)}>
                              <Text style={styles.setDefaultLink}>Set default</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                        <Text style={styles.addrBody}>{formatSavedAddressLine(a)}</Text>
                        {a.phone || user?.mobile ? (
                          <Text style={styles.addrPhone}>+91 {a.phone || user?.mobile}</Text>
                        ) : null}
                        <View style={styles.addrActions}>
                          <TouchableOpacity onPress={() => openEditAddrForm(a)}>
                            <Text style={styles.addrActionText}>Edit</Text>
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => handleDeleteAddress(a.id)}>
                            <Text style={[styles.addrActionText, { color: COLORS.error }]}>
                              Delete
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))
                  )}

                  <PrimaryButton
                    title="Add New Address"
                    icon="add-outline"
                    onPress={openNewAddrForm}
                    fullWidth
                    style={{ marginTop: 14 }}
                  />
                </>
              ) : (
                <>
                  <Text style={styles.label}>Label</Text>
                  <View style={styles.labelChips}>
                    {['Home', 'Work', 'Other'].map((lbl) => (
                      <TouchableOpacity
                        key={lbl}
                        onPress={() => setAddrLabel(lbl)}
                        style={[styles.lblChip, addrLabel === lbl && styles.lblChipActive]}
                      >
                        <Text
                          style={[
                            styles.lblChipText,
                            addrLabel === lbl && { color: '#fff' },
                          ]}
                        >
                          {lbl}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={styles.label}>Recipient name *</Text>
                  <TextInput
                    style={styles.input}
                    value={addrName}
                    onChangeText={(v) => setAddrName(sanitizeName(v, 50))}
                    placeholder="Full name for this address"
                    placeholderTextColor={COLORS.textLight}
                    maxLength={50}
                  />

                  <Text style={styles.label}>Phone number * ({addrPhone.length}/10)</Text>
                  <TextInput
                    style={styles.input}
                    value={addrPhone}
                    onChangeText={(v) => setAddrPhone(sanitizeDigits(v, 10))}
                    keyboardType="number-pad"
                    placeholder="10-digit mobile number"
                    placeholderTextColor={COLORS.textLight}
                    maxLength={10}
                  />

                  <View style={styles.streetLabelRow}>
                    <Text style={styles.label}>Street address *</Text>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={handleUseLiveLocation}
                      disabled={locating}
                      style={styles.liveLocBtn}
                    >
                      <Ionicons name="navigate-outline" size={14} color={COLORS.primary} />
                      <Text style={styles.liveLocText}>
                        {locating ? 'Locating...' : 'Use live location'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <TextInput
                    style={[styles.input, { height: 74, textAlignVertical: 'top', paddingTop: 10 }]}
                    value={addrStreet}
                    onChangeText={setAddrStreet}
                    placeholder="Door no., building, colony, landmark"
                    placeholderTextColor={COLORS.textLight}
                    multiline
                    maxLength={200}
                  />

                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.label}>City *</Text>
                      <TextInput
                        style={styles.input}
                        value={addrCity}
                        onChangeText={(v) => setAddrCity(sanitizeCityState(v, 40))}
                        placeholder="City"
                        placeholderTextColor={COLORS.textLight}
                        maxLength={40}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.label}>Pincode *</Text>
                      <TextInput
                        style={styles.input}
                        value={addrPincode}
                        onChangeText={(v) => setAddrPincode(sanitizeDigits(v, 6))}
                        keyboardType="number-pad"
                        maxLength={6}
                        placeholder="530016"
                        placeholderTextColor={COLORS.textLight}
                      />
                    </View>
                  </View>

                  <Text style={styles.label}>State</Text>
                  <TextInput
                    style={styles.input}
                    value={addrState}
                    onChangeText={(v) => setAddrState(sanitizeCityState(v, 40))}
                    placeholder="State"
                    placeholderTextColor={COLORS.textLight}
                    maxLength={40}
                  />

                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
                    <PrimaryButton
                      title="Cancel"
                      variant="outline"
                      onPress={() => setShowAddrForm(false)}
                      style={{ flex: 0.4 }}
                    />
                    <PrimaryButton
                      title="Save Address"
                      onPress={handleSaveAddress}
                      style={{ flex: 0.6 }}
                    />
                  </View>
                </>
              )}
            </ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { paddingHorizontal: SPACING.xl, paddingTop: 14, paddingBottom: 36 },
  eyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    color: COLORS.secondaryDark,
    letterSpacing: 1.8,
  },
  pageTitle: { fontFamily: FONTS.serif, fontSize: 26, color: COLORS.text, marginBottom: 18 },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingBottom: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: FONTS.serifMedium, fontSize: 22, color: COLORS.primary },
  name: { fontFamily: FONTS.serifMedium, fontSize: 20, color: COLORS.text },
  email: { fontFamily: FONTS.sans, fontSize: 13, color: COLORS.textMuted, marginTop: 1 },
  editLink: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.primary,
    textDecorationLine: 'underline',
  },
  guestCta: {
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  guestSubText: { fontFamily: FONTS.sans, fontSize: 13, color: COLORS.textMuted },
  guestSignupLink: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.primary,
    textDecorationLine: 'underline',
  },
  statsRow: {
    flexDirection: 'row',
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statNum: { fontFamily: FONTS.serifMedium, fontSize: 19, color: COLORS.text },
  statLabel: { fontFamily: FONTS.sans, fontSize: 11.5, color: COLORS.textLight, marginTop: 2 },
  statDivider: { width: StyleSheet.hairlineWidth, backgroundColor: COLORS.border },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  menuSection: {
    marginTop: 4,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 15,
  },
  menuBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.borderLight },
  rowIconWrap: {
    width: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: { fontFamily: FONTS.sansMedium, fontSize: 14.5, color: COLORS.text },
  menuSub: { fontFamily: FONTS.sans, fontSize: 12, color: COLORS.textLight, marginTop: 1 },
  footerWrap: {
    alignItems: 'center',
    marginTop: 24,
    gap: 5,
  },
  footer: {
    fontFamily: FONTS.sans,
    fontSize: 11.5,
    color: COLORS.textLight,
    textAlign: 'center',
  },
  versionText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    color: COLORS.textMuted,
    letterSpacing: 0.3,
  },
  updateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceWarm,
  },
  updateBtnText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.secondaryDark,
  },
  modalBackdrop: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'flex-end' },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: 12,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: { fontFamily: FONTS.serifMedium, fontSize: 20, color: COLORS.text },
  label: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 12,
    marginBottom: 5,
  },
  streetLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  input: {
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    height: 44,
    fontFamily: FONTS.sans,
    fontSize: 14,
    color: COLORS.text,
  },
  emptyAddr: { alignItems: 'center', paddingVertical: 26, paddingHorizontal: 12 },
  emptyAddrText: {
    fontFamily: FONTS.sans,
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 19,
  },
  addrCard: {
    backgroundColor: COLORS.surfaceWarm,
    borderRadius: RADIUS.md,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  addrCardDefault: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  addrTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  addrRecipient: { fontFamily: FONTS.sansSemiBold, fontSize: 13.5, color: COLORS.text },
  addrLabelPill: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  addrLabelText: { fontFamily: FONTS.sansMedium, fontSize: 10.5, color: COLORS.textMuted },
  defaultTag: { fontFamily: FONTS.sansSemiBold, fontSize: 11.5, color: COLORS.success },
  setDefaultLink: { fontFamily: FONTS.sansSemiBold, fontSize: 11.5, color: COLORS.primary },
  addrBody: { fontFamily: FONTS.sans, fontSize: 13, color: COLORS.text, marginTop: 7, lineHeight: 18 },
  addrPhone: { fontFamily: FONTS.sansMedium, fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
  addrActions: { flexDirection: 'row', gap: 18, marginTop: 10 },
  addrActionText: { fontFamily: FONTS.sansSemiBold, fontSize: 12.5, color: COLORS.primary },
  labelChips: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  lblChip: {
    paddingHorizontal: 15,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceWarm,
  },
  lblChipActive: { backgroundColor: COLORS.primaryFill, borderColor: COLORS.primaryFill },
  lblChipText: { fontFamily: FONTS.sansSemiBold, fontSize: 12.5, color: COLORS.text },
  liveLocBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
  },
  liveLocText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.primary,
  },
});
