import { createSlice } from '@reduxjs/toolkit';
import { StatisticsState } from '../../types';

const initialState: StatisticsState = {
  overview: null,
  isLoading: false,
  error: null,
};

const statsSlice = createSlice({
  name: 'statistics',
  initialState,
  reducers: {},
});

export default statsSlice.reducer;