import { useTheme } from '../../context/ThemeContext';
import React, { useMemo } from 'react';
import { View, Text, FlatList, StyleSheet, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../../context/StoreContext';
import { DesignCard } from '../../components/DesignCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { HeaderBar } from '../../components/HeaderBar';
import {COLORS, FONTS, SPACING, ThemeColors} from '../../constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const WishlistScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const { designs, wishlistIds, toggleWishlist } = useStore();
  const saved = designs.filter((d) => wishlistIds.includes(d.id));

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <HeaderBar
        title="Wishlist"
        subtitle={`${saved.length} saved`}
        onBack={() => navigation.goBack()}
      />
      <FlatList
        data={saved}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        contentContainerStyle={styles.list}
        columnWrapperStyle={{ gap: 12 }}
        renderItem={({ item }) => (
          <DesignCard
            design={item}
            isWishlisted
            onPress={() => navigation.navigate('DesignDetails', { design: item })}
            onToggleWishlist={() => toggleWishlist(item)}
            style={{ width: (SCREEN_WIDTH - 44) / 2, marginBottom: 16 }}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="heart-outline" size={34} color={COLORS.border} />
            <Text style={styles.emptyTitle}>Your wishlist is empty</Text>
            <Text style={styles.emptySub}>
              Tap the heart on any Maggam, Aari, or silk design to save it for later.
            </Text>
            <PrimaryButton
              title="Explore Catalogue"
              onPress={() => navigation.navigate('MainTabs', { screen: 'Catalogue' })}
              style={{ marginTop: 20 }}
            />
          </View>
        }
      />
    </SafeAreaView>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: SPACING.lg, flexGrow: 1 },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 90,
    paddingHorizontal: 32,
  },
  emptyTitle: { fontFamily: FONTS.serifMedium, fontSize: 21, color: COLORS.text, marginTop: 12 },
  emptySub: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
});
