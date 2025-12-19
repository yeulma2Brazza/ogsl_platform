import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Dataset, DatasetState, PaginationParams, PaginatedResponse } from '../../types';
import { api } from '../../api/endpoints';

const initialState: DatasetState = {
  datasets: [],
  selectedDataset: null,
  pagination: {
    count: 0,
    next: null,
    previous: null,
  },
  filters: {
    page: 1,
    pageSize: 20,
  },
  isLoading: false,
  error: null,
};

// Helper function to extract data from API response
const extractDataFromResponse = (response: any) => {
  // DRF paginated response
  if (response.results && Array.isArray(response.results)) {
    return {
      data: response.results,
      count: response.count,
      next: response.next,
      previous: response.previous,
    };
  }
  
  // Simple array response
  if (Array.isArray(response)) {
    return {
      data: response,
      count: response.length,
      next: null,
      previous: null,
    };
  }
  
  // API response with data field
  if (response.data && Array.isArray(response.data)) {
    return {
      data: response.data,
      count: response.data.length,
      next: response.next || null,
      previous: response.previous || null,
    };
  }
  
  // Fallback
  return {
    data: [],
    count: 0,
    next: null,
    previous: null,
  };
};

// Thunk pour récupérer les datasets
export const fetchDatasets = createAsyncThunk(
  'datasets/fetchDatasets',
  async (params: PaginationParams = {}, { rejectWithValue }) => {
    try {
      const response = await api.datasets.getAll(params);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data || 'Erreur lors de la récupération des datasets');
    }
  }
);

// Thunk pour rechercher des datasets
export const searchDatasets = createAsyncThunk(
  'datasets/searchDatasets',
  async (searchParams: { q?: string; tags?: string; organization?: string; source?: string }, { rejectWithValue }) => {
    try {
      const response = await api.datasets.search(searchParams);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data || 'Erreur lors de la recherche');
    }
  }
);

// Thunk pour récupérer un dataset spécifique
export const fetchDatasetById = createAsyncThunk(
  'datasets/fetchDatasetById',
  async (id: number, { rejectWithValue }) => {
    try {
      const response = await api.datasets.getById(id);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data || 'Dataset non trouvé');
    }
  }
);

const datasetSlice = createSlice({
  name: 'datasets',
  initialState,
  reducers: {
    setFilters: (state, action: PayloadAction<PaginationParams>) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearFilters: (state) => {
      state.filters = {
        page: 1,
        pageSize: 20,
      };
    },
    clearSelectedDataset: (state) => {
      state.selectedDataset = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchDatasets
      .addCase(fetchDatasets.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchDatasets.fulfilled, (state, action) => {
        state.isLoading = false;
        const { data, count, next, previous } = extractDataFromResponse(action.payload);
        state.datasets = data;
        state.pagination = {
          count: count || 0,
          next: next || null,
          previous: previous || null,
        };
      })
      .addCase(fetchDatasets.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      
      // searchDatasets
      .addCase(searchDatasets.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(searchDatasets.fulfilled, (state, action) => {
        state.isLoading = false;
        const { data, count, next, previous } = extractDataFromResponse(action.payload);
        state.datasets = data;
        state.pagination = {
          count: count || 0,
          next: next || null,
          previous: previous || null,
        };
      })
      .addCase(searchDatasets.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      
      // fetchDatasetById
      .addCase(fetchDatasetById.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchDatasetById.fulfilled, (state, action) => {
        state.isLoading = false;
        state.selectedDataset = action.payload;
      })
      .addCase(fetchDatasetById.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { setFilters, clearFilters, clearSelectedDataset } = datasetSlice.actions;
export default datasetSlice.reducer;