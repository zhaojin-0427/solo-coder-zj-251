from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text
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

class Track(Base):
    __tablename__ = "tracks"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), index=True)
    length_km = Column(Float)
    location = Column(String(200))
    created_at = Column(DateTime, default=datetime.utcnow)

    lap_records = relationship("LapRecord", back_populates="track")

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
