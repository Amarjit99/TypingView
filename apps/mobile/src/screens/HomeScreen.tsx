import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { colors } from '../theme/colors';
import AnimatedLogo from '../components/AnimatedLogo';
import StatsCard from '../components/StatsCard';
import GameButton from '../components/GameButton';

interface HomeStats {
  wpm: number;
  level: number;
  streak: number;
  gamesPlayed: number;
}

interface FriendActivity {
  id: string;
  username: string;
  action: string;
  time: string;
}

export default function HomeScreen({ navigation }: any) {
  const [stats, setStats] = useState<HomeStats>({
    wpm: 87,
    level: 24,
    streak: 7,
    gamesPlayed: 342,
  });
  const [refreshing, setRefreshing] = useState(false);
  const [events, setEvents] = useState([
    { id: '1', title: 'Double XP Weekend', active: true },
    { id: '2', title: 'Speed Demon Tournament', active: false },
  ]);
  const [activities, setActivities] = useState<FriendActivity[]>([
    { id: '1', username: 'SpeedRacer', action: 'scored 142 WPM in Arena', time: '2m ago' },
    { id: '2', username: 'KeyMaster', action: 'completed Daily Challenge', time: '15m ago' },
    { id: '3', username: 'ByteWizard', action: 'reached level 50', time: '1h ago' },
  ]);

  const onRefresh = async () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
    >
      <View style={styles.header}>
        <AnimatedLogo size={80} />
        <Text style={styles.title}>TypeQuest</Text>
        <Text style={styles.subtitle}>Type. Compete. Conquer.</Text>
      </View>

      <View style={styles.statsRow}>
        <StatsCard label="WPM" value={stats.wpm} suffix="" color={colors.primary} />
        <StatsCard label="Level" value={stats.level} suffix="" color={colors.secondary} />
        <StatsCard label="Streak" value={stats.streak} suffix="d" color={colors.accent} />
      </View>

      <View style={styles.actions}>
        <GameButton
          title="Quick Play"
          variant="primary"
          size="lg"
          fullWidth
          onPress={() => navigation.navigate('Arena')}
        />
        <GameButton
          title="Daily Challenge"
          variant="secondary"
          size="md"
          fullWidth
          onPress={() => {}}
        />
        <GameButton
          title="Open Chest"
          variant="accent"
          size="md"
          fullWidth
          onPress={() => {}}
        />
      </View>

      {events.some((e) => e.active) && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Active Events</Text>
          {events
            .filter((e) => e.active)
            .map((event) => (
              <View key={event.id} style={styles.eventCard}>
                <View style={styles.eventDot} />
                <Text style={styles.eventTitle}>{event.title}</Text>
                <Text style={styles.eventBadge}>LIVE</Text>
              </View>
            ))}
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Friend Activity</Text>
        {activities.map((activity) => (
          <View key={activity.id} style={styles.activityItem}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>
                {activity.username.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.activityContent}>
              <Text style={styles.activityText}>
                <Text style={styles.activityUsername}>{activity.username}</Text>
                {' '}{activity.action}
              </Text>
              <Text style={styles.activityTime}>{activity.time}</Text>
            </View>
          </View>
        ))}
      </View>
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
  header: {
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 20,
  },
  title: {
    fontSize: 36,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: 2,
    marginTop: 12,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    letterSpacing: 4,
    textTransform: 'uppercase',
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 10,
  },
  actions: {
    gap: 12,
    marginBottom: 24,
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
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.accent + '30',
  },
  eventDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
    marginRight: 12,
  },
  eventTitle: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    fontWeight: '600',
  },
  eventBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.accent,
    backgroundColor: colors.accent + '20',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.secondary + '40',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.secondary,
  },
  activityContent: {
    flex: 1,
  },
  activityText: {
    fontSize: 13,
    color: colors.text,
    lineHeight: 18,
  },
  activityUsername: {
    fontWeight: '700',
    color: colors.primary,
  },
  activityTime: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
