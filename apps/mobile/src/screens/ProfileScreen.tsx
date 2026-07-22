import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { colors } from '../theme/colors';
import AnimatedLogo from '../components/AnimatedLogo';
import StatsCard from '../components/StatsCard';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface Achievement {
  id: string;
  title: string;
  icon: string;
  unlocked: boolean;
}

export default function ProfileScreen({ navigation }: any) {
  const stats = [
    { label: 'WPM', value: 87 },
    { label: 'Games', value: 342 },
    { label: 'Win Rate', value: 67, suffix: '%' },
    { label: 'XP', value: 15480 },
  ];

  const achievements: Achievement[] = [
    { id: '1', title: 'First Blood', icon: '⚔', unlocked: true },
    { id: '2', title: 'Speed Demon', icon: '⚡', unlocked: true },
    { id: '3', title: 'Centurion', icon: '💯', unlocked: true },
    { id: '4', title: 'Unstoppable', icon: '🔥', unlocked: false },
    { id: '5', title: 'Legendary', icon: '🏆', unlocked: false },
    { id: '6', title: 'Perfectionist', icon: '🎯', unlocked: false },
  ];

  const handleLogout = async () => {
    await AsyncStorage.removeItem('tq_token');
    await AsyncStorage.removeItem('tq_user');
    navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.profileHeader}>
        <AnimatedLogo size={80} animated={true} />
        <Text style={styles.username}>TypeWarrior</Text>
        <View style={styles.levelRow}>
          <Text style={styles.level}>Level 24</Text>
          <View style={styles.classBadge}>
            <Text style={styles.classText}>Keyboard Knight</Text>
          </View>
        </View>
        <View style={styles.xpBar}>
          <View style={[styles.xpFill, { width: '65%' }]} />
        </View>
        <Text style={styles.xpText}>1,520 / 2,400 XP to next level</Text>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statsRow}>
          {stats.slice(0, 2).map((s) => (
            <StatsCard key={s.label} label={s.label} value={s.value} suffix={s.suffix || ''} />
          ))}
        </View>
        <View style={styles.statsRow}>
          {stats.slice(2).map((s) => (
            <StatsCard key={s.label} label={s.label} value={s.value} suffix={s.suffix || ''} />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Achievements</Text>
        <View style={styles.achievementGrid}>
          {achievements.map((a) => (
            <View
              key={a.id}
              style={[styles.achievementItem, !a.unlocked && styles.achievementLocked]}
            >
              <Text style={[styles.achievementIcon, !a.unlocked && styles.lockedIcon]}>
                {a.icon}
              </Text>
              <Text style={[styles.achievementTitle, !a.unlocked && styles.lockedText]}>
                {a.title}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  profileHeader: {
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 20,
  },
  username: {
    fontSize: 28,
    fontWeight: '900',
    color: colors.text,
    marginTop: 12,
  },
  levelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 10,
  },
  level: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: '700',
  },
  classBadge: {
    backgroundColor: colors.secondary + '30',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  classText: {
    fontSize: 12,
    color: colors.secondary,
    fontWeight: '700',
  },
  xpBar: {
    width: '80%',
    height: 6,
    backgroundColor: colors.surface,
    borderRadius: 3,
    marginTop: 16,
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
  xpText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 6,
  },
  statsGrid: {
    gap: 10,
    marginBottom: 24,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  achievementGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  achievementItem: {
    width: '30%',
    aspectRatio: 1,
    backgroundColor: colors.surface,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    padding: 8,
  },
  achievementLocked: {
    opacity: 0.4,
  },
  achievementIcon: {
    fontSize: 28,
    marginBottom: 6,
  },
  lockedIcon: {
    opacity: 0.5,
  },
  achievementTitle: {
    fontSize: 10,
    color: colors.text,
    fontWeight: '600',
    textAlign: 'center',
  },
  lockedText: {
    color: colors.textSecondary,
  },
  logoutButton: {
    backgroundColor: colors.error + '20',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.error + '30',
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.error,
  },
});
