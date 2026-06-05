export interface Driver {
  id: number;
  name: string;
  license_number: string;
  phone?: string;
  created_at: string;
}

export interface Track {
  id: number;
  name: string;
  length_km: number;
  location: string;
  created_at: string;
}

export interface KartModel {
  id: number;
  name: string;
  brand: string;
  engine_size: number;
  description?: string;
  created_at: string;
}

export interface TuningSetup {
  id: number;
  driver_id: number;
  kart_model_id: number;
  name: string;
  tire_pressure_front_left: number;
  tire_pressure_front_right: number;
  tire_pressure_rear_left: number;
  tire_pressure_rear_right: number;
  gear_ratio: number;
  seat_position: string;
  camber_front?: number;
  camber_rear?: number;
  toe_front?: number;
  toe_rear?: number;
  spring_rate_front?: number;
  spring_rate_rear?: number;
  anti_roll_bar?: string;
  notes?: string;
  created_at: string;
  driver?: Driver;
  kart_model?: KartModel;
}

export interface LapRecord {
  id: number;
  driver_id: number;
  track_id: number;
  kart_model_id: number;
  tuning_setup_id?: number;
  session_date: string;
  time_of_day: string;
  laps_completed: number;
  best_lap_time: number;
  avg_lap_time: number;
  tire_wear_front: number;
  tire_wear_rear: number;
  weather_condition: string;
  track_condition: string;
  fuel_consumption?: number;
  notes?: string;
  created_at: string;
}

export interface LapRecordWithDetails extends LapRecord {
  driver_name: string;
  track_name: string;
  kart_model_name: string;
  setup_name?: string;
}

export interface LeaderboardItem {
  rank: number;
  record_id: number;
  driver_name: string;
  kart_model_name: string;
  setup_name?: string;
  best_lap_time: number;
  avg_lap_time: number;
  session_date: string;
  weather_condition: string;
  track_condition: string;
}

export interface TuningComparison {
  setup_id: number;
  setup_name: string;
  kart_model: string;
  avg_best_lap: number;
  avg_avg_lap: number;
  total_sessions: number;
  avg_tire_wear_front: number;
  avg_tire_wear_rear: number;
  fuel_efficiency?: number;
}

export interface RecommendedSetup {
  setup_id: number;
  setup_name: string;
  kart_model: string;
  avg_best_lap: number;
  improvement_percent: number;
  confidence: number;
}

export interface LapDistributionItem {
  kart_model: string;
  min_lap: number;
  max_lap: number;
  avg_lap: number;
  median_lap: number;
  count: number;
  lap_times: number[];
}

export interface TireTrendItem {
  date: string;
  avg_front_wear: number;
  avg_rear_wear: number;
  session_count: number;
}

export interface UtilizationItem {
  hour: number;
  session_count: number;
  utilization_rate: number;
}

export interface PopularSetup {
  setup_id: number;
  setup_name: string;
  kart_model: string;
  usage_count: number;
  avg_best_lap: number;
}

export interface DriverProgress {
  first_session: string;
  last_session: string;
  total_sessions: number;
  first_best_lap: number;
  latest_best_lap: number;
  improvement_seconds: number;
  improvement_percent: number;
  total_laps: number;
  history: Array<{
    date: string;
    best_lap: number;
    avg_lap: number;
    track_id: number;
  }>;
}

export interface TireBatch {
  id: number;
  batch_number: string;
  brand: string;
  model: string;
  compound: string;
  manufacture_date: string;
  purchase_date: string;
  total_tires: number;
  used_tires: number;
  notes?: string;
  created_at: string;
}

export interface VehicleFault {
  id: number;
  kart_model_id: number;
  practice_session_id?: number;
  fault_type: string;
  description?: string;
  severity: string;
  detected_at: string;
  resolved: boolean;
  resolved_at?: string;
  resolution_notes?: string;
  created_at: string;
}

export interface TuningChangeHistory {
  id: number;
  practice_session_id: number;
  tuning_setup_id: number;
  change_type: string;
  old_value: string;
  new_value: string;
  changed_by: string;
  change_reason?: string;
  changed_at: string;
  created_at: string;
}

export interface LapDetail {
  id: number;
  practice_session_id: number;
  lap_number: number;
  lap_time: number;
  sector1_time?: number;
  sector2_time?: number;
  sector3_time?: number;
  speed_max?: number;
  speed_avg?: number;
  g_force_max?: number;
  tire_temp_front_left?: number;
  tire_temp_front_right?: number;
  tire_temp_rear_left?: number;
  tire_temp_rear_right?: number;
  is_abnormal: boolean;
  abnormal_reason?: string;
  notes?: string;
  created_at: string;
}

export interface PracticeSession {
  id: number;
  driver_id: number;
  track_id: number;
  kart_model_id: number;
  tuning_setup_id?: number;
  tire_batch_id?: number;
  session_date: string;
  time_of_day: string;
  weather_condition: string;
  track_condition: string;
  temperature?: number;
  humidity?: number;
  wind_speed?: number;
  total_laps: number;
  total_time: number;
  best_lap_time?: number;
  avg_lap_time?: number;
  lap_time_std?: number;
  tire_wear_front_start?: number;
  tire_wear_front_end?: number;
  tire_wear_rear_start?: number;
  tire_wear_rear_end?: number;
  fuel_used?: number;
  vehicle_utilization?: number;
  notes?: string;
  created_at: string;
  lap_details?: LapDetail[];
  tuning_change_histories?: TuningChangeHistory[];
  vehicle_faults?: VehicleFault[];
  driver?: Driver;
  track?: Track;
  kart_model?: KartModel;
  tuning_setup?: TuningSetup;
  tire_batch?: TireBatch;
}

export interface PracticeSessionWithDetails extends PracticeSession {
  driver_name: string;
  track_name: string;
  kart_model_name: string;
  setup_name?: string;
  tire_batch_number?: string;
  abnormal_lap_count: number;
  tuning_change_count: number;
  fault_count: number;
}

export interface SessionAggregateItem {
  group_key: string;
  group_value: string;
  session_count: number;
  total_laps: number;
  avg_best_lap_time: number;
  avg_avg_lap_time: number;
  avg_lap_std: number;
  avg_tire_wear_front: number;
  avg_tire_wear_rear: number;
  avg_fuel_used: number;
  avg_utilization: number;
  abnormal_lap_rate: number;
}

export interface SetupComparisonWithReason {
  setup_id: number;
  setup_name: string;
  kart_model: string;
  avg_best_lap: number;
  avg_avg_lap: number;
  total_sessions: number;
  avg_tire_wear_front: number;
  avg_tire_wear_rear: number;
  fuel_efficiency?: number;
  sample_size: number;
  applicable_conditions: string[];
  risk_warnings: string[];
  not_recommended_reasons: string[];
  overall_score: number;
}

export interface RecommendedSetupWithReason {
  setup_id: number;
  setup_name: string;
  kart_model: string;
  avg_best_lap: number;
  improvement_percent: number;
  confidence: number;
  sample_size: number;
  applicable_track_conditions: string[];
  applicable_weather: string[];
  applicable_time_periods: string[];
  risk_warnings: string[];
  contraindications: string[];
  key_benefits: string[];
}

export interface SetupDiff {
  parameter: string;
  old_value: string;
  new_value: string;
  change_percent?: number;
  impact_assessment: string;
}

export interface SetupStabilityComparison {
  setup1: {
    setup_id: number;
    setup_name: string;
    avg: number;
    std: number;
    cv: number;
    count: number;
    avg_front_wear: number;
    avg_rear_wear: number;
    avg_fuel?: number;
    avg_utilization: number;
  };
  setup2: {
    setup_id: number;
    setup_name: string;
    avg: number;
    std: number;
    cv: number;
    count: number;
    avg_front_wear: number;
    avg_rear_wear: number;
    avg_fuel?: number;
    avg_utilization: number;
  };
  comparison: {
    avg_diff: number;
    std_diff: number;
    cv_diff: number;
    front_wear_diff: number;
    rear_wear_diff: number;
    utilization_diff: number;
    more_stable: string;
  };
}

export interface LapDetailCreate {
  practice_session_id?: number;
  lap_number: number;
  lap_time: number;
  sector1_time?: number;
  sector2_time?: number;
  sector3_time?: number;
  speed_max?: number;
  speed_avg?: number;
  g_force_max?: number;
  tire_temp_front_left?: number;
  tire_temp_front_right?: number;
  tire_temp_rear_left?: number;
  tire_temp_rear_right?: number;
  is_abnormal?: boolean;
  abnormal_reason?: string;
  notes?: string;
}

export interface PracticeSessionCreate {
  driver_id: number;
  track_id: number;
  kart_model_id: number;
  tuning_setup_id?: number;
  tire_batch_id?: number;
  session_date: string;
  time_of_day: string;
  weather_condition: string;
  track_condition: string;
  temperature?: number;
  humidity?: number;
  wind_speed?: number;
  total_laps?: number;
  total_time?: number;
  best_lap_time?: number;
  avg_lap_time?: number;
  lap_time_std?: number;
  tire_wear_front_start?: number;
  tire_wear_front_end?: number;
  tire_wear_rear_start?: number;
  tire_wear_rear_end?: number;
  fuel_used?: number;
  vehicle_utilization?: number;
  notes?: string;
  lap_details?: LapDetailCreate[];
  tuning_change_histories?: TuningChangeHistory[];
  vehicle_faults?: VehicleFault[];
}
