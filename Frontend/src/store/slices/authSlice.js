import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import authService from '../../api/services/authService';

export const fetchUser = createAsyncThunk(
  'auth/fetchUser',
  async (_, { rejectWithValue }) => {
    try {
      return await authService.getCurrentUser();
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch user');
    }
  }
);

export const attemptSilentRefresh = createAsyncThunk(
  'auth/attemptSilentRefresh',
  async (_, { dispatch, rejectWithValue }) => {
    try {
      const data = await authService.refreshToken();
      await dispatch(fetchUser()).unwrap();
      return data.accessToken;
    } catch (error) {
      return rejectWithValue('Refresh failed');
    }
  }
);

export const logout = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      await authService.logout();
      return null;
    } catch (error) {
      console.error('Logout error', error);
      return rejectWithValue('Logout failed');
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    accessToken: null,
    loading: true,
    error: null,
  },
  reducers: {
    setAuthData: (state, action) => {
      state.accessToken = action.payload;
    },
    clearAuth: (state) => {
      state.user = null;
      state.accessToken = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchUser
      .addCase(fetchUser.pending, (state) => {
        state.error = null;
      })
      .addCase(fetchUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.loading = false;
      })
      .addCase(fetchUser.rejected, (state, action) => {
        state.user = null;
        state.loading = false;
        state.error = action.payload;
      })
      
      // attemptSilentRefresh
      .addCase(attemptSilentRefresh.pending, (state) => {
        state.loading = true;
      })
      .addCase(attemptSilentRefresh.fulfilled, (state, action) => {
        state.accessToken = action.payload;
        state.loading = false;
        state.error = null;
      })
      .addCase(attemptSilentRefresh.rejected, (state) => {
        state.user = null;
        state.accessToken = null;
        state.loading = false;
      })
      
      // logout
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.accessToken = null;
        state.loading = false;
      });
  },
});

export const { setAuthData, clearAuth } = authSlice.actions;

export default authSlice.reducer;

