import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Rect, Text as SvgText } from 'react-native-svg';
import { FONTS } from '../constants/theme';

export const PhonePeBadge: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <Svg width={size} height={size} viewBox="0 0 36 36">
    <Rect width="36" height="36" rx="10" fill="#5F259F" />
    <SvgText
      x="18"
      y="24"
      fontSize="18"
      fontWeight="bold"
      fill="#FFFFFF"
      textAnchor="middle"
    >
      पे
    </SvgText>
  </Svg>
);

export const GooglePayBadge: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <Svg width={size} height={size} viewBox="0 0 36 36">
    <Rect width="36" height="36" rx="10" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth={1.5} />
    <Path
      d="M27.2 18.2c0-.6-.1-1.2-.2-1.8H18v3.5h5.2c-.2 1.2-.9 2.2-1.9 2.9v2.4h3c1.8-1.6 2.9-4 2.9-7z"
      fill="#4285F4"
    />
    <Path
      d="M18 27.6c2.6 0 4.8-.9 6.4-2.3l-3-2.4c-.9.6-2 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1H9.3v2.5c1.6 3.2 4.9 5.3 8.7 5.3z"
      fill="#34A853"
    />
    <Path
      d="M12.4 19.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8v-2.5H9.3C8.7 15 8.4 16.5 8.4 18s.3 3 1 4.3l3-2.5z"
      fill="#FBBC05"
    />
    <Path
      d="M18 12.1c1.4 0 2.7.5 3.7 1.4l2.7-2.7C22.8 9.2 20.6 8.4 18 8.4c-3.8 0-7.1 2.1-8.7 5.3l3.1 2.5c.8-2.4 3-4.1 5.6-4.1z"
      fill="#EA4335"
    />
  </Svg>
);

export const PaytmBadge: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <Svg width={size} height={size} viewBox="0 0 36 36">
    <Rect width="36" height="36" rx="10" fill="#EBF8FD" stroke="#B6E6F9" strokeWidth={1.2} />
    <SvgText
      x="18"
      y="22"
      fontSize="11.5"
      fontWeight="bold"
      fill="#002970"
      textAnchor="middle"
    >
      Paytm
    </SvgText>
    <Rect x="7" y="25" width="22" height="3" rx="1.5" fill="#00BAF2" />
  </Svg>
);

export const BhimBadge: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <Svg width={size} height={size} viewBox="0 0 36 36">
    <Rect width="36" height="36" rx="10" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth={1.5} />
    <Path d="M12 9 L20 18 L12 27 Z" fill="#F47920" />
    <Path d="M18 9 L26 18 L18 27 Z" fill="#00897B" />
  </Svg>
);

export const MastercardBadge: React.FC = () => (
  <Svg width={30} height={20} viewBox="0 0 30 20">
    <Circle cx="11" cy="10" r="7.5" fill="#EB001B" />
    <Circle cx="19" cy="10" r="7.5" fill="#F79E1B" fillOpacity={0.9} />
  </Svg>
);

export const VisaBadge: React.FC = () => (
  <View style={styles.netPill}>
    <Text style={[styles.netText, { color: '#1A1F71' }]}>VISA</Text>
  </View>
);

export const RupayBadge: React.FC = () => (
  <View style={[styles.netPill, { borderColor: '#E5E7EB' }]}>
    <Text style={[styles.netText, { color: '#097969' }]}>RuPay</Text>
  </View>
);

export const BankBadge: React.FC<{ name: string }> = ({ name }) => {
  const palette: Record<string, { bg: string; color: string; short: string }> = {
    SBI: { bg: '#E8F2FC', color: '#1B4F9C', short: 'SBI' },
    HDFC: { bg: '#FDEEEF', color: '#004C8F', short: 'HDFC' },
    ICICI: { bg: '#FFF2E8', color: '#B02A30', short: 'ICICI' },
    Axis: { bg: '#FBEBF1', color: '#97144D', short: 'AXIS' },
    Kotak: { bg: '#FEECEF', color: '#ED1C24', short: 'KMB' },
    'Federal Bank': { bg: '#FFF8E6', color: '#004D99', short: 'FED' },
  };
  const cfg = palette[name] || { bg: '#F3F4F6', color: '#374151', short: name.slice(0, 3).toUpperCase() };
  return (
    <View style={[styles.bankDot, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.bankDotText, { color: cfg.color }]}>{cfg.short}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  netPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  netText: {
    fontFamily: FONTS.sansBold,
    fontSize: 9.5,
    letterSpacing: 0.4,
  },
  bankDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  bankDotText: {
    fontFamily: FONTS.sansBold,
    fontSize: 9.5,
    letterSpacing: 0.3,
  },
});
