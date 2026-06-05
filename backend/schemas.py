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
