import { useTheme } from '../context/ThemeContext';
import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ViewStyle,
  Animated,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import {COLORS, FONTS, RADIUS, ThemeColors} from '../constants/theme';
import { formatINR } from '../constants/config';
import { Design } from '../types';

const FALLBACK_DESIGN_IMAGE =
  'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=700';

interface DesignCardProps {
  design: Design;
  isWishlisted: boolean;
  onPress: () => void;
  onToggleWishlist: () => void;
  style?: ViewStyle;
  compact?: boolean;
}

export const DesignCard: React.FC<DesignCardProps> = ({
  design,
  isWishlisted,
  onPress,
  onToggleWishlist,
  style,
}) => {
  const { colors: COLORS, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS, isDark), [COLORS, isDark]);

  const [imgFailed, setImgFailed] = useState(false);
  const cardScale = useRef(new Animated.Value(1)).current;
  const heartScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    setImgFailed(false);
  }, [design.imageUrl]);

  const rawUrl = design.imageUrl?.trim() || '';
  const isValidUri =
    rawUrl.startsWith('http://') ||
    rawUrl.startsWith('https://') ||
    rawUrl.startsWith('data:image/');
  const imageUri = !imgFailed && isValidUri ? rawUrl : FALLBACK_DESIGN_IMAGE;

  const handleHeartPress = () => {
    Animated.sequence([
      Animated.spring(heartScale, {
        toValue: 1.32,
        useNativeDriver: true,
        speed: 50,
        bounciness: 10,
      }),
      Animated.spring(heartScale, {
        toValue: 1,
        useNativeDriver: true,
        speed: 36,
        bounciness: 6,
      }),
    ]).start();
    onToggleWishlist();
  };

  return (
    <Animated.View style={[styles.card, { transform: [{ scale: cardScale }] }, style]}>
      <Pressable
        onPress={onPress}
        onPressIn={() =>
          Animated.spring(cardScale, {
            toValue: 0.975,
            useNativeDriver: true,
            speed: 45,
            bounciness: 3,
          }).start()
        }
        onPressOut={() =>
          Animated.spring(cardScale, {
            toValue: 1,
            useNativeDriver: true,
            speed: 40,
            bounciness: 4,
          }).start()
        }
      >
        {/* 4:5 portrait fashion ratio */}
        <View style={styles.imageWrap}>
          <Image
            source={{ uri: imageUri }}
            onError={() => setImgFailed(true)}
            style={styles.image}
            contentFit="cover"
            transition={260}
            cachePolicy="memory-disk"
          />

          <Pressable
            onPress={handleHeartPress}
            style={styles.heartBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Animated.View style={{ transform: [{ scale: heartScale }] }}>
              <Ionicons
                name={isWishlisted ? 'heart' : 'heart-outline'}
                size={16}
                color={isWishlisted ? COLORS.primary : COLORS.text}
              />
            </Animated.View>
          </Pressable>
        </View>

        <View style={styles.body}>
          {design.category?.name ? (
            <Text style={styles.category} numberOfLines={1}>
              {design.category.name}
            </Text>
          ) : null}
          <Text style={styles.name} numberOfLines={1}>
            {design.name}
          </Text>
          <Text style={styles.price}>{formatINR(design.price)}</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
};

const makeStyles = (COLORS: ThemeColors, isDark: boolean) => StyleSheet.create({
  card: {
    backgroundColor: 'transparent',
  },
  imageWrap: {
    width: '100%',
    aspectRatio: 0.8,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  heartBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: isDark ? 'rgba(28, 21, 22, 0.84)' : 'rgba(255,255,255,0.92)',
    borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingTop: 8,
    paddingHorizontal: 2,
    gap: 2,
  },
  category: {
    fontFamily: FONTS.sansMedium,
    fontSize: 10,
    color: COLORS.textLight,
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
  name: {
    fontFamily: FONTS.serifRegular,
    fontSize: 14.5,
    color: COLORS.text,
  },
  price: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.primary,
    marginTop: 1,
  },
});
