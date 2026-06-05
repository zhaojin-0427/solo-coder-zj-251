from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime

class Driver(Base):
    __tablename__ = "drivers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), index=True)
    license_number = Column(String(50), unique=True, index=True)
    phone = Column(String(20))
    created_at = Column(DateTime, default=datetime.utcnow)

    lap_records = relationship("LapRecord", back_populates="driver")
    tuning_setups = relationship("TuningSetup", back_populates="driver")
    practice_sessions = relationship("PracticeSession", back_populates="driver")

class Track(Base):
    __tablename__ = "tracks"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), index=True)
    length_km = Column(Float)
    location = Column(String(200))
    created_at = Column(DateTime, default=datetime.utcnow)

    lap_records = relationship("LapRecord", back_populates="track")
    practice_sessions = relationship("PracticeSession", back_populates="track")

class KartModel(Base):
    __tablename__ = "kart_models"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), index=True)
    brand = Column(String(100))
    engine_size = Column(Float)
    description = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

    lap_records = relationship("LapRecord", back_populates="kart_model")
    tuning_setups = relationship("TuningSetup", back_populates="kart_model")
    practice_sessions = relationship("PracticeSession", back_populates="kart_model")
    vehicle_faults = relationship("VehicleFault", back_populates="kart_model")

class TuningSetup(Base):
    __tablename__ = "tuning_setups"

    id = Column(Integer, primary_key=True, index=True)
    driver_id = Column(Integer, ForeignKey("drivers.id"))
    kart_model_id = Column(Integer, ForeignKey("kart_models.id"))
    name = Column(String(100))
    tire_pressure_front_left = Column(Float)
    tire_pressure_front_right = Column(Float)
    tire_pressure_rear_left = Column(Float)
    tire_pressure_rear_right = Column(Float)
    gear_ratio = Column(Float)
    seat_position = Column(String(50))
    camber_front = Column(Float)
    camber_rear = Column(Float)
    toe_front = Column(Float)
    toe_rear = Column(Float)
    spring_rate_front = Column(Float)
    spring_rate_rear = Column(Float)
    anti_roll_bar = Column(String(50))
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

    driver = relationship("Driver", back_populates="tuning_setups")
    kart_model = relationship("KartModel", back_populates="tuning_setups")
    lap_records = relationship("LapRecord", back_populates="tuning_setup")
    tuning_change_histories = relationship("TuningChangeHistory", back_populates="tuning_setup")
    practice_sessions = relationship("PracticeSession", back_populates="tuning_setup")

class LapRecord(Base):
    __tablename__ = "lap_records"

    id = Column(Integer, primary_key=True, index=True)
    driver_id = Column(Integer, ForeignKey("drivers.id"))
    track_id = Column(Integer, ForeignKey("tracks.id"))
    kart_model_id = Column(Integer, ForeignKey("kart_models.id"))
    tuning_setup_id = Column(Integer, ForeignKey("tuning_setups.id"))
    session_date = Column(DateTime)
    time_of_day = Column(String(20))
    laps_completed = Column(Integer)
    best_lap_time = Column(Float)
    avg_lap_time = Column(Float)
    tire_wear_front = Column(Float)
    tire_wear_rear = Column(Float)
    weather_condition = Column(String(50))
    track_condition = Column(String(50))
    fuel_consumption = Column(Float)
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

    driver = relationship("Driver", back_populates="lap_records")
    track = relationship("Track", back_populates="lap_records")
    kart_model = relationship("KartModel", back_populates="lap_records")
    tuning_setup = relationship("TuningSetup", back_populates="lap_records")

class TireBatch(Base):
    __tablename__ = "tire_batches"

    id = Column(Integer, primary_key=True, index=True)
    batch_number = Column(String(100), unique=True, index=True)
    brand = Column(String(100))
    model = Column(String(100))
    compound = Column(String(50))
    manufacture_date = Column(DateTime)
    purchase_date = Column(DateTime)
    total_tires = Column(Integer)
    used_tires = Column(Integer, default=0)
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

    practice_sessions = relationship("PracticeSession", back_populates="tire_batch")

class VehicleFault(Base):
    __tablename__ = "vehicle_faults"

    id = Column(Integer, primary_key=True, index=True)
    kart_model_id = Column(Integer, ForeignKey("kart_models.id"))
    practice_session_id = Column(Integer, ForeignKey("practice_sessions.id"))
    fault_type = Column(String(100))
    description = Column(Text)
    severity = Column(String(50))
    detected_at = Column(DateTime)
    resolved = Column(Boolean, default=False)
    resolved_at = Column(DateTime)
    resolution_notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

    kart_model = relationship("KartModel", back_populates="vehicle_faults")
    practice_session = relationship("PracticeSession", back_populates="vehicle_faults")

class TuningChangeHistory(Base):
    __tablename__ = "tuning_change_histories"

    id = Column(Integer, primary_key=True, index=True)
    practice_session_id = Column(Integer, ForeignKey("practice_sessions.id"))
    tuning_setup_id = Column(Integer, ForeignKey("tuning_setups.id"))
    change_type = Column(String(100))
    old_value = Column(String(200))
    new_value = Column(String(200))
    changed_by = Column(String(100))
    change_reason = Column(Text)
    changed_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)

    practice_session = relationship("PracticeSession", back_populates="tuning_change_histories")
    tuning_setup = relationship("TuningSetup", back_populates="tuning_change_histories")

class PracticeSession(Base):
    __tablename__ = "practice_sessions"

    id = Column(Integer, primary_key=True, index=True)
    driver_id = Column(Integer, ForeignKey("drivers.id"))
    track_id = Column(Integer, ForeignKey("tracks.id"))
    kart_model_id = Column(Integer, ForeignKey("kart_models.id"))
    tuning_setup_id = Column(Integer, ForeignKey("tuning_setups.id"))
    tire_batch_id = Column(Integer, ForeignKey("tire_batches.id"))
    session_date = Column(DateTime)
    time_of_day = Column(String(20))
    weather_condition = Column(String(50))
    track_condition = Column(String(50))
    temperature = Column(Float)
    humidity = Column(Float)
    wind_speed = Column(Float)
    total_laps = Column(Integer, default=0)
    total_time = Column(Float, default=0)
    best_lap_time = Column(Float)
    avg_lap_time = Column(Float)
    lap_time_std = Column(Float)
    tire_wear_front_start = Column(Float)
    tire_wear_front_end = Column(Float)
    tire_wear_rear_start = Column(Float)
    tire_wear_rear_end = Column(Float)
    fuel_used = Column(Float)
    vehicle_utilization = Column(Float)
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

    driver = relationship("Driver", back_populates="practice_sessions")
    track = relationship("Track", back_populates="practice_sessions")
    kart_model = relationship("KartModel", back_populates="practice_sessions")
    tuning_setup = relationship("TuningSetup", back_populates="practice_sessions")
    tire_batch = relationship("TireBatch", back_populates="practice_sessions")
    lap_details = relationship("LapDetail", back_populates="practice_session", cascade="all, delete-orphan")
    tuning_change_histories = relationship("TuningChangeHistory", back_populates="practice_session", cascade="all, delete-orphan")
    vehicle_faults = relationship("VehicleFault", back_populates="practice_session", cascade="all, delete-orphan")

class LapDetail(Base):
    __tablename__ = "lap_details"

    id = Column(Integer, primary_key=True, index=True)
    practice_session_id = Column(Integer, ForeignKey("practice_sessions.id"))
    lap_number = Column(Integer)
    lap_time = Column(Float)
    sector1_time = Column(Float)
    sector2_time = Column(Float)
    sector3_time = Column(Float)
    speed_max = Column(Float)
    speed_avg = Column(Float)
    g_force_max = Column(Float)
    tire_temp_front_left = Column(Float)
    tire_temp_front_right = Column(Float)
    tire_temp_rear_left = Column(Float)
    tire_temp_rear_right = Column(Float)
    is_abnormal = Column(Boolean, default=False)
    abnormal_reason = Column(String(200))
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

    practice_session = relationship("PracticeSession", back_populates="lap_details")
