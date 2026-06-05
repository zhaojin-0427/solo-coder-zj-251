from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from typing import List, Optional, Dict
from datetime import datetime, timedelta
import models
import schemas

def get_driver(db: Session, driver_id: int):
    return db.query(models.Driver).filter(models.Driver.id == driver_id).first()

def get_driver_by_license(db: Session, license_number: str):
    return db.query(models.Driver).filter(models.Driver.license_number == license_number).first()

def get_drivers(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Driver).offset(skip).limit(limit).all()

def create_driver(db: Session, driver: schemas.DriverCreate):
    db_driver = models.Driver(**driver.model_dump())
    db.add(db_driver)
    db.commit()
    db.refresh(db_driver)
    return db_driver

def get_track(db: Session, track_id: int):
    return db.query(models.Track).filter(models.Track.id == track_id).first()

def get_tracks(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Track).offset(skip).limit(limit).all()

def create_track(db: Session, track: schemas.TrackCreate):
    db_track = models.Track(**track.model_dump())
    db.add(db_track)
    db.commit()
    db.refresh(db_track)
    return db_track

def get_kart_model(db: Session, kart_model_id: int):
    return db.query(models.KartModel).filter(models.KartModel.id == kart_model_id).first()

def get_kart_models(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.KartModel).offset(skip).limit(limit).all()

def create_kart_model(db: Session, kart_model: schemas.KartModelCreate):
    db_kart_model = models.KartModel(**kart_model.model_dump())
    db.add(db_kart_model)
    db.commit()
    db.refresh(db_kart_model)
    return db_kart_model

def get_tuning_setup(db: Session, setup_id: int):
    return db.query(models.TuningSetup).filter(models.TuningSetup.id == setup_id).first()

def get_tuning_setups(db: Session, driver_id: Optional[int] = None, kart_model_id: Optional[int] = None, skip: int = 0, limit: int = 100):
    query = db.query(models.TuningSetup)
    if driver_id:
        query = query.filter(models.TuningSetup.driver_id == driver_id)
    if kart_model_id:
        query = query.filter(models.TuningSetup.kart_model_id == kart_model_id)
    return query.offset(skip).limit(limit).all()

def create_tuning_setup(db: Session, setup: schemas.TuningSetupCreate):
    db_setup = models.TuningSetup(**setup.model_dump())
    db.add(db_setup)
    db.commit()
    db.refresh(db_setup)
    return db_setup

def get_lap_record(db: Session, record_id: int):
    return db.query(models.LapRecord).filter(models.LapRecord.id == record_id).first()

def get_lap_records(db: Session, driver_id: Optional[int] = None, track_id: Optional[int] = None, 
                    kart_model_id: Optional[int] = None, skip: int = 0, limit: int = 100):
    query = db.query(models.LapRecord)
    if driver_id:
        query = query.filter(models.LapRecord.driver_id == driver_id)
    if track_id:
        query = query.filter(models.LapRecord.track_id == track_id)
    if kart_model_id:
        query = query.filter(models.LapRecord.kart_model_id == kart_model_id)
    return query.order_by(models.LapRecord.best_lap_time.asc()).offset(skip).limit(limit).all()

def get_lap_records_with_details(db: Session, track_id: Optional[int] = None, limit: int = 100):
    query = db.query(
        models.LapRecord,
        models.Driver.name.label('driver_name'),
        models.Track.name.label('track_name'),
        models.KartModel.name.label('kart_model_name'),
        models.TuningSetup.name.label('setup_name')
    ).join(
        models.Driver, models.LapRecord.driver_id == models.Driver.id
    ).join(
        models.Track, models.LapRecord.track_id == models.Track.id
    ).join(
        models.KartModel, models.LapRecord.kart_model_id == models.KartModel.id
    ).outerjoin(
        models.TuningSetup, models.LapRecord.tuning_setup_id == models.TuningSetup.id
    )
    if track_id:
        query = query.filter(models.LapRecord.track_id == track_id)
    results = query.order_by(models.LapRecord.best_lap_time.asc()).limit(limit).all()
    return results

def create_lap_record(db: Session, lap_record: schemas.LapRecordCreate):
    db_lap_record = models.LapRecord(**lap_record.model_dump())
    db.add(db_lap_record)
    db.commit()
    db.refresh(db_lap_record)
    return db_lap_record

def get_leaderboard(db: Session, track_id: int, limit: int = 20):
    subquery = db.query(
        models.LapRecord.driver_id,
        func.min(models.LapRecord.best_lap_time).label('best_time')
    ).filter(
        models.LapRecord.track_id == track_id
    ).group_by(
        models.LapRecord.driver_id
    ).subquery()

    query = db.query(
        models.LapRecord,
        models.Driver.name.label('driver_name'),
        models.Track.name.label('track_name'),
        models.KartModel.name.label('kart_model_name'),
        models.TuningSetup.name.label('setup_name')
    ).join(
        subquery,
        and_(
            models.LapRecord.driver_id == subquery.c.driver_id,
            models.LapRecord.best_lap_time == subquery.c.best_time
        )
    ).join(
        models.Driver, models.LapRecord.driver_id == models.Driver.id
    ).join(
        models.Track, models.LapRecord.track_id == models.Track.id
    ).join(
        models.KartModel, models.LapRecord.kart_model_id == models.KartModel.id
    ).outerjoin(
        models.TuningSetup, models.LapRecord.tuning_setup_id == models.TuningSetup.id
    ).filter(
        models.LapRecord.track_id == track_id
    ).order_by(
        models.LapRecord.best_lap_time.asc()
    ).distinct(
        models.LapRecord.driver_id
    ).limit(limit)

    return query.all()

def compare_tuning_setups(db: Session, track_id: int, setup_ids: List[int]):
    results = []
    for setup_id in setup_ids:
        records = db.query(models.LapRecord).filter(
            models.LapRecord.track_id == track_id,
            models.LapRecord.tuning_setup_id == setup_id
        ).all()
        
        if not records:
            continue
            
        setup = db.query(models.TuningSetup).filter(models.TuningSetup.id == setup_id).first()
        kart_model = db.query(models.KartModel).filter(models.KartModel.id == setup.kart_model_id).first() if setup else None
        
        avg_best = sum(r.best_lap_time for r in records) / len(records)
        avg_avg = sum(r.avg_lap_time for r in records) / len(records)
        avg_front_wear = sum(r.tire_wear_front for r in records) / len(records)
        avg_rear_wear = sum(r.tire_wear_rear for r in records) / len(records)
        
        fuel_records = [r.fuel_consumption for r in records if r.fuel_consumption and r.fuel_consumption > 0]
        fuel_efficiency = sum(fuel_records) / len(fuel_records) if fuel_records else None
        
        results.append(schemas.TuningComparison(
            setup_id=setup_id,
            setup_name=setup.name if setup else f"Setup {setup_id}",
            kart_model=kart_model.name if kart_model else "Unknown",
            avg_best_lap=avg_best,
            avg_avg_lap=avg_avg,
            total_sessions=len(records),
            avg_tire_wear_front=avg_front_wear,
            avg_tire_wear_rear=avg_rear_wear,
            fuel_efficiency=fuel_efficiency
        ))
    
    return sorted(results, key=lambda x: x.avg_best_lap)

def get_recommended_setup(db: Session, track_id: int, kart_model_id: int):
    records = db.query(models.LapRecord).filter(
        models.LapRecord.track_id == track_id,
        models.LapRecord.kart_model_id == kart_model_id,
        models.LapRecord.tuning_setup_id.isnot(None)
    ).all()
    
    if not records:
        return []
    
    setup_stats = {}
    for r in records:
        sid = r.tuning_setup_id
        if sid not in setup_stats:
            setup_stats[sid] = []
        setup_stats[sid].append(r)
    
    overall_avg = sum(r.best_lap_time for r in records) / len(records)
    
    recommendations = []
    for sid, recs in setup_stats.items():
        if len(recs) < 3:
            continue
        setup = db.query(models.TuningSetup).filter(models.TuningSetup.id == sid).first()
        kart_model = db.query(models.KartModel).filter(models.KartModel.id == setup.kart_model_id).first() if setup else None
        
        avg_best = sum(r.best_lap_time for r in recs) / len(recs)
        improvement = ((overall_avg - avg_best) / overall_avg) * 100
        confidence = min(1.0, len(recs) / 10.0)
        
        recommendations.append(schemas.RecommendedSetup(
            setup_id=sid,
            setup_name=setup.name if setup else f"Setup {sid}",
            kart_model=kart_model.name if kart_model else "Unknown",
            avg_best_lap=avg_best,
            improvement_percent=improvement,
            confidence=confidence
        ))
    
    return sorted(recommendations, key=lambda x: -x.improvement_percent)[:5]

def get_lap_distribution(db: Session, track_id: Optional[int] = None):
    query = db.query(models.LapRecord, models.KartModel.name.label('kart_model_name')).join(
        models.KartModel, models.LapRecord.kart_model_id == models.KartModel.id
    )
    if track_id:
        query = query.filter(models.LapRecord.track_id == track_id)
    
    all_records = query.all()
    
    kart_data = {}
    for record, kart_name in all_records:
        if kart_name not in kart_data:
            kart_data[kart_name] = []
        kart_data[kart_name].append(record.best_lap_time)
    
    results = []
    for kart_name, times in kart_data.items():
        times_sorted = sorted(times)
        n = len(times_sorted)
        median = times_sorted[n//2] if n % 2 else (times_sorted[n//2 - 1] + times_sorted[n//2]) / 2
        
        results.append(schemas.LapDistributionItem(
            kart_model=kart_name,
            min_lap=min(times),
            max_lap=max(times),
            avg_lap=sum(times) / n,
            median_lap=median,
            count=n,
            lap_times=times_sorted
        ))
    
    return results

def get_tire_trend(db: Session, days: int = 30):
    start_date = datetime.utcnow() - timedelta(days=days)
    
    records = db.query(
        func.date(models.LapRecord.session_date).label('date'),
        func.avg(models.LapRecord.tire_wear_front).label('avg_front'),
        func.avg(models.LapRecord.tire_wear_rear).label('avg_rear'),
        func.count(models.LapRecord.id).label('count')
    ).filter(
        models.LapRecord.session_date >= start_date
    ).group_by(
        func.date(models.LapRecord.session_date)
    ).order_by(
        'date'
    ).all()
    
    return [
        schemas.TireTrendItem(
            date=str(r.date),
            avg_front_wear=r.avg_front,
            avg_rear_wear=r.avg_rear,
            session_count=r.count
        )
        for r in records
    ]

def get_utilization(db: Session):
    records = db.query(models.LapRecord).all()
    
    hour_data = {h: 0 for h in range(24)}
    for r in records:
        if r.time_of_day:
            try:
                hour = int(r.time_of_day.split(':')[0])
                if 0 <= hour < 24:
                    hour_data[hour] += 1
            except:
                pass
    
    max_count = max(hour_data.values()) if hour_data else 1
    
    return [
        schemas.UtilizationItem(
            hour=h,
            session_count=c,
            utilization_rate=c / max_count if max_count > 0 else 0
        )
        for h, c in hour_data.items()
    ]

def get_popular_setups(db: Session, limit: int = 10):
    records = db.query(
        models.LapRecord.tuning_setup_id,
        func.count(models.LapRecord.id).label('usage_count'),
        func.avg(models.LapRecord.best_lap_time).label('avg_best_lap')
    ).filter(
        models.LapRecord.tuning_setup_id.isnot(None)
    ).group_by(
        models.LapRecord.tuning_setup_id
    ).order_by(
        func.count(models.LapRecord.id).desc()
    ).limit(limit).all()
    
    results = []
    for r in records:
        setup = db.query(models.TuningSetup).filter(models.TuningSetup.id == r.tuning_setup_id).first()
        if setup:
            kart_model = db.query(models.KartModel).filter(models.KartModel.id == setup.kart_model_id).first()
            results.append(schemas.PopularSetup(
                setup_id=setup.id,
                setup_name=setup.name,
                kart_model=kart_model.name if kart_model else "Unknown",
                usage_count=r.usage_count,
                avg_best_lap=r.avg_best_lap
            ))
    
    return results

def get_driver_progress(db: Session, driver_id: int, track_id: Optional[int] = None):
    query = db.query(models.LapRecord).filter(models.LapRecord.driver_id == driver_id)
    if track_id:
        query = query.filter(models.LapRecord.track_id == track_id)
    
    records = query.order_by(models.LapRecord.session_date.asc()).all()
    
    if len(records) < 2:
        return None
    
    first = records[0]
    last = records[-1]
    
    return {
        "first_session": first.session_date,
        "last_session": last.session_date,
        "total_sessions": len(records),
        "first_best_lap": first.best_lap_time,
        "latest_best_lap": last.best_lap_time,
        "improvement_seconds": first.best_lap_time - last.best_lap_time,
        "improvement_percent": ((first.best_lap_time - last.best_lap_time) / first.best_lap_time) * 100,
        "total_laps": sum(r.laps_completed for r in records),
        "history": [
            {
                "date": r.session_date,
                "best_lap": r.best_lap_time,
                "avg_lap": r.avg_lap_time,
                "track_id": r.track_id
            }
            for r in records
        ]
    }
