import { useTheme } from '../context/ThemeContext';
import React, { useEffect, useRef, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Animated } from 'react-native';
import Svg, {
  Path,
  Polygon,
  Line,
  Circle,
  Ellipse,
  G,
  Defs,
  LinearGradient,
  Stop,
} from 'react-native-svg';
import { COLOR_SWATCHES, ColorSwatch } from '../constants/studioOptions';
import {COLORS, FONTS, RADIUS, ThemeColors} from '../constants/theme';

interface BlousePreviewSVGProps {
  frontNeck: string;
  backDesign: string;
  sleeveStyle: string;
  padding: boolean;
  piping: string;
  activeView: 'front' | 'back';
  onViewChange: (view: 'front' | 'back') => void;
  selectedColor: string;
  onColorChange: (colorName: string) => void;
}

export const BlousePreviewSVG: React.FC<BlousePreviewSVGProps> = ({
  frontNeck,
  backDesign,
  sleeveStyle,
  padding,
  piping,
  activeView,
  onViewChange,
  selectedColor,
  onColorChange,
}) => {
  const { colors: COLORS } = useTheme();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);

  const swatch: ColorSwatch =
    COLOR_SWATCHES.find((c) => c.name === selectedColor) || COLOR_SWATCHES[0];

  const viewFade = useRef(new Animated.Value(1)).current;
  const viewScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    viewFade.setValue(0.35);
    viewScale.setValue(0.96);
    Animated.parallel([
      Animated.timing(viewFade, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }),
      Animated.spring(viewScale, {
        toValue: 1,
        useNativeDriver: true,
        speed: 28,
        bounciness: 4,
      }),
    ]).start();
  }, [activeView, viewFade, viewScale]);

  const hasGoldPiping = piping === 'Gold Zari Contrast Piping';
  const pipingStroke = hasGoldPiping ? '#F5B82E' : 'rgba(255,255,255,0.45)';
  const pipingWidth = hasGoldPiping ? 3.2 : 1.5;

  const renderSleeves = () => {
    switch (sleeveStyle) {
      case 'Elbow Length with Border':
        return (
          <G>
            <Polygon points="135,112 72,202 108,215 152,144" fill={swatch.hex} />
            <Polygon
              points="78,194 72,202 108,215 114,207"
              fill="#E6B422"
              stroke="#9E730B"
              strokeWidth={1}
            />
            <Polygon points="265,112 328,202 292,215 248,144" fill={swatch.hex} />
            <Polygon
              points="322,194 328,202 292,215 286,207"
              fill="#E6B422"
              stroke="#9E730B"
              strokeWidth={1}
            />
          </G>
        );
      case 'Classic Short Sleeves (5")':
        return (
          <G>
            <Polygon
              points="135,112 98,158 130,170 152,144"
              fill={swatch.hex}
              stroke={pipingStroke}
              strokeWidth={hasGoldPiping ? 2 : 0}
            />
            <Polygon
              points="265,112 302,158 270,170 248,144"
              fill={swatch.hex}
              stroke={pipingStroke}
              strokeWidth={hasGoldPiping ? 2 : 0}
            />
          </G>
        );
      case 'Puff / Princess Balloon Sleeves':
        return (
          <G>
            <Path
              d="M 136 112 C 92 92, 76 145, 98 166 L 136 158 L 152 138 Z"
              fill={swatch.hex}
              stroke={swatch.darkHex}
              strokeWidth={1}
            />
            <Polygon points="98,160 134,154 134,164 98,170" fill="#E6B422" />
            <Path
              d="M 264 112 C 308 92, 324 145, 302 166 L 264 158 L 248 138 Z"
              fill={swatch.hex}
              stroke={swatch.darkHex}
              strokeWidth={1}
            />
            <Polygon points="302,160 266,154 266,164 302,170" fill="#E6B422" />
          </G>
        );
      case 'Full Length Sheer Sleeves':
        return (
          <G>
            <Polygon
              points="135,112 60,256 90,266 152,144"
              fill={swatch.hex}
              fillOpacity={0.55}
              stroke={pipingStroke}
              strokeWidth={1.5}
            />
            <Polygon points="60,252 90,262 87,270 57,260" fill="#E6B422" />
            <Polygon
              points="265,112 340,256 310,266 248,144"
              fill={swatch.hex}
              fillOpacity={0.55}
              stroke={pipingStroke}
              strokeWidth={1.5}
            />
            <Polygon points="340,252 310,262 313,270 343,260" fill="#E6B422" />
          </G>
        );
      case 'Sleeveless / Wide Straps':
      default:
        return (
          <G>
            <Path
              d="M 142 110 C 134 128, 134 146, 146 164"
              fill="none"
              stroke={pipingStroke}
              strokeWidth={pipingWidth}
            />
            <Path
              d="M 258 110 C 266 128, 266 146, 254 164"
              fill="none"
              stroke={pipingStroke}
              strokeWidth={pipingWidth}
            />
          </G>
        );
    }
  };

  const renderFrontNeck = () => {
    switch (frontNeck) {
      case 'Sweetheart Neck':
        return (
          <Path
            d="M 155 108 C 172 134, 185 162, 200 172 C 215 162, 228 134, 245 108"
            fill="#F9E5D2"
            stroke={pipingStroke}
            strokeWidth={pipingWidth}
          />
        );
      case 'Royal Boat Neck':
        return (
          <Path
            d="M 138 110 Q 200 138 262 110"
            fill="#F9E5D2"
            stroke={pipingStroke}
            strokeWidth={pipingWidth}
          />
        );
      case 'Deep V Plunge':
        return (
          <Path
            d="M 164 108 L 200 186 L 236 108"
            fill="#F9E5D2"
            stroke={pipingStroke}
            strokeWidth={pipingWidth}
          />
        );
      case 'Queen Anne Cut':
        return (
          <Path
            d="M 148 108 L 160 125 C 175 142, 186 162, 200 170 C 214 162, 225 142, 240 125 L 252 108"
            fill="#F9E5D2"
            stroke={pipingStroke}
            strokeWidth={pipingWidth}
          />
        );
      case 'High Mandarin Collar':
        return (
          <G>
            <Path
              d="M 170 94 Q 200 100 230 94 L 230 116 Q 200 122 170 116 Z"
              fill={swatch.darkHex}
              stroke={pipingStroke}
              strokeWidth={pipingWidth}
            />
            <Line
              x1="200"
              y1="116"
              x2="200"
              y2="152"
              stroke={pipingStroke}
              strokeWidth={pipingWidth}
            />
            <Circle cx="200" cy="126" r="3.2" fill="#E6B422" />
            <Circle cx="200" cy="138" r="3.2" fill="#E6B422" />
          </G>
        );
      case 'Classic Deep Round':
      default:
        return (
          <Path
            d="M 158 108 Q 200 180 242 108"
            fill="#F9E5D2"
            stroke={pipingStroke}
            strokeWidth={pipingWidth}
          />
        );
    }
  };

  const renderBackDesign = () => {
    switch (backDesign) {
      case 'Deep Back with Dori & Tassels':
        return (
          <G>
            <Path
              d="M 154 108 Q 200 220 246 108"
              fill="#F9E5D2"
              stroke={pipingStroke}
              strokeWidth={pipingWidth}
            />
            <Path
              d="M 158 126 Q 200 140 242 126"
              fill="none"
              stroke="#E6B422"
              strokeWidth={2.5}
              strokeDasharray="4,2"
            />
            <Circle cx="200" cy="133" r="4" fill="#B8860B" />
            <Line x1="198" y1="136" x2="192" y2="170" stroke="#E6B422" strokeWidth={2} />
            <Polygon points="187,170 197,170 192,186" fill="#E6B422" />
            <Line x1="202" y1="136" x2="208" y2="174" stroke="#E6B422" strokeWidth={2} />
            <Polygon points="203,174 213,174 208,190" fill="#E6B422" />
          </G>
        );
      case 'Backless with Multi-Strings':
        return (
          <G>
            <Path
              d="M 150 108 Q 200 238 250 108"
              fill="#F9E5D2"
              stroke={pipingStroke}
              strokeWidth={pipingWidth}
            />
            <Line x1="156" y1="130" x2="244" y2="158" stroke="#E6B422" strokeWidth={2.2} strokeDasharray="3,2" />
            <Line x1="156" y1="158" x2="244" y2="130" stroke="#E6B422" strokeWidth={2.2} strokeDasharray="3,2" />
            <Line x1="165" y1="190" x2="235" y2="190" stroke="#E6B422" strokeWidth={2.2} strokeDasharray="3,2" />
            <Circle cx="200" cy="190" r="3.5" fill="#B8860B" />
          </G>
        );
      case 'Lotus / Drop Cutout':
        return (
          <G>
            <Path
              d="M 160 108 Q 200 124 240 108"
              fill={swatch.hex}
              stroke={pipingStroke}
              strokeWidth={pipingWidth}
            />
            <Circle cx="200" cy="116" r="3.2" fill="#E6B422" />
            <Path
              d="M 200 130 C 176 152, 176 184, 200 202 C 224 184, 224 152, 200 130 Z"
              fill="#F9E5D2"
              stroke={pipingStroke}
              strokeWidth={pipingWidth}
            />
          </G>
        );
      case 'Potli Button Row':
        return (
          <G>
            <Path
              d="M 165 108 Q 200 144 235 108"
              fill="#F9E5D2"
              stroke={pipingStroke}
              strokeWidth={pipingWidth}
            />
            <Line x1="200" y1="132" x2="200" y2="244" stroke="rgba(0,0,0,0.28)" strokeWidth={1.5} />
            {[142, 157, 172, 187, 202, 217, 232].map((y) => (
              <Circle
                key={y}
                cx="200"
                cy={y}
                r="3.8"
                fill="#E6B422"
                stroke="#9E730B"
                strokeWidth={1}
              />
            ))}
          </G>
        );
      case 'Keyhole Window with Button':
        return (
          <G>
            <Path
              d="M 165 108 Q 200 118 235 108"
              fill={swatch.hex}
              stroke={pipingStroke}
              strokeWidth={pipingWidth}
            />
            <Circle cx="200" cy="113" r="3.5" fill="#E6B422" />
            <Ellipse
              cx="200"
              cy="160"
              rx="20"
              ry="28"
              fill="#F9E5D2"
              stroke={pipingStroke}
              strokeWidth={pipingWidth}
            />
          </G>
        );
      case 'Classic Modest U':
      default:
        return (
          <Path
            d="M 164 108 Q 200 166 236 108"
            fill="#F9E5D2"
            stroke={pipingStroke}
            strokeWidth={pipingWidth}
          />
        );
    }
  };

  return (
    <View style={styles.container}>
      {/* Front / Back Toggle */}
      <View style={styles.toggleRow}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => onViewChange('front')}
          style={[styles.toggleBtn, activeView === 'front' && styles.toggleActive]}
        >
          <Text style={[styles.toggleText, activeView === 'front' && styles.toggleTextActive]}>
            Front View
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => onViewChange('back')}
          style={[styles.toggleBtn, activeView === 'back' && styles.toggleActive]}
        >
          <Text style={[styles.toggleText, activeView === 'back' && styles.toggleTextActive]}>
            Back View
          </Text>
        </TouchableOpacity>
      </View>

      {/* Canvas */}
      <View style={styles.canvas}>
        <Animated.View
          style={{
            width: '100%',
            alignItems: 'center',
            opacity: viewFade,
            transform: [{ scale: viewScale }],
          }}
        >
        <Svg width="100%" height={224} viewBox="40 70 320 220">
          <Defs>
            <LinearGradient id="blouseGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor={swatch.hex} />
              <Stop offset="100%" stopColor={swatch.darkHex} />
            </LinearGradient>
          </Defs>

          {/* Sleeves behind bodice */}
          {renderSleeves()}

          {/* Neck base */}
          <Path d="M 184 82 L 216 82 L 222 114 L 178 114 Z" fill="#F1D4B8" />

          {/* Main Bodice silhouette */}
          <Path
            d="M 136 112 C 136 108, 152 106, 164 106 L 236 106 C 248 106, 264 108, 264 112 L 252 178 L 244 252 Q 200 264 156 252 L 148 178 Z"
            fill="url(#blouseGrad)"
            stroke={swatch.darkHex}
            strokeWidth={1.5}
          />

          {/* Waist zari border */}
          <Path
            d="M 157 242 Q 200 254 243 242 L 244 252 Q 200 264 156 252 Z"
            fill={hasGoldPiping ? '#E6B422' : 'rgba(255,255,255,0.22)'}
          />

          {/* Princess seam shading / padding hints */}
          {activeView === 'front' ? (
            <G>
              <Path
                d="M 164 158 C 166 196, 174 224, 174 244"
                fill="none"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth={1.5}
              />
              <Path
                d="M 236 158 C 234 196, 226 224, 226 244"
                fill="none"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth={1.5}
              />
              {renderFrontNeck()}
            </G>
          ) : (
            renderBackDesign()
          )}
        </Svg>
        </Animated.View>

        {/* Live Legend Chips */}
        <View style={styles.badgeRow}>
          <View style={styles.infoChip}>
            <Text style={styles.infoChipText}>{swatch.name}</Text>
          </View>
          {hasGoldPiping ? (
            <View style={[styles.infoChip, { backgroundColor: COLORS.secondarySoft }]}>
              <Text style={[styles.infoChipText, { color: COLORS.secondaryDark }]}>
                Gold Zari Piping
              </Text>
            </View>
          ) : null}
          {padding && activeView === 'front' ? (
            <View style={[styles.infoChip, { backgroundColor: COLORS.primarySoft }]}>
              <Text style={[styles.infoChipText, { color: COLORS.primary }]}>
                Padded Cups
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Color Swatch Picker */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.swatches}
      >
        {COLOR_SWATCHES.map((c) => {
          const active = c.name === swatch.name;
          return (
            <TouchableOpacity
              key={c.name}
              activeOpacity={0.85}
              onPress={() => onColorChange(c.name)}
              style={[styles.swatchItem, active && styles.swatchItemActive]}
            >
              <View
                style={[
                  styles.swatchDot,
                  { backgroundColor: c.hex },
                  active && styles.swatchDotActive,
                ]}
              />
              <Text style={[styles.swatchLabel, active && { color: COLORS.primary }]}>
                {c.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const makeStyles = (COLORS: ThemeColors) => StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADIUS.pill,
    padding: 4,
    marginBottom: 10,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  toggleActive: {
    backgroundColor: COLORS.primaryFill,
  },
  toggleText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.textMuted,
  },
  toggleTextActive: {
    color: COLORS.textInverse,
  },
  canvas: {
    backgroundColor: COLORS.surfaceWarm,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 8,
    alignItems: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
    paddingHorizontal: 10,
  },
  infoChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceElevated,
  },
  infoChipText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  swatches: {
    paddingTop: 12,
    gap: 10,
    paddingHorizontal: 2,
  },
  swatchItem: {
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: RADIUS.md,
  },
  swatchItemActive: {
    backgroundColor: COLORS.primarySoft,
  },
  swatchDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COLORS.surface,
  },
  swatchDotActive: {
    borderColor: COLORS.secondary,
    borderWidth: 2.5,
  },
  swatchLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 10.5,
    color: COLORS.textMuted,
    marginTop: 4,
  },
});
