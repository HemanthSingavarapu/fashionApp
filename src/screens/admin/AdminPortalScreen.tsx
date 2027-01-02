import { useTheme } from '../../context/ThemeContext';
import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from 'react-native';
import { showAtelierPrompt } from '../../components/AtelierPrompt';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { HeaderBar } from '../../components/HeaderBar';
import { PrimaryButton } from '../../components/PrimaryButton';
import {
  APP_CONFIG,
  ORDER_STAGES,
  formatINR,
  formatStatusLabel,
} from '../../constants/config';
import {COLORS, FONTS, RADIUS, SPACING, ThemeColors} from '../../constants/theme';
import { sanitizeDecimal, validatePrice, validateImageUrl } from '../../utils/validators';

export const AdminPortalScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const { user } = useAuth();
  const {
    allOrders,
    designs,
    categories,
    banners,
    refreshAllAdminOrders,
    adminVerifyPayment,
    adminRejectPayment,
    adminUpdateOrderStatus,
    adminAddCategory,
    adminUpdateCategory,
    adminDeleteCategory,
    adminAddDesign,
    adminUpdateDesign,
    adminDeleteDesign,
    adminAddBanner,
    adminDeleteBanner,
  } = useStore();

  const [tab, setTab] = useState<'ORDERS' | 'DESIGNS' | 'BANNERS'>('ORDERS');

  // Design form state (supports Add + Edit)
  const [editingDesignId, setEditingDesignId] = useState<number | null>(null);
  const [designName, setDesignName] = useState('');
  const [designPrice, setDesignPrice] = useState('');
  const [designDesc, setDesignDesc] = useState('');
  const [designCatId, setDesignCatId] = useState<number | null>(categories[0]?.id ?? null);
  const [designImageUrl, setDesignImageUrl] = useState(
    'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=900'
  );
  const [pixabayQuery, setPixabayQuery] = useState('indian bridal saree blouse');
  const [pixabayResults, setPixabayResults] = useState<string[]>([]);
  const [searchingPixabay, setSearchingPixabay] = useState(false);

  // Category form state (supports Add + Edit)
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // New Banner state
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerSub, setBannerSub] = useState('');
  const [bannerBadge, setBannerBadge] = useState('New Arrival');
  const [bannerImg, setBannerImg] = useState(
    'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&q=80&w=1000'
  );

  // Reject payment modal state
  const [rejectOrderId, setRejectOrderId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState('UTR not found in bank statement');

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      refreshAllAdminOrders();
    }
  }, [user?.role, refreshAllAdminOrders]);

  useEffect(() => {
    if (designCatId == null && categories.length > 0) {
      setDesignCatId(categories[0].id);
    }
  }, [categories, designCatId]);

  if (user?.role !== 'ADMIN') {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <HeaderBar title="Admin Portal" onBack={() => navigation.goBack()} />
        <View style={styles.empty}>
          <Ionicons name="lock-closed-outline" size={38} color={COLORS.border} />
          <Text style={styles.emptyTitle}>Restricted Access</Text>
          <Text style={styles.emptyText}>
            Admin Portal is available only to authorized boutique administrators.
          </Text>
          <PrimaryButton title="Go Back" onPress={() => navigation.goBack()} style={{ marginTop: 16 }} />
        </View>
      </SafeAreaView>
    );
  }

  const handlePixabaySearch = async () => {
    if (!APP_CONFIG.pixabayApiKey) {
      showAtelierPrompt(
        'Pixabay API Key Needed',
        'Add EXPO_PUBLIC_PIXABAY_KEY in your .env file to fetch live Pixabay photos. You can also paste any direct image URL below.',
        [
          {
            text: 'Use Curated Presets',
            onPress: () =>
              setPixabayResults([
                'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=900',
                'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&q=80&w=900',
                'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&q=80&w=900',
                'https://images.unsplash.com/photo-1605763240000-7e93b172d754?auto=format&fit=crop&q=80&w=900',
              ]),
          },
          { text: 'OK' },
        ]
      );
      return;
    }
    setSearchingPixabay(true);
    try {
      const res = await axios.get('https://pixabay.com/api/', {
        params: {
          key: APP_CONFIG.pixabayApiKey,
          q: pixabayQuery,
          image_type: 'photo',
          per_page: 8,
        },
      });
      const urls = (res.data?.hits || []).map((h: any) => h.webformatURL as string);
      setPixabayResults(urls);
    } catch {
      showAtelierPrompt('Search Failed', 'Could not reach Pixabay right now.');
    } finally {
      setSearchingPixabay(false);
    }
  };

  const resetDesignForm = () => {
    setEditingDesignId(null);
    setDesignName('');
    setDesignPrice('');
    setDesignDesc('');
  };

  const handlePublishDesign = async () => {
    if (designName.trim().length < 3) {
      showAtelierPrompt('Invalid Name', 'Design name must be at least 3 characters.');
      return;
    }
    const priceErr = validatePrice(designPrice);
    if (priceErr) {
      showAtelierPrompt('Invalid Price', priceErr);
      return;
    }
    const urlErr = validateImageUrl(designImageUrl, true);
    if (urlErr) {
      showAtelierPrompt('Invalid Image URL', urlErr);
      return;
    }
    const payload = {
      name: designName.trim(),
      price: Number(designPrice),
      description: designDesc.trim() || 'Handcrafted custom blouse design from Ammaji Fashions.',
      imageUrl: designImageUrl.trim(),
      categoryId: designCatId,
      featured: true,
    };
    const res = editingDesignId
      ? await adminUpdateDesign(editingDesignId, payload)
      : await adminAddDesign(payload);
    if (res.success) {
      const wasEdit = Boolean(editingDesignId);
      resetDesignForm();
      showAtelierPrompt(
        wasEdit ? 'Design Updated' : 'Published Live',
        wasEdit
          ? 'Changes synced across Home & Catalogue.'
          : 'New design is now live across Home & Catalogue.'
      );
    } else {
      showAtelierPrompt('Save Failed', res.error || 'Could not save design.');
    }
  };

  const handleDeleteDesign = (id: number, name: string) => {
    showAtelierPrompt('Delete Design', `Remove "${name}" from the catalogue?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const res = await adminDeleteDesign(id);
          if (!res.success) showAtelierPrompt('Delete Failed', res.error || 'Could not delete design.');
        },
      },
    ]);
  };

  const handleAddCategory = async () => {
    if (catName.trim().length < 2) {
      showAtelierPrompt('Invalid Category', 'Category name must be at least 2 characters.');
      return;
    }
    const res = editingCatId
      ? await adminUpdateCategory(editingCatId, catName.trim(), catDesc.trim())
      : await adminAddCategory(catName.trim(), catDesc.trim());
    if (res.success) {
      const wasEdit = Boolean(editingCatId);
      setEditingCatId(null);
      setCatName('');
      setCatDesc('');
      showAtelierPrompt(wasEdit ? 'Category Updated' : 'Category Added', 'Synced across storefront.');
    } else {
      showAtelierPrompt('Error', res.error || 'Could not save category.');
    }
  };

  const handleDeleteCategory = (id: number, name: string) => {
    showAtelierPrompt('Delete Category', `Remove "${name}" category?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const res = await adminDeleteCategory(id);
          if (!res.success) showAtelierPrompt('Delete Failed', res.error || 'Could not delete category.');
        },
      },
    ]);
  };

  const handleAddBanner = async () => {
    if (bannerTitle.trim().length < 3) {
      showAtelierPrompt('Title Required', 'Please enter a banner headline (min 3 characters).');
      return;
    }
    const urlErr = validateImageUrl(bannerImg, true);
    if (urlErr) {
      showAtelierPrompt('Invalid Image URL', urlErr);
      return;
    }
    const res = await adminAddBanner({
      badge: bannerBadge.trim() || 'New Campaign',
      title: bannerTitle.trim(),
      subtitle: bannerSub.trim() || 'Custom stitched at our Visakhapatnam atelier.',
      ctaLabel: 'Explore Designs',
      ctaRoute: 'Catalogue',
      imageUrl: bannerImg.trim(),
      accentColor: COLORS.secondary,
    });
    if (!res.success) {
      showAtelierPrompt('Error', res.error || 'Could not publish banner.');
      return;
    }
    setBannerTitle('');
    setBannerSub('');
    showAtelierPrompt('Banner Published', 'The Home carousel has been updated.');
  };

  const handleDeleteBanner = (id: string) => {
    showAtelierPrompt('Remove Banner', 'Delete this campaign banner from the Home carousel?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const res = await adminDeleteBanner(id);
          if (!res.success) {
            showAtelierPrompt('Delete Failed', res.error || 'Could not delete banner.');
          }
        },
      },
    ]);
  };

  const confirmRejectPayment = async () => {
    if (rejectOrderId == null) return;
    const reason = rejectReason.trim() || 'UTR not found in bank statement';
    const res = await adminRejectPayment(rejectOrderId, reason);
    setRejectOrderId(null);
    if (!res.success) {
      showAtelierPrompt('Error', res.error || 'Could not reject payment.');
      return;
    }
    showAtelierPrompt('Rejected', 'Customer can retry UTR submission.');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar
        title="Admin Portal"
        subtitle="Orders • UTR Verification • Catalogue"
        onBack={() => navigation.goBack()}
      />

      <View style={styles.tabs}>
        {(['ORDERS', 'DESIGNS', 'BANNERS'] as const).map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setTab(t)}
            style={[styles.tabBtn, tab === t && styles.tabBtnActive]}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'ORDERS' ? `Orders (${allOrders.length})` : t === 'DESIGNS' ? 'Designs' : 'Carousel'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <KeyboardAvoidingView
        behavior="padding"
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {tab === 'ORDERS' ? (
            allOrders.length === 0 ? (
              <View style={styles.empty}>
                <Ionicons name="clipboard-outline" size={38} color={COLORS.border} />
                <Text style={styles.emptyText}>No orders yet. Place a test order to manage it here.</Text>
              </View>
            ) : (
              allOrders.map((order) => {
                const isCounter = Boolean(
                  order.transactionNumber?.startsWith('CASHCTR') ||
                    order.transactionNumber?.startsWith('COUNTER-')
                );
                const isWhatsAppProof = Boolean(
                  order.transactionNumber?.startsWith('WAPROOF')
                );
                const needsVerify =
                  order.paymentStatus === 'UNDER_REVIEW' ||
                  order.paymentStatus === 'PENDING' ||
                  order.orderStatus === 'ORDER_PLACED' ||
                  order.orderStatus === 'PAYMENT_UNDER_REVIEW' ||
                  order.orderStatus === 'PAYMENT_REJECTED';
                const currentIdx = ORDER_STAGES.findIndex((s) => s.key === order.orderStatus);
                const canAdvance =
                  !needsVerify &&
                  currentIdx >= 0 &&
                  currentIdx < ORDER_STAGES.length - 1 &&
                  order.orderStatus !== 'CANCELLED' &&
                  order.orderStatus !== 'DELIVERED';
                const nextStage = canAdvance ? ORDER_STAGES[currentIdx + 1] : null;

                return (
                  <View key={order.id} style={styles.card}>
                    <View style={styles.rowBetween}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <Text style={styles.orderNo}>#{order.orderNumber}</Text>
                        {isCounter ? (
                          <View style={styles.counterBadge}>
                            <Ionicons name="storefront-outline" size={11} color={COLORS.warning} />
                            <Text style={styles.counterBadgeText}>Cash at Counter</Text>
                          </View>
                        ) : isWhatsAppProof ? (
                          <View style={[styles.counterBadge, { backgroundColor: COLORS.successSoft, borderColor: COLORS.whatsapp }]}>
                            <Ionicons name="logo-whatsapp" size={11} color={COLORS.whatsapp} />
                            <Text style={[styles.counterBadgeText, { color: COLORS.whatsapp }]}>
                              WhatsApp Proof
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.statusPill}>{formatStatusLabel(order.orderStatus)}</Text>
                    </View>
                    <Text style={styles.designTitle}>
                      {order.design?.name || order.customDesignName || 'Custom Blouse'}
                    </Text>
                    <Text style={styles.meta}>
                      {order.user?.name || 'Customer'} • {formatINR(order.amount)} • Ref:{' '}
                      <Text style={{ color: COLORS.primary, fontFamily: FONTS.sansSemiBold }}>
                        {order.transactionNumber || 'Pending'}
                      </Text>
                    </Text>

                    {needsVerify && order.orderStatus !== 'CANCELLED' ? (
                      <View style={styles.btnRow}>
                        <PrimaryButton
                          title={
                            isCounter
                              ? 'Mark Cash Received'
                              : isWhatsAppProof
                              ? 'Confirm Payment'
                              : 'Verify UTR'
                          }
                          icon={isCounter ? 'cash-outline' : 'checkmark-circle-outline'}
                          size="sm"
                          style={{ flex: 1 }}
                          onPress={async () => {
                            const res = await adminVerifyPayment(order.id);
                            if (!res.success) {
                              showAtelierPrompt('Error', res.error || 'Payment verification failed.');
                              return;
                            }
                            showAtelierPrompt(
                              isCounter ? 'Cash Received' : 'Verified',
                              isCounter
                                ? `Order #${order.orderNumber} marked paid at counter.`
                                : `Order #${order.orderNumber} payment confirmed.`
                            );
                          }}
                        />
                        <PrimaryButton
                          title="Reject"
                          variant="danger"
                          size="sm"
                          style={{ flex: 0.55 }}
                          onPress={() => {
                            setRejectReason('UTR not found in bank statement');
                            setRejectOrderId(order.id);
                          }}
                        />
                      </View>
                    ) : null}

                    {nextStage ? (
                      <PrimaryButton
                        title={`Advance → ${nextStage.shortLabel}`}
                        variant="secondary"
                        icon="arrow-forward-circle-outline"
                        size="sm"
                        fullWidth
                        style={{ marginTop: 8 }}
                        onPress={async () => {
                          const res = await adminUpdateOrderStatus(
                            order.id,
                            nextStage.key,
                            nextStage.desc
                          );
                          if (!res.success) {
                            showAtelierPrompt('Update Failed', res.error || 'Could not update order status.');
                          }
                        }}
                      />
                    ) : null}
                  </View>
                );
              })
            )
          ) : null}

          {tab === 'DESIGNS' ? (
            <>
              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardHeading}>
                    {editingDesignId ? 'Edit design' : 'Publish new blouse design'}
                  </Text>
                  {editingDesignId ? (
                    <TouchableOpacity onPress={resetDesignForm}>
                      <Text style={{ fontFamily: FONTS.sansSemiBold, fontSize: 12, color: COLORS.textMuted }}>
                        Cancel
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
                <Text style={styles.label}>Design name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Royal Kanchipuram Maggam"
                  placeholderTextColor={COLORS.textLight}
                  value={designName}
                  onChangeText={setDesignName}
                  maxLength={80}
                />
                <Text style={styles.label}>Price (₹) *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 3200"
                  placeholderTextColor={COLORS.textLight}
                  keyboardType="decimal-pad"
                  value={designPrice}
                  onChangeText={(v) => setDesignPrice(sanitizeDecimal(v, 8))}
                  maxLength={8}
                />
                <Text style={styles.label}>Category</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 4 }}>
                  {categories.map((c) => (
                    <TouchableOpacity
                      key={c.id}
                      onPress={() => setDesignCatId(c.id)}
                      style={[
                        styles.chip,
                        designCatId === c.id && {
                          backgroundColor: COLORS.primaryFill,
                          borderColor: COLORS.primaryFill,
                        },
                      ]}
                    >
                      <Text
                        style={[styles.chipText, designCatId === c.id && { color: '#fff' }]}
                      >
                        {c.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <Text style={styles.label}>Fetch photo via Pixabay</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    value={pixabayQuery}
                    onChangeText={setPixabayQuery}
                    placeholder="Search silk blouse..."
                    placeholderTextColor={COLORS.textLight}
                  />
                  <PrimaryButton title="Fetch" size="sm" onPress={handlePixabaySearch} />
                </View>
                {searchingPixabay ? (
                  <ActivityIndicator color={COLORS.primary} style={{ marginTop: 8 }} />
                ) : null}
                {pixabayResults.length > 0 ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
                    {pixabayResults.map((url) => (
                      <TouchableOpacity key={url} onPress={() => setDesignImageUrl(url)}>
                        <Image
                          source={{ uri: url }}
                          style={[
                            styles.thumb,
                            designImageUrl === url && { borderColor: COLORS.primary, borderWidth: 2 },
                          ]}
                        />
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                ) : null}

                <Text style={styles.label}>Image URL</Text>
                <TextInput
                  style={styles.input}
                  value={designImageUrl}
                  onChangeText={setDesignImageUrl}
                  autoCapitalize="none"
                />
                {designImageUrl.trim().startsWith('http') ? (
                  <Image
                    source={{ uri: designImageUrl.trim() }}
                    style={styles.previewImg}
                    contentFit="cover"
                  />
                ) : null}

                <Text style={styles.label}>Description</Text>
                <TextInput
                  style={[styles.input, { height: 74, textAlignVertical: 'top', paddingTop: 10 }]}
                  value={designDesc}
                  onChangeText={setDesignDesc}
                  multiline
                  maxLength={500}
                  placeholder="Embroidery details, sleeve type, zari border..."
                  placeholderTextColor={COLORS.textLight}
                />

                <PrimaryButton
                  title={editingDesignId ? 'Save Design Changes' : 'Publish Design'}
                  icon={editingDesignId ? 'checkmark-outline' : 'cloud-upload-outline'}
                  onPress={handlePublishDesign}
                  fullWidth
                  style={{ marginTop: 14 }}
                />
              </View>

              <View style={styles.card}>
                <Text style={styles.cardHeading}>Existing designs ({designs.length})</Text>
                {designs.map((d) => (
                  <View key={d.id} style={styles.bannerRow}>
                    <Image
                      source={{
                        uri:
                          d.imageUrl ||
                          'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=200',
                      }}
                      style={{ width: 42, height: 48, borderRadius: RADIUS.sm, marginRight: 10, backgroundColor: COLORS.surfaceElevated }}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.bannerTitle} numberOfLines={1}>{d.name}</Text>
                      <Text style={styles.meta}>
                        {formatINR(d.price)}{d.category?.name ? ` • ${d.category.name}` : ''}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => {
                        setEditingDesignId(d.id);
                        setDesignName(d.name);
                        setDesignPrice(String(d.price));
                        setDesignDesc(d.description || '');
                        setDesignCatId(d.categoryId ?? categories[0]?.id ?? null);
                        setDesignImageUrl(d.imageUrl || '');
                      }}
                      hitSlop={8}
                      style={{ marginRight: 12 }}
                    >
                      <Ionicons name="create-outline" size={19} color={COLORS.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDeleteDesign(d.id, d.name)} hitSlop={8}>
                      <Ionicons name="trash-outline" size={19} color={COLORS.error} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>

              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardHeading}>
                    {editingCatId ? 'Edit category' : 'Categories'}
                  </Text>
                  {editingCatId ? (
                    <TouchableOpacity
                      onPress={() => {
                        setEditingCatId(null);
                        setCatName('');
                        setCatDesc('');
                      }}
                    >
                      <Text style={{ fontFamily: FONTS.sansSemiBold, fontSize: 12, color: COLORS.textMuted }}>
                        Cancel
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
                <TextInput
                  style={[styles.input, { marginTop: 8 }]}
                  placeholder="Category name (e.g. Kasavu Bridal)"
                  placeholderTextColor={COLORS.textLight}
                  value={catName}
                  onChangeText={setCatName}
                  maxLength={40}
                />
                <TextInput
                  style={[styles.input, { marginTop: 8 }]}
                  placeholder="Short description"
                  placeholderTextColor={COLORS.textLight}
                  value={catDesc}
                  onChangeText={setCatDesc}
                  maxLength={200}
                />
                <PrimaryButton
                  title={editingCatId ? 'Save Category' : 'Add Category'}
                  variant="outline"
                  onPress={handleAddCategory}
                  fullWidth
                  style={{ marginTop: 12, marginBottom: 12 }}
                />
                {categories.map((c) => (
                  <View key={c.id} style={styles.bannerRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.bannerTitle}>{c.name}</Text>
                      {c.description ? <Text style={styles.meta}>{c.description}</Text> : null}
                    </View>
                    <TouchableOpacity
                      onPress={() => {
                        setEditingCatId(c.id);
                        setCatName(c.name);
                        setCatDesc(c.description || '');
                      }}
                      hitSlop={8}
                      style={{ marginRight: 12 }}
                    >
                      <Ionicons name="create-outline" size={18} color={COLORS.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDeleteCategory(c.id, c.name)} hitSlop={8}>
                      <Ionicons name="trash-outline" size={18} color={COLORS.error} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            </>
          ) : null}

          {tab === 'BANNERS' ? (
            <>
              <View style={styles.card}>
                <Text style={styles.cardHeading}>Publish carousel banner</Text>
                <Text style={styles.label}>Badge label</Text>
                <TextInput
                  style={styles.input}
                  value={bannerBadge}
                  onChangeText={setBannerBadge}
                  maxLength={30}
                />
                <Text style={styles.label}>Headline *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Wedding Season — Custom Maggam"
                  placeholderTextColor={COLORS.textLight}
                  value={bannerTitle}
                  onChangeText={setBannerTitle}
                  maxLength={80}
                />
                <Text style={styles.label}>Subtitle</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Book custom Maggam work with 20% advance"
                  placeholderTextColor={COLORS.textLight}
                  value={bannerSub}
                  onChangeText={setBannerSub}
                  maxLength={160}
                />
                <Text style={styles.label}>Banner image URL</Text>
                <TextInput
                  style={styles.input}
                  value={bannerImg}
                  onChangeText={setBannerImg}
                  autoCapitalize="none"
                />
                {bannerImg.trim().startsWith('http') ? (
                  <Image
                    source={{ uri: bannerImg.trim() }}
                    style={styles.previewImg}
                    contentFit="cover"
                  />
                ) : null}
                <PrimaryButton
                  title="Publish to Home Carousel"
                  icon="add-outline"
                  onPress={handleAddBanner}
                  fullWidth
                  style={{ marginTop: 14 }}
                />
              </View>

              <View style={styles.card}>
                <Text style={styles.cardHeading}>Active banners ({banners.length})</Text>
                {banners.map((b) => (
                  <View key={b.id} style={styles.bannerRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.bannerTitle}>{b.title}</Text>
                      <Text style={styles.meta}>{b.badge}</Text>
                    </View>
                    {b.localAsset ? (
                      <Text style={styles.defaultTag}>Built-in</Text>
                    ) : (
                      <TouchableOpacity onPress={() => handleDeleteBanner(b.id)} hitSlop={8}>
                        <Ionicons name="trash-outline" size={19} color={COLORS.error} />
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
              </View>
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Reject Payment Reason Modal */}
      <Modal
        visible={rejectOrderId != null}
        transparent
        animationType="fade"
        onRequestClose={() => setRejectOrderId(null)}
      >
        <KeyboardAvoidingView
          behavior="padding"
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <Text style={styles.cardHeading}>Reject Payment</Text>
            <Text style={styles.meta}>Provide a short reason for the customer:</Text>
            <TextInput
              style={[styles.input, { marginVertical: 12 }]}
              value={rejectReason}
              onChangeText={setRejectReason}
              placeholder="UTR mismatch or not received"
              placeholderTextColor={COLORS.textLight}
              maxLength={120}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <PrimaryButton
                title="Cancel"
                variant="outline"
                onPress={() => setRejectOrderId(null)}
                style={{ flex: 1 }}
              />
              <PrimaryButton
                title="Reject"
                variant="danger"
                onPress={confirmRejectPayment}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  tabs: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabBtnActive: { borderBottomColor: COLORS.primary },
  tabText: { fontFamily: FONTS.sansMedium, fontSize: 12.5, color: COLORS.textLight },
  tabTextActive: { color: COLORS.primary, fontFamily: FONTS.sansSemiBold },
  scroll: { padding: SPACING.lg, gap: 12, paddingBottom: 40 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeading: { fontFamily: FONTS.serifMedium, fontSize: 18, color: COLORS.text, marginBottom: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderNo: { fontFamily: FONTS.sansSemiBold, fontSize: 14, color: COLORS.primary },
  statusPill: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
    color: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  counterBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.warningSoft,
  },
  counterBadgeText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    color: COLORS.warning,
  },
  designTitle: { fontFamily: FONTS.serifMedium, fontSize: 16, color: COLORS.text, marginTop: 6 },
  meta: { fontFamily: FONTS.sans, fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  label: { fontFamily: FONTS.sansMedium, fontSize: 12, color: COLORS.textMuted, marginTop: 10, marginBottom: 4 },
  input: {
    backgroundColor: COLORS.surfaceWarm,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    height: 44,
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: COLORS.text,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceWarm,
    marginRight: 8,
  },
  chipText: { fontFamily: FONTS.sansMedium, fontSize: 12, color: COLORS.text },
  thumb: { width: 70, height: 70, borderRadius: RADIUS.sm, marginRight: 8, backgroundColor: COLORS.surfaceElevated },
  previewImg: {
    width: '100%',
    height: 130,
    borderRadius: RADIUS.sm,
    marginTop: 8,
    backgroundColor: COLORS.surfaceElevated,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderLight,
  },
  bannerTitle: { fontFamily: FONTS.sansSemiBold, fontSize: 13.5, color: COLORS.text },
  defaultTag: { fontFamily: FONTS.sansMedium, fontSize: 11, color: COLORS.textLight },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60, paddingHorizontal: 28 },
  emptyTitle: { fontFamily: FONTS.serifMedium, fontSize: 20, color: COLORS.text, marginTop: 10 },
  emptyText: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: COLORS.textMuted,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 20,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: 20,
  },
});
