import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { colors } from '../theme/colors';
import TypingTest from '../components/TypingTest';
import GameButton from '../components/GameButton';
import StatsCard from '../components/StatsCard';

const SAMPLE_TEXTS = [
  'The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs. How vexingly quick daft zebras jump.',
  'Success is not final failure is not fatal. It is the courage to continue that counts. Believe you can and you are halfway there.',
  'In the world of coding every character matters. A single semicolon can change the fate of a program. Precision is the ultimate skill.',
  'The arena awaits those brave enough to enter. Speed and accuracy are your weapons. Let your fingers do the talking.',
];

interface PracticeResult {
  wpm: number;
  accuracy: number;
  time: number;
}

export default function PracticeScreen({ navigation }: any) {
  const [textIndex, setTextIndex] = useState(0);
  const [activeText, setActiveText] = useState(SAMPLE_TEXTS[0]);
  const [started, setStarted] = useState(false);
  const [result, setResult] = useState<PracticeResult | null>(null);
  const [liveStats, setLiveStats] = useState({ wpm: 0, accuracy: 100, current: 0, total: 0 });

  const handleStart = () => {
    setResult(null);
    setActiveText(SAMPLE_TEXTS[textIndex % SAMPLE_TEXTS.length]);
    setTextIndex((i) => i + 1);
    setStarted(true);
  };

  const handleComplete = useCallback((res: PracticeResult) => {
    setResult(res);
    setStarted(false);
  }, []);

  const handleProgress = useCallback((progress: { current: number; total: number; wpm: number; accuracy: number }) => {
    setLiveStats(progress);
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Practice</Text>
        <Text style={styles.subtitle}>Sharpen your typing skills</Text>
      </View>

      {!started && !result && (
        <View style={styles.startContainer}>
          <Text style={styles.instructionText}>
            You will be timed on typing accuracy and speed.
          </Text>
          <GameButton
            title="START TYPING"
            variant="primary"
            size="lg"
            fullWidth
            onPress={handleStart}
          />
        </View>
      )}

      {started && (
        <View style={styles.testContainer}>
          <View style={styles.liveStats}>
            <StatsCard label="WPM" value={liveStats.wpm} color={colors.primary} />
            <StatsCard label="Accuracy" value={liveStats.accuracy} suffix="%" color={colors.success} />
          </View>
          <TypingTest
            text={activeText}
            onComplete={handleComplete}
            onProgress={handleProgress}
          />
        </View>
      )}

      {result && (
        <ScrollView contentContainerStyle={styles.resultContainer}>
          <Text style={styles.resultTitle}>Practice Complete!</Text>
          <View style={styles.resultStats}>
            <StatsCard label="WPM" value={result.wpm} color={colors.primary} />
            <StatsCard label="Accuracy" value={result.accuracy} suffix="%" color={colors.success} />
            <StatsCard label="Time" value={result.time} suffix="s" color={colors.accent} />
          </View>
          <View style={styles.resultActions}>
            <GameButton
              title="Try Again"
              variant="primary"
              size="md"
              fullWidth
              onPress={handleStart}
            />
            <GameButton
              title="Arena"
              variant="accent"
              size="md"
              fullWidth
              onPress={() => navigation.navigate('Arena')}
            />
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 20,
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
  startContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 24,
  },
  instructionText: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  testContainer: {
    flex: 1,
    gap: 16,
  },
  liveStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  resultContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: 24,
  },
  resultTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  resultStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  resultActions: {
    gap: 12,
    marginTop: 16,
  },
});
