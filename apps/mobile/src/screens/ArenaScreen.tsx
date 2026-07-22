import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { colors } from '../theme/colors';
import GameButton from '../components/GameButton';
import StatsCard from '../components/StatsCard';

interface Room {
  id: string;
  name: string;
  players: number;
  maxPlayers: number;
  type: 'ranked' | 'casual' | 'private';
  status: 'waiting' | 'in_progress';
}

interface MatchResult {
  id: string;
  opponent: string;
  result: 'win' | 'loss' | 'draw';
  wpm: number;
  opponentWpm: number;
  date: string;
}

export default function ArenaScreen({ navigation }: any) {
  const [refreshing, setRefreshing] = useState(false);
  const [rooms] = useState<Room[]>([
    { id: '1', name: 'Speed Demons', players: 3, maxPlayers: 6, type: 'ranked', status: 'waiting' },
    { id: '2', name: 'Casual Clash', players: 2, maxPlayers: 4, type: 'casual', status: 'waiting' },
    { id: '3', name: 'Private - Team Alpha', players: 5, maxPlayers: 8, type: 'private', status: 'in_progress' },
  ]);
  const [recentMatches] = useState<MatchResult[]>([
    { id: '1', opponent: 'SpeedyGonzalez', result: 'win', wpm: 134, opponentWpm: 118, date: '10m ago' },
    { id: '2', opponent: 'TypoKing', result: 'loss', wpm: 92, opponentWpm: 145, date: '1h ago' },
    { id: '3', opponent: 'FastFingers', result: 'win', wpm: 156, opponentWpm: 132, date: '3h ago' },
  ]);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'ranked': return colors.error;
      case 'casual': return colors.primary;
      case 'private': return colors.accent;
      default: return colors.textSecondary;
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Arena</Text>
        <Text style={styles.subtitle}>Compete against players worldwide</Text>
      </View>

      <View style={styles.quickPlaySection}>
        <GameButton
          title="QUICK PLAY"
          variant="accent"
          size="lg"
          fullWidth
          onPress={() => navigation.navigate('Practice')}
        />
      </View>

      <View style={styles.statsRow}>
        <StatsCard label="Wins" value={47} color={colors.success} />
        <StatsCard label="Losses" value={23} color={colors.error} />
        <StatsCard label="Best WPM" value={178} color={colors.accent} />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Active Rooms</Text>
        {rooms.map((room) => (
          <View key={room.id} style={styles.roomCard}>
            <View style={styles.roomHeader}>
              <View style={[styles.typeBadge, { backgroundColor: getTypeColor(room.type) + '20' }]}>
                <Text style={[styles.typeText, { color: getTypeColor(room.type) }]}>
                  {room.type.toUpperCase()}
                </Text>
              </View>
              <Text style={[styles.statusText, {
                color: room.status === 'waiting' ? colors.success : colors.accent,
              }]}>
                {room.status === 'waiting' ? 'WAITING' : 'IN PROGRESS'}
              </Text>
            </View>
            <Text style={styles.roomName}>{room.name}</Text>
            <View style={styles.roomFooter}>
              <Text style={styles.playersText}>
                {room.players}/{room.maxPlayers} players
              </Text>
              <GameButton
                title="Join"
                variant="ghost"
                size="sm"
                onPress={() => {}}
              />
            </View>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Matches</Text>
        {recentMatches.map((match) => (
          <View key={match.id} style={styles.matchCard}>
            <View style={styles.matchInfo}>
              <Text style={styles.opponentName}>vs {match.opponent}</Text>
              <Text style={styles.matchDate}>{match.date}</Text>
            </View>
            <View style={styles.matchStats}>
              <Text style={[styles.matchWpm, { color: colors.primary }]}>
                {match.wpm}
              </Text>
              <Text style={styles.matchWpmLabel}>WPM</Text>
            </View>
            <Text style={[styles.matchResult, {
              color: match.result === 'win' ? colors.success : colors.error,
            }]}>
              {match.result === 'win' ? 'W' : 'L'}
            </Text>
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
    marginBottom: 24,
    marginTop: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  quickPlaySection: {
    marginBottom: 24,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 10,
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
  roomCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
  },
  roomHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  typeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  roomName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  roomFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  playersText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  matchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  matchInfo: {
    flex: 1,
  },
  opponentName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  matchDate: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  matchStats: {
    alignItems: 'center',
    marginRight: 16,
  },
  matchWpm: {
    fontSize: 20,
    fontWeight: '800',
  },
  matchWpmLabel: {
    fontSize: 9,
    color: colors.textSecondary,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  matchResult: {
    fontSize: 20,
    fontWeight: '900',
  },
});
