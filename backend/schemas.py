from pydantic import BaseModel
from datetime import datetime
from typing import List, Optional

class DriverBase(BaseModel):
    name: str
    license_number: str
    phone: Optional[str] = None

class DriverCreate(DriverBase):
    pass

class Driver(DriverBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class TrackBase(BaseModel):
    name: str
    length_km: float
    location: str

class TrackCreate(TrackBase):
    pass

class Track(TrackBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class KartModelBase(BaseModel):
    name: str
    brand: str
    engine_size: float
    description: Optional[str] = None

class KartModelCreate(KartModelBase):
    pass

class KartModel(KartModelBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class TuningSetupBase(BaseModel):
    driver_id: int
    kart_model_id: int
    name: str
    tire_pressure_front_left: float
    tire_pressure_front_right: float
    tire_pressure_rear_left: float
    tire_pressure_rear_right: float
    gear_ratio: float
    seat_position: str
    camber_front: Optional[float] = None
    camber_rear: Optional[float] = None
    toe_front: Optional[float] = None
    toe_rear: Optional[float] = None
    spring_rate_front: Optional[float] = None
    spring_rate_rear: Optional[float] = None
    anti_roll_bar: Optional[str] = None
    notes: Optional[str] = None

class TuningSetupCreate(TuningSetupBase):
    pass

class TuningSetup(TuningSetupBase):
    id: int
    created_at: datetime
    driver: Optional[Driver] = None
    kart_model: Optional[KartModel] = None

    class Config:
        from_attributes = True

class LapRecordBase(BaseModel):
    driver_id: int
    track_id: int
    kart_model_id: int
    tuning_setup_id: Optional[int] = None
    session_date: datetime
    time_of_day: str
    laps_completed: int
    best_lap_time: float
    avg_lap_time: float
    tire_wear_front: float
    tire_wear_rear: float
    weather_condition: str
    track_condition: str
    fuel_consumption: Optional[float] = None
    notes: Optional[str] = None

class LapRecordCreate(LapRecordBase):
    pass

class LapRecord(LapRecordBase):
    id: int
    created_at: datetime
    driver: Optional[Driver] = None
    track: Optional[Track] = None
    kart_model: Optional[KartModel] = None
    tuning_setup: Optional[TuningSetup] = None

    class Config:
        from_attributes = True

class LapRecordWithDetails(LapRecord):
    driver_name: str
    track_name: str
    kart_model_name: str
    setup_name: Optional[str] = None

class TuningComparison(BaseModel):
    setup_id: int
    setup_name: str
    kart_model: str
    avg_best_lap: float
    avg_avg_lap: float
    total_sessions: int
    avg_tire_wear_front: float
    avg_tire_wear_rear: float
    fuel_efficiency: Optional[float] = None

class RecommendedSetup(BaseModel):
    setup_id: int
    setup_name: str
    kart_model: str
    avg_best_lap: float
    improvement_percent: float
    confidence: float

class LapDistributionItem(BaseModel):
    kart_model: str
    min_lap: float
    max_lap: float
    avg_lap: float
    median_lap: float
    count: int
    lap_times: List[float]

class TireTrendItem(BaseModel):
    date: str
    avg_front_wear: float
    avg_rear_wear: float
    session_count: int

class UtilizationItem(BaseModel):
    hour: int
    session_count: int
    utilization_rate: float

class PopularSetup(BaseModel):
    setup_id: int
    setup_name: str
    kart_model: str
    usage_count: int
    avg_best_lap: float

class TireBatchBase(BaseModel):
    batch_number: str
    brand: str
    model: str
    compound: str
    manufacture_date: datetime
    purchase_date: datetime
    total_tires: int
    used_tires: Optional[int] = 0
    notes: Optional[str] = None

class TireBatchCreate(TireBatchBase):
    pass

class TireBatch(TireBatchBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class VehicleFaultBase(BaseModel):
    kart_model_id: int
    practice_session_id: Optional[int] = None
    fault_type: str
    description: Optional[str] = None
    severity: str
    detected_at: datetime
    resolved: Optional[bool] = False
    resolved_at: Optional[datetime] = None
    resolution_notes: Optional[str] = None

class VehicleFaultCreate(VehicleFaultBase):
    pass

class VehicleFault(VehicleFaultBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class TuningChangeHistoryBase(BaseModel):
    practice_session_id: int
    tuning_setup_id: int
    change_type: str
    old_value: str
    new_value: str
    changed_by: str
    change_reason: Optional[str] = None
    changed_at: Optional[datetime] = None

class TuningChangeHistoryCreate(TuningChangeHistoryBase):
    pass

class TuningChangeHistory(TuningChangeHistoryBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class LapDetailBase(BaseModel):
    practice_session_id: int
    lap_number: int
    lap_time: float
    sector1_time: Optional[float] = None
    sector2_time: Optional[float] = None
    sector3_time: Optional[float] = None
    speed_max: Optional[float] = None
    speed_avg: Optional[float] = None
    g_force_max: Optional[float] = None
    tire_temp_front_left: Optional[float] = None
    tire_temp_front_right: Optional[float] = None
    tire_temp_rear_left: Optional[float] = None
    tire_temp_rear_right: Optional[float] = None
    is_abnormal: Optional[bool] = False
    abnormal_reason: Optional[str] = None
    notes: Optional[str] = None

class LapDetailCreate(LapDetailBase):
    pass

class LapDetail(LapDetailBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class PracticeSessionBase(BaseModel):
    driver_id: int
    track_id: int
    kart_model_id: int
    tuning_setup_id: Optional[int] = None
    tire_batch_id: Optional[int] = None
    session_date: datetime
    time_of_day: str
    weather_condition: str
    track_condition: str
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    wind_speed: Optional[float] = None
    total_laps: Optional[int] = 0
    total_time: Optional[float] = 0
    best_lap_time: Optional[float] = None
    avg_lap_time: Optional[float] = None
    lap_time_std: Optional[float] = None
    tire_wear_front_start: Optional[float] = None
    tire_wear_front_end: Optional[float] = None
    tire_wear_rear_start: Optional[float] = None
    tire_wear_rear_end: Optional[float] = None
    fuel_used: Optional[float] = None
    vehicle_utilization: Optional[float] = None
    notes: Optional[str] = None

class PracticeSessionCreate(PracticeSessionBase):
    lap_details: Optional[List[LapDetailCreate]] = None
    tuning_change_histories: Optional[List[TuningChangeHistoryCreate]] = None
    vehicle_faults: Optional[List[VehicleFaultCreate]] = None

class PracticeSessionUpdate(BaseModel):
    driver_id: Optional[int] = None
    track_id: Optional[int] = None
    kart_model_id: Optional[int] = None
    tuning_setup_id: Optional[int] = None
    tire_batch_id: Optional[int] = None
    session_date: Optional[datetime] = None
    time_of_day: Optional[str] = None
    weather_condition: Optional[str] = None
    track_condition: Optional[str] = None
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    wind_speed: Optional[float] = None
    total_laps: Optional[int] = None
    total_time: Optional[float] = None
    best_lap_time: Optional[float] = None
    avg_lap_time: Optional[float] = None
    lap_time_std: Optional[float] = None
    tire_wear_front_start: Optional[float] = None
    tire_wear_front_end: Optional[float] = None
    tire_wear_rear_start: Optional[float] = None
    tire_wear_rear_end: Optional[float] = None
    fuel_used: Optional[float] = None
    vehicle_utilization: Optional[float] = None
    notes: Optional[str] = None

class PracticeSession(PracticeSessionBase):
    id: int
    created_at: datetime
    lap_details: Optional[List[LapDetail]] = None
    tuning_change_histories: Optional[List[TuningChangeHistory]] = None
    vehicle_faults: Optional[List[VehicleFault]] = None
    driver: Optional[Driver] = None
    track: Optional[Track] = None
    kart_model: Optional[KartModel] = None
    tuning_setup: Optional[TuningSetup] = None
    tire_batch: Optional[TireBatch] = None

    class Config:
        from_attributes = True

class PracticeSessionWithDetails(PracticeSession):
    driver_name: str
    track_name: str
    kart_model_name: str
    setup_name: Optional[str] = None
    tire_batch_number: Optional[str] = None
    abnormal_lap_count: int
    tuning_change_count: int
    fault_count: int

class SessionReviewFilter(BaseModel):
    track_id: Optional[int] = None
    kart_model_id: Optional[int] = None
    driver_id: Optional[int] = None
    weather_condition: Optional[str] = None
    time_of_day: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None

class SessionAggregateItem(BaseModel):
    group_key: str
    group_value: str
    session_count: int
    total_laps: int
    avg_best_lap_time: float
    avg_avg_lap_time: float
    avg_lap_std: float
    avg_tire_wear_front: float
    avg_tire_wear_rear: float
    avg_fuel_used: float
    avg_utilization: float
    abnormal_lap_rate: float

class SetupComparisonWithReason(BaseModel):
    setup_id: int
    setup_name: str
    kart_model: str
    avg_best_lap: float
    avg_avg_lap: float
    total_sessions: int
    avg_tire_wear_front: float
    avg_tire_wear_rear: float
    fuel_efficiency: Optional[float] = None
    sample_size: int
    applicable_conditions: List[str]
    risk_warnings: List[str]
    not_recommended_reasons: List[str]
    overall_score: float

class RecommendedSetupWithReason(BaseModel):
    setup_id: int
    setup_name: str
    kart_model: str
    avg_best_lap: float
    improvement_percent: float
    confidence: float
    sample_size: int
    applicable_track_conditions: List[str]
    applicable_weather: List[str]
    applicable_time_periods: List[str]
    risk_warnings: List[str]
    contraindications: List[str]
    key_benefits: List[str]

class SetupDiff(BaseModel):
    parameter: str
    old_value: str
    new_value: str
    change_percent: Optional[float] = None
    impact_assessment: str
