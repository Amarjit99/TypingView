import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  withSequence,
} from 'react-native-reanimated';
import { colors } from '../theme/colors';

interface StatsCardProps {
  label: string;
  value: number;
  suffix?: string;
  icon?: string;
  color?: string;
  precision?: number;
}

export default function StatsCard({
  label,
  value,
  suffix = '',
  color = colors.primary,
}: StatsCardProps) {
  const animatedValue = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    animatedValue.value = withTiming(value, {
      duration: 800,
      easing: Easing.out(Easing.cubic),
    });
    scale.value = withSequence(
      withTiming(1.15, { duration: 100 }),
      withTiming(1, { duration: 150 })
    );
  }, [value]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const displayValue = Math.round(animatedValue.value);

  return (
    <View style={[styles.card, { borderColor: color + '30' }]}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <Animated.View style={[styles.valueRow, animatedStyle]}>
        <Text style={[styles.value, { color }]}>{displayValue}</Text>
        {suffix ? <Text style={[styles.suffix, { color }]}>{suffix}</Text> : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    alignItems: 'center',
    minWidth: 100,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  value: {
    fontSize: 32,
    fontWeight: '800',
  },
  suffix: {
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 2,
  },
});
