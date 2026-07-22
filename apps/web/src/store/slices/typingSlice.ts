import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface TypingState {
  currentText: string;
  typedChars: string[];
  currentPosition: number;
  startTime: number | null;
  isActive: boolean;
  isCompleted: boolean;
  wpm: number;
  accuracy: number;
  errors: number;
  mode: string;
  duration: number;
}

const initialState: TypingState = {
  currentText: '',
  typedChars: [],
  currentPosition: 0,
  startTime: null,
  isActive: false,
  isCompleted: false,
  wpm: 0,
  accuracy: 100,
  errors: 0,
  mode: 'timed',
  duration: 15,
};

const typingSlice = createSlice({
  name: 'typing',
  initialState,
  reducers: {
    setText: (state, action: PayloadAction<string>) => { state.currentText = action.payload; },
    setTypedChars: (state, action: PayloadAction<string[]>) => { state.typedChars = action.payload; },
    setCurrentPosition: (state, action: PayloadAction<number>) => { state.currentPosition = action.payload; },
    startTyping: (state) => { state.isActive = true; state.startTime = Date.now(); state.isCompleted = false; state.typedChars = []; state.currentPosition = 0; state.wpm = 0; state.errors = 0; },
    finishTyping: (state) => { state.isActive = false; state.isCompleted = true; },
    updateStats: (state, action: PayloadAction<{ wpm: number; accuracy: number; errors: number }>) => { state.wpm = action.payload.wpm; state.accuracy = action.payload.accuracy; state.errors = action.payload.errors; },
    setMode: (state, action: PayloadAction<string>) => { state.mode = action.payload; },
    setDuration: (state, action: PayloadAction<number>) => { state.duration = action.payload; },
    resetTyping: () => initialState,
  },
});

export const { setText, setTypedChars, setCurrentPosition, startTyping, finishTyping, updateStats, setMode, setDuration, resetTyping } = typingSlice.actions;
export default typingSlice.reducer;
