import axios from 'axios';
import type {
  Driver,
  Track,
  KartModel,
  TuningSetup,
  LapRecord,
  LapRecordWithDetails,
  LeaderboardItem,
  TuningComparison,
  RecommendedSetup,
  LapDistributionItem,
  TireTrendItem,
  UtilizationItem,
  PopularSetup,
  DriverProgress,
} from '../types';

const API_BASE_URL = 'http://localhost:9602';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

export const driverApi = {
  getDrivers: () => api.get<Driver[]>('/drivers/'),
  createDriver: (data: Omit<Driver, 'id' | 'created_at'>) =>
    api.post<Driver>('/drivers/', data),
};

export const trackApi = {
  getTracks: () => api.get<Track[]>('/tracks/'),
  createTrack: (data: Omit<Track, 'id' | 'created_at'>) =>
    api.post<Track>('/tracks/', data),
};

export const kartModelApi = {
  getKartModels: () => api.get<KartModel[]>('/kart-models/'),
  createKartModel: (data: Omit<KartModel, 'id' | 'created_at'>) =>
    api.post<KartModel>('/kart-models/', data),
};

export const tuningSetupApi = {
  getTuningSetups: (params?: { driver_id?: number; kart_model_id?: number }) =>
    api.get<TuningSetup[]>('/tuning-setups/', { params }),
  getTuningSetup: (id: number) => api.get<TuningSetup>(`/tuning-setups/${id}`),
  createTuningSetup: (data: Omit<TuningSetup, 'id' | 'created_at' | 'driver' | 'kart_model'>) =>
    api.post<TuningSetup>('/tuning-setups/', data),
};

export const lapRecordApi = {
  getLapRecords: (params?: { driver_id?: number; track_id?: number; kart_model_id?: number }) =>
    api.get<LapRecord[]>('/lap-records/', { params }),
  getLapRecordsDetailed: (params?: { track_id?: number; limit?: number }) =>
    api.get<LapRecordWithDetails[]>('/lap-records/detailed/', { params }),
  createLapRecord: (data: Omit<LapRecord, 'id' | 'created_at'>) =>
    api.post<LapRecord>('/lap-records/', data),
};

export const analysisApi = {
  getLeaderboard: (trackId: number, limit?: number) =>
    api.get<LeaderboardItem[]>(`/leaderboard/${trackId}`, { params: { limit } }),
  compareTuningSetups: (trackId: number, setupIds: number[]) =>
    api.get<TuningComparison[]>('/analysis/compare-tuning/', {
      params: { track_id: trackId, setup_ids: setupIds.join(',') },
    }),
  getRecommendedSetup: (trackId: number, kartModelId: number) =>
    api.get<RecommendedSetup[]>('/analysis/recommended-setup/', {
      params: { track_id: trackId, kart_model_id: kartModelId },
    }),
  getLapDistribution: (trackId?: number) =>
    api.get<LapDistributionItem[]>('/analysis/lap-distribution/', {
      params: { track_id: trackId },
    }),
  getTireTrend: (days?: number) =>
    api.get<TireTrendItem[]>('/analysis/tire-trend/', { params: { days } }),
  getUtilization: () => api.get<UtilizationItem[]>('/analysis/utilization/'),
  getPopularSetups: (limit?: number) =>
    api.get<PopularSetup[]>('/analysis/popular-setups/', { params: { limit } }),
  getDriverProgress: (driverId: number, trackId?: number) =>
    api.get<DriverProgress | { message: string }>(`/analysis/driver-progress/${driverId}`, {
      params: { track_id: trackId },
    }),
};

export default api;
