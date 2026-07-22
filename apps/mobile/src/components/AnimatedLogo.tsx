import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { colors } from '../theme/colors';

interface AnimatedLogoProps {
  size?: number;
  animated?: boolean;
}

export default function AnimatedLogo({ size = 120, animated = true }: AnimatedLogoProps) {
  const pulse = useSharedValue(1);
  const rotate = useSharedValue(0);
  const glowOpacity = useSharedValue(0.3);

  useEffect(() => {
    if (!animated) return;
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.08, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );
    rotate.value = withRepeat(
      withTiming(360, { duration: 8000, easing: Easing.linear }),
      -1,
      false
    );
    glowOpacity.value = withRepeat(
      withSequence(
        withTiming(0.6, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.2, { duration: 2000, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );
  }, [animated]);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const scale = size / 120;

  return (
    <View style={[styles.wrapper, { width: size, height: size }]}>
      <Animated.View style={[styles.glow, glowStyle]}>
        <Svg width={size * 1.5} height={size * 1.5} viewBox="0 0 180 180">
          <Defs>
            <LinearGradient id="glowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={colors.primary} stopOpacity="0.3" />
              <Stop offset="50%" stopColor={colors.secondary} stopOpacity="0.15" />
              <Stop offset="100%" stopColor={colors.primary} stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Path
            d="M90 10 C130 10 170 50 170 90 C170 130 130 170 90 170 C50 170 10 130 10 90 C10 50 50 10 90 10Z"
            fill="url(#glowGrad)"
          />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.logoContainer, containerStyle]}>
        <Svg width={size} height={size} viewBox="0 0 120 120">
          <Defs>
            <LinearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={colors.primary} />
              <Stop offset="100%" stopColor={colors.secondary} />
            </LinearGradient>
          </Defs>
          <Path
            d="M60 5 L75 25 L60 15 L45 25 Z"
            fill="url(#logoGrad)"
          />
          <Path
            d="M60 15 L80 40 L60 30 L40 40 Z"
            fill={colors.primary}
            opacity="0.8"
          />
          <Path
            d="M15 40 Q30 25 50 35 L50 65 Q30 55 15 70 Z"
            fill="url(#logoGrad)"
          />
          <Path
            d="M105 40 Q90 25 70 35 L70 65 Q90 55 105 70 Z"
            fill="url(#logoGrad)"
          />
          <Path
            d="M50 65 L60 45 L70 65 L60 55 Z"
            fill={colors.accent}
          />
          <Path
            d="M35 75 L60 60 L85 75 L60 90 Z"
            fill="url(#logoGrad)"
          />
          <Path
            d="M40 85 L60 72 L80 85 L60 105 Z"
            fill={colors.primary}
            opacity="0.6"
          />
          <Path
            d="M25 90 L45 100 L40 95 L60 110 L50 115 Z"
            fill={colors.accent}
            opacity="0.9"
          />
          <Path
            d="M95 90 L75 100 L80 95 L60 110 L70 115 Z"
            fill={colors.accent}
            opacity="0.9"
          />
          <Path
            d="M60 105 L70 95 L80 105 L60 118 L40 105 L50 95 Z"
            fill={colors.secondary}
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
