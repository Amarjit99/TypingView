import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Dimensions,
  Platform,
} from 'react-native';
import { colors } from '../theme/colors';
import * as Haptics from 'expo-haptics';

interface TypingTestProps {
  text: string;
  onComplete: (result: { wpm: number; accuracy: number; time: number }) => void;
  onProgress?: (progress: { current: number; total: number; wpm: number; accuracy: number }) => void;
  timeLimit?: number;
}

export default function TypingTest({ text, onComplete, onProgress, timeLimit }: TypingTestProps) {
  const words = text.split(' ');
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [input, setInput] = useState('');
  const [errors, setErrors] = useState<Set<number>>(new Set());
  const [startTime, setStartTime] = useState<number | null>(null);
  const [correctChars, setCorrectChars] = useState(0);
  const [totalChars, setTotalChars] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const scrollRef = useRef<ScrollView>(null);

  const getWPM = useCallback(() => {
    if (!startTime) return 0;
    const elapsed = (Date.now() - startTime) / 1000 / 60;
    if (elapsed === 0) return 0;
    return Math.round(correctChars / 5 / elapsed);
  }, [startTime, correctChars]);

  const getAccuracy = useCallback(() => {
    if (totalChars === 0) return 100;
    return Math.round(((totalChars - errors.size) / totalChars) * 100);
  }, [totalChars, errors]);

  useEffect(() => {
    if (isComplete) return;
    if (onProgress) {
      onProgress({
        current: currentWordIndex,
        total: words.length,
        wpm: getWPM(),
        accuracy: getAccuracy(),
      });
    }
  }, [currentWordIndex, getWPM, getAccuracy, isComplete]);

  const handleInputChange = useCallback(
    (val: string) => {
      if (isComplete) return;
      if (!startTime) setStartTime(Date.now());

      const lastChar = val.slice(-1);
      if (lastChar === ' ' || lastChar === '\n') {
        const typedWord = val.trim();
        if (typedWord.length === 0) return;

        setTotalChars((c) => c + typedWord.length);
        const correct = typedWord === words[currentWordIndex];
        if (!correct) {
          setErrors((prev) => new Set(prev).add(currentWordIndex));
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        } else {
          setCorrectChars((c) => c + typedWord.length + 1);
          if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
        }

        const nextIndex = currentWordIndex + 1;
        if (nextIndex >= words.length) {
          setIsComplete(true);
          const elapsed = (Date.now() - (startTime || Date.now())) / 1000;
          const wpm = Math.round((correctChars + (correct ? typedWord.length + 1 : 0)) / 5 / (elapsed / 60));
          const accuracy = Math.round(
            ((totalChars + typedWord.length - (errors.size + (correct ? 0 : 1))) /
              (totalChars + typedWord.length)) *
              100
          );
          onComplete({ wpm, accuracy, time: Math.round(elapsed) });
          return;
        }

        setCurrentWordIndex(nextIndex);
        setInput('');
      } else {
        setInput(val);
      }
    },
    [currentWordIndex, words, startTime, correctChars, totalChars, errors, isComplete, onComplete]
  );

  const renderText = () => {
    return words.map((word, i) => {
      let color = colors.textSecondary;
      let bg = 'transparent';
      if (i < currentWordIndex) {
        color = errors.has(i) ? colors.error : colors.success;
      } else if (i === currentWordIndex) {
        color = colors.text;
        bg = colors.primary + '15';
      }

      return (
        <View
          key={i}
          style={[
            styles.word,
            { backgroundColor: bg },
            i === currentWordIndex && styles.currentWord,
          ]}
        >
          {word.split('').map((char, j) => {
            let charColor = color;
            if (i === currentWordIndex && j < input.length) {
              charColor = input[j] === char ? colors.success : colors.error;
            }
            return (
              <Text key={j} style={[styles.char, { color: charColor }]}>
                {char}
              </Text>
            );
          })}
        </View>
      );
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.textContainer}>
        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.textScroll}
        >
          <View style={styles.textRow}>{renderText()}</View>
        </ScrollView>
      </View>
      <TextInput
        ref={inputRef}
        value={input}
        onChangeText={handleInputChange}
        style={styles.input}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        spellCheck={false}
        placeholder="Type here..."
        placeholderTextColor={colors.textSecondary}
      />
    </View>
  );
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
  },
  textContainer: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 100,
  },
  textScroll: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  textRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  word: {
    flexDirection: 'row',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
    margin: 2,
  },
  currentWord: {
    borderWidth: 1,
    borderColor: colors.primary + '40',
  },
  char: {
    fontSize: 18,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    lineHeight: 26,
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    color: colors.text,
    fontSize: 18,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    borderWidth: 1,
    borderColor: colors.border,
    textAlign: 'center',
  },
});
