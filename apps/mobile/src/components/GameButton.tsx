import React, { useCallback } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  ActivityIndicator,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  runOnJS,
} from 'react-native-reanimated';
import { colors } from '../theme/colors';

interface GameButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'accent' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
  fullWidth?: boolean;
}

const variantColors = {
  primary: { bg: colors.primary, text: '#0a0a1a' },
  secondary: { bg: colors.secondary, text: '#ffffff' },
  accent: { bg: colors.accent, text: '#0a0a1a' },
  ghost: { bg: 'transparent', text: colors.primary },
};

const sizeStyles = {
  sm: { paddingVertical: 8, paddingHorizontal: 20, fontSize: 13, iconSize: 16 },
  md: { paddingVertical: 14, paddingHorizontal: 28, fontSize: 16, iconSize: 20 },
  lg: { paddingVertical: 18, paddingHorizontal: 40, fontSize: 18, iconSize: 24 },
};

export default function GameButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  style,
  textStyle,
  fullWidth = false,
}: GameButtonProps) {
  const scale = useSharedValue(1);
  const glowOpacity = useSharedValue(0);

  const handlePressIn = () => {
    scale.value = withSpring(0.95, { damping: 15, stiffness: 200 });
    glowOpacity.value = withSpring(0.3, { damping: 15, stiffness: 200 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 12, stiffness: 180 });
    glowOpacity.value = withSpring(0, { damping: 12, stiffness: 180 });
  };

  const handlePress = useCallback(() => {
    scale.value = withSequence(
      withSpring(0.92, { damping: 8, stiffness: 150 }),
      withSpring(1, { damping: 12, stiffness: 200 }, () => {
        runOnJS(onPress)();
      })
    );
  }, [onPress]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const colors_ = variantColors[variant];
  const sizes = sizeStyles[size];

  return (
    <Animated.View style={[fullWidth && styles.fullWidth, animatedStyle]}>
      <TouchableOpacity
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || loading}
        activeOpacity={0.9}
        style={[
          styles.button,
          {
            backgroundColor: colors_.bg,
            paddingVertical: sizes.paddingVertical,
            paddingHorizontal: sizes.paddingHorizontal,
            borderColor: variant !== 'ghost' ? 'transparent' : colors.primary + '40',
            opacity: disabled ? 0.4 : 1,
          },
          variant !== 'ghost' && {
            shadowColor: colors_.bg,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.4,
            shadowRadius: 12,
            elevation: 8,
          },
          fullWidth && styles.fullWidth,
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={colors_.text} size="small" />
        ) : (
          <>
            {icon && <>{icon}</>}
            <Text
              style={[
                styles.text,
                {
                  color: colors_.text,
                  fontSize: sizes.fontSize,
                  marginLeft: icon ? 8 : 0,
                },
                textStyle,
              ]}
            >
              {title}
            </Text>
          </>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  text: {
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  fullWidth: {
    width: '100%',
  },
});
