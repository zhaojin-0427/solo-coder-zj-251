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
  TireBatch,
  VehicleFault,
  TuningChangeHistory,
  LapDetail,
  PracticeSession,
  PracticeSessionWithDetails,
  SessionAggregateItem,
  SetupComparisonWithReason,
  RecommendedSetupWithReason,
  SetupDiff,
  SetupStabilityComparison,
  PracticeSessionCreate,
  LapDetailCreate,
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

export const tireBatchApi = {
  getTireBatches: () => api.get<TireBatch[]>('/tire-batches/'),
  getTireBatch: (id: number) => api.get<TireBatch>(`/tire-batches/${id}`),
  createTireBatch: (data: Omit<TireBatch, 'id' | 'created_at'>) =>
    api.post<TireBatch>('/tire-batches/', data),
};

export const vehicleFaultApi = {
  getVehicleFaults: (params?: { kart_model_id?: number; practice_session_id?: number }) =>
    api.get<VehicleFault[]>('/vehicle-faults/', { params }),
  createVehicleFault: (data: Omit<VehicleFault, 'id' | 'created_at'>) =>
    api.post<VehicleFault>('/vehicle-faults/', data),
  resolveFault: (id: number, resolution_notes?: string) =>
    api.put(`/vehicle-faults/${id}/resolve`, null, { params: { resolution_notes } }),
};

export const tuningChangeHistoryApi = {
  getTuningChangeHistories: (params?: { practice_session_id?: number; tuning_setup_id?: number }) =>
    api.get<TuningChangeHistory[]>('/tuning-change-histories/', { params }),
  createTuningChangeHistory: (data: Omit<TuningChangeHistory, 'id' | 'created_at'>) =>
    api.post<TuningChangeHistory>('/tuning-change-histories/', data),
};

export const lapDetailApi = {
  getLapDetails: (params?: { practice_session_id?: number }) =>
    api.get<LapDetail[]>('/lap-details/', { params }),
  createLapDetail: (data: LapDetailCreate) =>
    api.post<LapDetail>('/lap-details/', data),
  markAbnormal: (id: number, is_abnormal: boolean, abnormal_reason?: string) =>
    api.put(`/lap-details/${id}/mark-abnormal`, null, { params: { is_abnormal, abnormal_reason } }),
};

export const practiceSessionApi = {
  getPracticeSessions: (params?: { driver_id?: number; track_id?: number; kart_model_id?: number }) =>
    api.get<PracticeSession[]>('/practice-sessions/', { params }),
  getPracticeSessionsDetailed: (params?: { driver_id?: number; track_id?: number; kart_model_id?: number }) =>
    api.get<PracticeSessionWithDetails[]>('/practice-sessions/detailed/', { params }),
  getPracticeSession: (id: number) => api.get<PracticeSession>(`/practice-sessions/${id}`),
  createPracticeSession: (data: PracticeSessionCreate) =>
    api.post<PracticeSession>('/practice-sessions/', data),
  updatePracticeSession: (id: number, data: Partial<PracticeSessionCreate>) =>
    api.put<PracticeSession>(`/practice-sessions/${id}`, data),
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
  getSessionAggregates: (groupBy: string, params?: {
    track_id?: number;
    kart_model_id?: number;
    driver_id?: number;
    weather_condition?: string;
    time_of_day?: string;
    start_date?: string;
    end_date?: string;
  }) =>
    api.get<SessionAggregateItem[]>('/analysis/session-aggregates/', {
      params: { group_by: groupBy, ...params },
    }),
  compareTuningSetupsWithReason: (trackId: number, setupIds: number[]) =>
    api.get<SetupComparisonWithReason[]>('/analysis/compare-tuning-with-reason/', {
      params: { track_id: trackId, setup_ids: setupIds.join(',') },
    }),
  getRecommendedSetupWithReason: (trackId: number, kartModelId: number) =>
    api.get<RecommendedSetupWithReason[]>('/analysis/recommended-setup-with-reason/', {
      params: { track_id: trackId, kart_model_id: kartModelId },
    }),
  getSetupDiff: (setup1Id: number, setup2Id: number) =>
    api.get<SetupDiff[]>('/analysis/setup-diff/', {
      params: { setup1_id: setup1Id, setup2_id: setup2Id },
    }),
  getSetupStabilityComparison: (setup1Id: number, setup2Id: number, trackId: number) =>
    api.get<SetupStabilityComparison | { message: string }>('/analysis/setup-stability-comparison/', {
      params: { setup1_id: setup1Id, setup2_id: setup2Id, track_id: trackId },
    }),
};

export default api;
