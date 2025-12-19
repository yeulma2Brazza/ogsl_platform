import restClient from './restClient';
import { Dataset, Statistics, DataSource, HarvestingLog, User, AuthResponse, PaginationParams } from '../types';

export const api = {
  // Authentification
  auth: {
    login: (username: string, password: string) =>
      restClient.post<AuthResponse>('/auth/token/', { username, password }),
    
    refresh: (refreshToken: string) =>
      restClient.post<AuthResponse>('/auth/token/refresh/', { refresh: refreshToken }),
    
    getProfile: () =>
      restClient.get<User>('/users/me/'),
  },

  // Datasets
  datasets: {
    getAll: (params?: PaginationParams) =>
      restClient.get<{ count: number; next: string | null; previous: string | null; results: Dataset[] }>('/datasets/', { params }),
    
    getById: (id: number) =>
      restClient.get<Dataset>(`/datasets/${id}/`),
    
    search: (params: {
      q?: string;
      tags?: string;
      organization?: string;
      source?: string;
      page?: number;
    }) => restClient.get<{ count: number; next: string | null; previous: string | null; results: Dataset[] }>('/datasets/search/', { params }),
    
    bySource: (sourceId: number) =>
      restClient.get<Dataset[]>(`/datasets/by_source/?source_id=${sourceId}`),
    
    byTags: (tags: string) =>
      restClient.get<Dataset[]>(`/datasets/by_tags/?tags=${tags}`),
  },

  // Statistiques
  statistics: {
    getOverview: () =>
      restClient.get<Statistics>('/statistics/overview/'),
    
    getHarvestHistory: (days: number = 30) =>
      restClient.get<HarvestingLog[]>(`/statistics/harvest_history/?days=${days}`),
  },

  // Sources
  sources: {
    getAll: () =>
      restClient.get<DataSource[]>('/sources/'),
    
    getById: (id: number) =>
      restClient.get<DataSource>(`/sources/${id}/`),
  },

  // Logs
  logs: {
    getAll: () =>
      restClient.get<HarvestingLog[]>('/logs/'),
  },
};

export default api;