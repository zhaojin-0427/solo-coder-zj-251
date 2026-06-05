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
