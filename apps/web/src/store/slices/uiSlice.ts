import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface UiState {
  sidebarOpen: boolean;
  theme: 'light' | 'dark' | 'system';
  notifications: number;
  commandPaletteOpen: boolean;
}

const initialState: UiState = {
  sidebarOpen: true,
  theme: 'dark',
  notifications: 0,
  commandPaletteOpen: false,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar: (state) => { state.sidebarOpen = !state.sidebarOpen; },
    setSidebarOpen: (state, action: PayloadAction<boolean>) => { state.sidebarOpen = action.payload; },
    setTheme: (state, action: PayloadAction<'light' | 'dark' | 'system'>) => { state.theme = action.payload; },
    setNotifications: (state, action: PayloadAction<number>) => { state.notifications = action.payload; },
    toggleCommandPalette: (state) => { state.commandPaletteOpen = !state.commandPaletteOpen; },
    setCommandPaletteOpen: (state, action: PayloadAction<boolean>) => { state.commandPaletteOpen = action.payload; },
  },
});

export const { toggleSidebar, setSidebarOpen, setTheme, setNotifications, toggleCommandPalette, setCommandPaletteOpen } = uiSlice.actions;
export default uiSlice.reducer;
