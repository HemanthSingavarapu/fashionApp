import { useTheme } from '../context/ThemeContext';
import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Line, Circle, Text as SvgText } from 'react-native-svg';
import {COLORS, FONTS, RADIUS, ThemeColors} from '../constants/theme';

export const MeasurementGuideSVG: React.FC = () => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  return (
    <View style={styles.wrap}>
      <Svg width="100%" height={220} viewBox="0 0 320 220">
        {/* Stylized blouse silhouette outline */}
        <Path
          d="M 110 42 L 210 42 L 245 78 L 218 96 L 204 78 L 198 168 L 122 168 L 116 78 L 102 96 L 75 78 Z"
          fill={COLORS.primarySoft}
          stroke={COLORS.primary}
          strokeWidth={2}
        />
        {/* Neck */}
        <Path d="M 136 42 Q 160 76 184 42" fill={COLORS.surface} stroke={COLORS.primary} strokeWidth={1.8} />

        {/* 1. Shoulder line */}
        <Line x1="110" y1="30" x2="210" y2="30" stroke="#B45309" strokeWidth={2} strokeDasharray="4,2" />
        <Circle cx="160" cy="30" r="9" fill="#B45309" />
        <SvgText x="160" y="34" fontSize="10" fontWeight="bold" fill="#fff" textAnchor="middle">
          1
        </SvgText>

        {/* 2. Bust line */}
        <Line x1="117" y1="108" x2="203" y2="108" stroke="#2F5D50" strokeWidth={2} strokeDasharray="4,2" />
        <Circle cx="160" cy="108" r="9" fill="#2F5D50" />
        <SvgText x="160" y="112" fontSize="10" fontWeight="bold" fill="#fff" textAnchor="middle">
          2
        </SvgText>

        {/* 3. Waist line */}
        <Line x1="122" y1="156" x2="198" y2="156" stroke="#1E7A3E" strokeWidth={2} strokeDasharray="4,2" />
        <Circle cx="160" cy="156" r="9" fill="#1E7A3E" />
        <SvgText x="160" y="160" fontSize="10" fontWeight="bold" fill="#fff" textAnchor="middle">
          3
        </SvgText>

        {/* 4. Blouse length */}
        <Line x1="258" y1="42" x2="258" y2="168" stroke="#1D4ED8" strokeWidth={2} strokeDasharray="4,2" />
        <Circle cx="258" cy="105" r="9" fill="#1D4ED8" />
        <SvgText x="258" y="109" fontSize="10" fontWeight="bold" fill="#fff" textAnchor="middle">
          4
        </SvgText>

        {/* 5. Sleeve length */}
        <Line x1="70" y1="74" x2="96" y2="48" stroke="#4D7C6E" strokeWidth={2} strokeDasharray="4,2" />
        <Circle cx="72" cy="54" r="9" fill="#4D7C6E" />
        <SvgText x="72" y="58" fontSize="10" fontWeight="bold" fill="#fff" textAnchor="middle">
          5
        </SvgText>

        {/* 6. Armhole */}
        <Circle cx="208" cy="86" r="10" fill="none" stroke="#D4AF37" strokeWidth={2} />
        <Circle cx="228" cy="112" r="9" fill="#A8871E" />
        <SvgText x="228" y="116" fontSize="10" fontWeight="bold" fill="#fff" textAnchor="middle">
          6
        </SvgText>

        {/* 7. Neck Depth */}
        <Line x1="160" y1="44" x2="160" y2="72" stroke="#C92A2A" strokeWidth={2} />
        <Circle cx="160" cy="60" r="9" fill="#C92A2A" />
        <SvgText x="160" y="64" fontSize="10" fontWeight="bold" fill="#fff" textAnchor="middle">
          7
        </SvgText>

        <SvgText x="160" y="198" fontSize="11" fill={COLORS.textMuted} textAnchor="middle">
          All measurements in inches (snug, not tight)
        </SvgText>
      </Svg>

      <View style={styles.legend}>
        {[
          { n: '1', label: 'Shoulder width', color: '#B45309' },
          { n: '2', label: 'Full Bust round', color: '#2F5D50' },
          { n: '3', label: 'Under-bust Waist', color: '#1E7A3E' },
          { n: '4', label: 'Blouse Length', color: '#1D4ED8' },
          { n: '5', label: 'Sleeve Length', color: '#4D7C6E' },
          { n: '6', label: 'Armhole Round', color: '#A8871E' },
          { n: '7', label: 'Front / Back Neck', color: '#C92A2A' },
        ].map((item) => (
          <View key={item.n} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: item.color }]}>
              <Text style={styles.dotText}>{item.n}</Text>
            </View>
            <Text style={styles.legendText}>{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  wrap: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
    justifyContent: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surfaceWarm,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotText: {
    color: '#fff',
    fontSize: 9.5,
    fontFamily: FONTS.sansBold,
  },
  legendText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    color: COLORS.textMuted,
  },
});
