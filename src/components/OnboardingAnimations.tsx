import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  G,
  Line,
  Path,
  Rect,
} from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedLine = Animated.createAnimatedComponent(Line);

const SIZE = 240;

/**
 * Scene 1 — Couture Dress Form with animated Maggam neckline draw,
 * orbiting atelier ring, twinkling sparkles & floating pearl beads.
 */
export const DressFormAnimation: React.FC = () => {
  const { colors, isDark } = useTheme();
  const stroke = colors.primary;
  const accent = colors.secondary;
  const softFill = isDark ? 'rgba(184,168,150,0.12)' : 'rgba(140,123,107,0.09)';

  const ringRotate = useRef(new Animated.Value(0)).current;
  const floatY = useRef(new Animated.Value(0)).current;
  const sparkleA = useRef(new Animated.Value(0)).current;
  const sparkleB = useRef(new Animated.Value(0)).current;
  const drawAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const rLoop = Animated.loop(
      Animated.timing(ringRotate, {
        toValue: 1,
        duration: 22000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const fLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatY, {
          toValue: -6,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatY, {
          toValue: 0,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const sALoop = Animated.loop(
      Animated.sequence([
        Animated.timing(sparkleA, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(sparkleA, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const sBLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(700),
        Animated.timing(sparkleB, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(sparkleB, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const dLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(drawAnim, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: false,
        }),
        Animated.delay(900),
        Animated.timing(drawAnim, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
        Animated.delay(300),
      ])
    );

    rLoop.start();
    fLoop.start();
    sALoop.start();
    sBLoop.start();
    dLoop.start();

    return () => {
      rLoop.stop();
      fLoop.stop();
      sALoop.stop();
      sBLoop.stop();
      dLoop.stop();
    };
  }, [ringRotate, floatY, sparkleA, sparkleB, drawAnim]);

  const spin = ringRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const neckOffset = drawAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [120, 0],
  });
  const waistOffset = drawAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [90, 0],
  });
  const sparkleAScale = sparkleA.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1.15] });
  const sparkleAOpacity = sparkleA.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] });
  const sparkleBScale = sparkleB.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1.05] });
  const sparkleBOpacity = sparkleB.interpolate({ inputRange: [0, 1], outputRange: [0.2, 0.9] });

  return (
    <View style={styles.stage}>
      {/* Rotating delicate outer dashed ring */}
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: spin }] }]}>
        <Svg width={SIZE} height={SIZE} viewBox="0 0 240 240">
          <Circle
            cx="120"
            cy="120"
            r="108"
            stroke={colors.border}
            strokeWidth="1.2"
            strokeDasharray="4 9"
            fill="none"
          />
          <Circle cx="120" cy="12" r="3" fill={accent} />
          <Circle cx="228" cy="120" r="2.2" fill={colors.textLight} />
          <Circle cx="120" cy="228" r="2.5" fill={accent} />
        </Svg>
      </Animated.View>

      {/* Main Dress Form */}
      <Animated.View style={{ transform: [{ translateY: floatY }] }}>
        <Svg width={SIZE} height={SIZE} viewBox="0 0 240 240">
          {/* Soft blush-taupe backdrop oval */}
          <Ellipse cx="120" cy="118" rx="68" ry="74" fill={softFill} />

          {/* Stand finial & slender pole */}
          <Circle cx="120" cy="44" r="5" stroke={accent} strokeWidth="1.6" fill="none" />
          <Line x1="120" y1="49" x2="120" y2="57" stroke={stroke} strokeWidth="1.6" />
          <Line x1="120" y1="168" x2="120" y2="198" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
          {/* Curved tripod base */}
          <Path
            d="M 120 186 Q 100 193 90 205 M 120 186 Q 140 193 150 205 M 106 205 L 134 205"
            stroke={accent}
            strokeWidth="1.6"
            strokeLinecap="round"
            fill="none"
          />

          {/* Neck & Sculpted Blouse Torso Silhouette */}
          <Path
            d="M 111 57 L 129 57 C 130 67 142 73 155 78 C 149 95 143 108 139 124 C 145 137 151 151 152 165 Q 120 172 88 165 C 89 151 95 137 101 124 C 97 108 91 95 85 78 C 98 73 110 67 111 57 Z"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
            fill={colors.background}
          />

          {/* Center seam hairline */}
          <Line
            x1="120"
            y1="94"
            x2="120"
            y2="168"
            stroke={colors.border}
            strokeWidth="1"
            strokeDasharray="2 4"
          />

          {/* Animated Maggam Scallop Neckline Draw */}
          <AnimatedPath
            d="M 96 76 C 102 98 112 104 120 104 C 128 104 138 98 144 76"
            stroke={accent}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray="120"
            strokeDashoffset={neckOffset}
            fill="none"
          />
          <Path
            d="M 101 77 C 106 93 114 98 120 98 C 126 98 134 93 139 77"
            stroke={stroke}
            strokeWidth="1.1"
            strokeDasharray="2 4"
            fill="none"
          />

          {/* Pearl tassel drops along neckline */}
          <Circle cx="107" cy="100" r="1.8" fill={accent} />
          <Circle cx="120" cy="109" r="2.2" fill={accent} />
          <Circle cx="133" cy="100" r="1.8" fill={accent} />

          {/* Animated Zari waist trim */}
          <AnimatedPath
            d="M 99 124 Q 120 131 141 124"
            stroke={accent}
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="90"
            strokeDashoffset={waistOffset}
            fill="none"
          />

          {/* Delicate sleeve scallops */}
          <Path
            d="M 85 78 Q 76 89 79 101"
            stroke={accent}
            strokeWidth="1.4"
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M 155 78 Q 164 89 161 101"
            stroke={accent}
            strokeWidth="1.4"
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
      </Animated.View>

      {/* Twinkling star accents */}
      <Animated.View
        style={[
          styles.sparkleTopRight,
          { opacity: sparkleAOpacity, transform: [{ scale: sparkleAScale }] },
        ]}
      >
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Path
            d="M 12 1 L 14 9.5 L 22 12 L 14 14.5 L 12 23 L 10 14.5 L 2 12 L 10 9.5 Z"
            fill={accent}
          />
        </Svg>
      </Animated.View>

      <Animated.View
        style={[
          styles.sparkleLeft,
          { opacity: sparkleBOpacity, transform: [{ scale: sparkleBScale }] },
        ]}
      >
        <Svg width={18} height={18} viewBox="0 0 24 24">
          <Path
            d="M 12 2 L 13.8 10 L 22 12 L 13.8 14 L 12 22 L 10.2 14 L 2 12 L 10.2 10 Z"
            stroke={stroke}
            strokeWidth="1.6"
            fill="none"
          />
        </Svg>
      </Animated.View>
    </View>
  );
};

/**
 * Scene 2 — Embroidery Hoop, Gliding Needle & Flowing Silk Thread
 * with a gentle animated measuring slider below.
 */
export const NeedleThreadAnimation: React.FC = () => {
  const { colors, isDark } = useTheme();
  const stroke = colors.primary;
  const accent = colors.secondary;
  const softFill = isDark ? 'rgba(184,168,150,0.12)' : 'rgba(140,123,107,0.09)';

  const needlePhase = useRef(new Animated.Value(0)).current;
  const threadDraw = useRef(new Animated.Value(0)).current;
  const sliderPos = useRef(new Animated.Value(0)).current;
  const haloRotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const nLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(needlePhase, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(needlePhase, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const tLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(threadDraw, {
          toValue: 1,
          duration: 2100,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: false,
        }),
        Animated.delay(500),
        Animated.timing(threadDraw, {
          toValue: 0,
          duration: 1000,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
        Animated.delay(250),
      ])
    );
    const sLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(sliderPos, {
          toValue: 1,
          duration: 2600,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(sliderPos, {
          toValue: 0,
          duration: 2600,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ])
    );
    const hLoop = Animated.loop(
      Animated.timing(haloRotate, {
        toValue: 1,
        duration: 28000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    nLoop.start();
    tLoop.start();
    sLoop.start();
    hLoop.start();

    return () => {
      nLoop.stop();
      tLoop.stop();
      sLoop.stop();
      hLoop.stop();
    };
  }, [needlePhase, threadDraw, sliderPos, haloRotate]);

  const needleX = needlePhase.interpolate({ inputRange: [0, 1], outputRange: [-7, 9] });
  const needleY = needlePhase.interpolate({ inputRange: [0, 1], outputRange: [6, -8] });
  const threadOffset = threadDraw.interpolate({ inputRange: [0, 1], outputRange: [190, 0] });
  const slideX = sliderPos.interpolate({ inputRange: [0, 1], outputRange: [-46, 46] });
  const spin = haloRotate.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-360deg'] });

  return (
    <View style={styles.stage}>
      {/* Rotating dotted pattern arc */}
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: spin }] }]}>
        <Svg width={SIZE} height={SIZE} viewBox="0 0 240 240">
          <Circle
            cx="120"
            cy="120"
            r="108"
            stroke={colors.border}
            strokeWidth="1.2"
            strokeDasharray="2 10"
            fill="none"
          />
          <Circle cx="42" cy="48" r="2.6" fill={accent} />
          <Circle cx="198" cy="192" r="2.6" fill={accent} />
        </Svg>
      </Animated.View>

      {/* Main Embroidery Hoop */}
      <Svg width={SIZE} height={SIZE} viewBox="0 0 240 240">
        {/* Top wooden hoop clasp */}
        <Rect x="108" y="34" width="24" height="10" rx="3" stroke={accent} strokeWidth="1.6" fill="none" />
        <Line x1="120" y1="28" x2="120" y2="34" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />

        {/* Outer & Inner Hoop Rings */}
        <Circle cx="120" cy="112" r="68" stroke={stroke} strokeWidth="1.8" fill={softFill} />
        <Circle cx="120" cy="112" r="60" stroke={accent} strokeWidth="1.2" fill={colors.background} />

        {/* Delicate Floral Motif inside hoop */}
        <Circle cx="95" cy="128" r="3" fill={accent} opacity={0.45} />
        <Path
          d="M 88 128 C 88 122 92 119 95 119 C 98 119 102 122 102 128"
          stroke={colors.border}
          strokeWidth="1.2"
          fill="none"
        />

        {/* Animated Flowing Silk Stitch Line */}
        <AnimatedPath
          d="M 74 134 C 94 110 108 148 126 116 C 140 92 152 104 166 86"
          stroke={accent}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray="190"
          strokeDashoffset={threadOffset}
          fill="none"
        />

        {/* Subtle guiding dash stitches */}
        <Path
          d="M 74 134 C 94 110 108 148 126 116 C 140 92 152 104 166 86"
          stroke={stroke}
          strokeWidth="1"
          strokeDasharray="3 6"
          fill="none"
          opacity={0.45}
        />

        {/* Stitch anchor dots */}
        <Circle cx="74" cy="134" r="2.6" fill={stroke} />
        <Circle cx="126" cy="116" r="2.6" fill={accent} />
        <Circle cx="166" cy="86" r="2.6" fill={stroke} />

        {/* Minimal Measuring Tape Bar below hoop */}
        <Line x1="62" y1="200" x2="178" y2="200" stroke={colors.border} strokeWidth="2" strokeLinecap="round" />
        {[70, 86, 102, 118, 134, 150, 166].map((tx, idx) => (
          <Line
            key={tx}
            x1={tx}
            y1={idx % 2 === 0 ? 194 : 196}
            x2={tx}
            y2={200}
            stroke={colors.textLight}
            strokeWidth="1.2"
          />
        ))}
      </Svg>

      {/* Gliding Embroidery Needle */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.needleWrap,
          { transform: [{ translateX: needleX }, { translateY: needleY }] },
        ]}
      >
        <Svg width={90} height={90} viewBox="0 0 90 90">
          <G transform="rotate(-40 45 45)">
            <Line
              x1="45"
              y1="14"
              x2="45"
              y2="74"
              stroke={stroke}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <Ellipse cx="45" cy="22" rx="2.3" ry="5" stroke={colors.background} strokeWidth="1.6" fill={colors.background} />
            <Ellipse cx="45" cy="22" rx="2.4" ry="5.2" stroke={stroke} strokeWidth="1.4" fill="none" />
          </G>
        </Svg>
      </Animated.View>

      {/* Sliding Fit Caliper Bead along measuring bar */}
      <Animated.View
        pointerEvents="none"
        style={[styles.sliderDotWrap, { transform: [{ translateX: slideX }] }]}
      >
        <View style={[styles.sliderDot, { backgroundColor: accent, borderColor: colors.background }]} />
      </Animated.View>
    </View>
  );
};

/**
 * Scene 3 — Signature Gift Parcel with breathing lid, expanding radar ripple,
 * floating jasmine petals & live 3-stage tracking progress bar.
 */
export const GiftParcelAnimation: React.FC = () => {
  const { colors, isDark } = useTheme();
  const stroke = colors.primary;
  const accent = colors.secondary;
  const success = colors.success;
  const softFill = isDark ? 'rgba(184,168,150,0.12)' : 'rgba(140,123,107,0.09)';

  const ripple = useRef(new Animated.Value(0)).current;
  const lidLift = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const petalFloat = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const rLoop = Animated.loop(
      Animated.timing(ripple, {
        toValue: 1,
        duration: 2800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      })
    );
    const lLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(lidLift, {
          toValue: -7,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(lidLift, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const pLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: false,
        }),
        Animated.delay(1000),
        Animated.timing(progress, {
          toValue: 0,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
      ])
    );
    const fLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(petalFloat, {
          toValue: 1,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(petalFloat, {
          toValue: 0,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    rLoop.start();
    lLoop.start();
    pLoop.start();
    fLoop.start();

    return () => {
      rLoop.stop();
      lLoop.stop();
      pLoop.stop();
      fLoop.stop();
    };
  }, [ripple, lidLift, progress, petalFloat]);

  const rippleScale = ripple.interpolate({ inputRange: [0, 1], outputRange: [0.76, 1.18] });
  const rippleOpacity = ripple.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 0.4, 0] });
  const lineOffset = progress.interpolate({ inputRange: [0, 1], outputRange: [112, 0] });
  const checkOffset = progress.interpolate({ inputRange: [0.65, 1], outputRange: [20, 0], extrapolate: 'clamp' });
  const petalY = petalFloat.interpolate({ inputRange: [0, 1], outputRange: [4, -10] });
  const petalOpacity = petalFloat.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.35, 1, 0.35] });

  return (
    <View style={styles.stage}>
      {/* Calm expanding delivery pulse ring */}
      <Animated.View
        style={[
          styles.rippleRing,
          {
            borderColor: accent,
            opacity: rippleOpacity,
            transform: [{ scale: rippleScale }],
          },
        ]}
      />

      {/* Floating gentle dots/petals */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.petalRow,
          { opacity: petalOpacity, transform: [{ translateY: petalY }] },
        ]}
      >
        <Svg width={140} height={36} viewBox="0 0 140 36">
          <Circle cx="24" cy="24" r="2.6" fill={accent} />
          <Circle cx="70" cy="8" r="3" fill={success} />
          <Circle cx="116" cy="20" r="2.4" fill={accent} />
        </Svg>
      </Animated.View>

      {/* Gift Box Body & Live Tracking Line */}
      <Svg width={SIZE} height={SIZE} viewBox="0 0 240 240">
        {/* Soft background circle */}
        <Circle cx="120" cy="112" r="68" fill={softFill} />

        {/* Box Base */}
        <Rect
          x="74"
          y="104"
          width="92"
          height="58"
          rx="8"
          stroke={stroke}
          strokeWidth="1.8"
          fill={colors.background}
        />
        {/* Vertical Ribbon */}
        <Line x1="120" y1="104" x2="120" y2="162" stroke={accent} strokeWidth="3.5" />

        {/* Subtle Check Circle Badge on box corner */}
        <Circle cx="164" cy="154" r="14" fill={success} />
        <AnimatedPath
          d="M 158 154 L 162.2 158.2 L 170.5 149.8"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="20"
          strokeDashoffset={checkOffset}
          fill="none"
        />

        {/* Live 3-stage Tracking Line beneath parcel */}
        <Line x1="64" y1="196" x2="176" y2="196" stroke={colors.border} strokeWidth="2.2" strokeLinecap="round" />
        <AnimatedLine
          x1="64"
          y1="196"
          x2="176"
          y2="196"
          stroke={success}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeDasharray="112"
          strokeDashoffset={lineOffset}
        />
        <Circle cx="64" cy="196" r="5" fill={success} />
        <Circle cx="120" cy="196" r="5" fill={colors.background} stroke={accent} strokeWidth="2" />
        <Circle cx="176" cy="196" r="5" fill={colors.background} stroke={success} strokeWidth="2" />
      </Svg>

      {/* Breathing Gift Lid & Satin Bow */}
      <Animated.View
        pointerEvents="none"
        style={[styles.lidOverlay, { transform: [{ translateY: lidLift }] }]}
      >
        <Svg width={SIZE} height={SIZE} viewBox="0 0 240 240">
          {/* Satin Bow Loops */}
          <Path
            d="M 120 86 C 102 68 88 78 100 86 Z"
            stroke={accent}
            strokeWidth="2"
            strokeLinejoin="round"
            fill="none"
          />
          <Path
            d="M 120 86 C 138 68 152 78 140 86 Z"
            stroke={accent}
            strokeWidth="2"
            strokeLinejoin="round"
            fill="none"
          />
          {/* Lid Rectangle */}
          <Rect
            x="66"
            y="86"
            width="108"
            height="18"
            rx="6"
            stroke={stroke}
            strokeWidth="1.8"
            fill={colors.background}
          />
          <Line x1="120" y1="86" x2="120" y2="104" stroke={accent} strokeWidth="3.5" />
        </Svg>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  stage: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sparkleTopRight: {
    position: 'absolute',
    top: 32,
    right: 30,
  },
  sparkleLeft: {
    position: 'absolute',
    bottom: 62,
    left: 26,
  },
  needleWrap: {
    position: 'absolute',
    top: 48,
    right: 34,
  },
  sliderDotWrap: {
    position: 'absolute',
    bottom: 33,
    alignSelf: 'center',
  },
  sliderDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2.5,
  },
  rippleRing: {
    position: 'absolute',
    width: 196,
    height: 196,
    borderRadius: 98,
    borderWidth: 1.5,
  },
  petalRow: {
    position: 'absolute',
    top: 30,
  },
  lidOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});
