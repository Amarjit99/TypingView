import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { authApi, userApi, setAccessToken } from '@/lib/api';

interface AuthState {
  user: any | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
};

export const login = createAsyncThunk('auth/login', async (data: { email: string; password: string }, { rejectWithValue }) => {
  try {
    const response = await authApi.login(data);
    const { user, tokens } = response.data.data;
    setAccessToken(tokens.accessToken);
    localStorage.setItem('accessToken', tokens.accessToken);
    localStorage.setItem('refreshToken', tokens.refreshToken);
    return user;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.error?.message || 'Login failed');
  }
});

export const register = createAsyncThunk('auth/register', async (data: { email: string; username: string; password: string; displayName?: string }, { rejectWithValue }) => {
  try {
    const response = await authApi.register(data);
    const { user, tokens } = response.data.data;
    setAccessToken(tokens.accessToken);
    localStorage.setItem('accessToken', tokens.accessToken);
    localStorage.setItem('refreshToken', tokens.refreshToken);
    return user;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.error?.message || 'Registration failed');
  }
});

export const fetchProfile = createAsyncThunk('auth/fetchProfile', async (_, { rejectWithValue }) => {
  try {
    const response = await userApi.getProfile();
    return response.data.data;
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.error?.message || 'Failed to fetch profile');
  }
});

export const logout = createAsyncThunk('auth/logout', async () => {
  try {
    await authApi.logout();
  } catch {
    // ignore
  } finally {
    setAccessToken(null);
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<any>) => {
      state.user = action.payload;
      state.isAuthenticated = !!action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(login.fulfilled, (state, action) => { state.isLoading = false; state.isAuthenticated = true; state.user = action.payload; })
      .addCase(login.rejected, (state, action) => { state.isLoading = false; state.error = action.payload as string; })
      .addCase(register.pending, (state) => { state.isLoading = true; state.error = null; })
      .addCase(register.fulfilled, (state, action) => { state.isLoading = false; state.isAuthenticated = true; state.user = action.payload; })
      .addCase(register.rejected, (state, action) => { state.isLoading = false; state.error = action.payload as string; })
      .addCase(fetchProfile.pending, (state) => { state.isLoading = true; })
      .addCase(fetchProfile.fulfilled, (state, action) => { state.isLoading = false; state.isAuthenticated = true; state.user = action.payload; })
      .addCase(fetchProfile.rejected, (state) => { state.isLoading = false; state.isAuthenticated = false; state.user = null; })
      .addCase(logout.fulfilled, (state) => { state.user = null; state.isAuthenticated = false; state.isLoading = false; });
  },
});

export const { setUser, clearError } = authSlice.actions;
export default authSlice.reducer;
