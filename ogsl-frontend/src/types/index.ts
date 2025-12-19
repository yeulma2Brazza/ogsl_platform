// Types pour les données de l'API

export interface User {
  id: number;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  is_staff: boolean;
}

export interface Dataset {
  id: number;
  external_id: string;
  name: string;
  title: string;
  description?: string;
  notes?: string;
  author?: string;
  author_email?: string;
  maintainer?: string;
  maintainer_email?: string;
  url?: string;
  license_url?: string;
  organization?: string;
  tags: string[];
  groups: string[];
  metadata_created?: string;
  metadata_modified?: string;
  num_resources: number;
  num_tags: number;
  source_name: string;
  harvested_at: string;
  updated_at: string;
  is_active: boolean;
}

export interface Resource {
  id: number;
  external_id: string;
  name: string;
  description?: string;
  format?: string;
  mimetype?: string;
  resource_type?: string;
  url?: string;
  size?: number;
  created?: string;
  last_modified?: string;
  harvested_at: string;
}

export interface DataSource {
  id: number;
  name: string;
  api_url: string;
  is_active: boolean;
  last_harvest?: string;
  created_at: string;
  updated_at: string;
}

export interface HarvestingLog {
  id: number;
  source_name: string;
  status: 'SUCCESS' | 'PARTIAL' | 'FAILED';
  datasets_harvested: number;
  datasets_updated: number;
  datasets_created: number;
  errors?: string;
  started_at: string;
  completed_at?: string;
  duration_seconds?: number;
}

export interface Statistics {
  total_datasets: number;
  total_resources: number;
  datasets_by_source: Record<string, number>;
  datasets_by_organization: Record<string, number>;
  top_tags: Array<{ tag: string; count: number }>;
  recent_harvests: number;
}

export interface AuthResponse {
  access: string;
  refresh: string;
}

export interface ApiResponse<T> {
  data: T;
  count?: number;
  next?: string;
  previous?: string;
}

export interface PaginationParams {
  page?: number;
  pageSize?: number;
  search?: string;
  source?: string;
  organization?: string;
  tags?: string[];
}

// Types pour Redux
export interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface DatasetState {
  datasets: Dataset[];
  selectedDataset: Dataset | null;
  pagination: {
    count: number;
    next: string | null;
    previous: string | null;
  };
  filters: PaginationParams;
  isLoading: boolean;
  error: string | null;
}

export interface StatisticsState {
  overview: Statistics | null;
  isLoading: boolean;
  error: string | null;
}

// Ajoute ces interfaces
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface DRFResponse<T> {
  data?: T;
  results?: T[];
  count?: number;
  next?: string | null;
  previous?: string | null;
}


// Mettre à jour DatasetState
export interface DatasetState {
  datasets: Dataset[];
  selectedDataset: Dataset | null;
  pagination: {
    count: number;
    next: string | null;
    previous: string | null;
  };
  filters: PaginationParams;
  isLoading: boolean;
  error: string | null;
}