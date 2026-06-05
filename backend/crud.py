from sqlalchemy.orm import Session
from sqlalchemy import func, and_, case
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

def get_tire_batch(db: Session, tire_batch_id: int):
    return db.query(models.TireBatch).filter(models.TireBatch.id == tire_batch_id).first()

def get_tire_batches(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.TireBatch).offset(skip).limit(limit).all()

def create_tire_batch(db: Session, tire_batch: schemas.TireBatchCreate):
    db_tire_batch = models.TireBatch(**tire_batch.model_dump())
    db.add(db_tire_batch)
    db.commit()
    db.refresh(db_tire_batch)
    return db_tire_batch

def get_vehicle_fault(db: Session, fault_id: int):
    return db.query(models.VehicleFault).filter(models.VehicleFault.id == fault_id).first()

def get_vehicle_faults(db: Session, kart_model_id: Optional[int] = None, practice_session_id: Optional[int] = None, skip: int = 0, limit: int = 100):
    query = db.query(models.VehicleFault)
    if kart_model_id:
        query = query.filter(models.VehicleFault.kart_model_id == kart_model_id)
    if practice_session_id:
        query = query.filter(models.VehicleFault.practice_session_id == practice_session_id)
    return query.offset(skip).limit(limit).all()

def create_vehicle_fault(db: Session, fault: schemas.VehicleFaultCreate):
    db_fault = models.VehicleFault(**fault.model_dump())
    db.add(db_fault)
    db.commit()
    db.refresh(db_fault)
    return db_fault

def update_vehicle_fault(db: Session, fault_id: int, resolved: bool, resolution_notes: Optional[str] = None):
    db_fault = get_vehicle_fault(db, fault_id)
    if db_fault:
        db_fault.resolved = resolved
        if resolved:
            db_fault.resolved_at = datetime.utcnow()
        if resolution_notes:
            db_fault.resolution_notes = resolution_notes
        db.commit()
        db.refresh(db_fault)
    return db_fault

def get_tuning_change_history(db: Session, history_id: int):
    return db.query(models.TuningChangeHistory).filter(models.TuningChangeHistory.id == history_id).first()

def get_tuning_change_histories(db: Session, practice_session_id: Optional[int] = None, tuning_setup_id: Optional[int] = None, skip: int = 0, limit: int = 100):
    query = db.query(models.TuningChangeHistory)
    if practice_session_id:
        query = query.filter(models.TuningChangeHistory.practice_session_id == practice_session_id)
    if tuning_setup_id:
        query = query.filter(models.TuningChangeHistory.tuning_setup_id == tuning_setup_id)
    return query.offset(skip).limit(limit).all()

def create_tuning_change_history(db: Session, history: schemas.TuningChangeHistoryCreate):
    db_history = models.TuningChangeHistory(**history.model_dump())
    db.add(db_history)
    db.commit()
    db.refresh(db_history)
    return db_history

def get_lap_detail(db: Session, detail_id: int):
    return db.query(models.LapDetail).filter(models.LapDetail.id == detail_id).first()

def get_lap_details(db: Session, practice_session_id: Optional[int] = None, skip: int = 0, limit: int = 100):
    query = db.query(models.LapDetail)
    if practice_session_id:
        query = query.filter(models.LapDetail.practice_session_id == practice_session_id)
    return query.order_by(models.LapDetail.lap_number.asc()).offset(skip).limit(limit).all()

def create_lap_detail(db: Session, detail: schemas.LapDetailCreate):
    db_detail = models.LapDetail(**detail.model_dump())
    db.add(db_detail)
    db.commit()
    db.refresh(db_detail)
    return db_detail

def update_lap_detail(db: Session, detail_id: int, is_abnormal: bool, abnormal_reason: Optional[str] = None):
    db_detail = get_lap_detail(db, detail_id)
    if db_detail:
        db_detail.is_abnormal = is_abnormal
        if abnormal_reason:
            db_detail.abnormal_reason = abnormal_reason
        db.commit()
        db.refresh(db_detail)
    return db_detail

def get_practice_session(db: Session, session_id: int):
    return db.query(models.PracticeSession).filter(models.PracticeSession.id == session_id).first()

def get_practice_sessions(db: Session, driver_id: Optional[int] = None, track_id: Optional[int] = None, kart_model_id: Optional[int] = None, skip: int = 0, limit: int = 100):
    query = db.query(models.PracticeSession)
    if driver_id:
        query = query.filter(models.PracticeSession.driver_id == driver_id)
    if track_id:
        query = query.filter(models.PracticeSession.track_id == track_id)
    if kart_model_id:
        query = query.filter(models.PracticeSession.kart_model_id == kart_model_id)
    return query.order_by(models.PracticeSession.session_date.desc()).offset(skip).limit(limit).all()

def get_practice_sessions_with_details(db: Session, driver_id: Optional[int] = None, track_id: Optional[int] = None, kart_model_id: Optional[int] = None, skip: int = 0, limit: int = 100):
    query = db.query(
        models.PracticeSession,
        models.Driver.name.label('driver_name'),
        models.Track.name.label('track_name'),
        models.KartModel.name.label('kart_model_name'),
        models.TuningSetup.name.label('setup_name'),
        models.TireBatch.batch_number.label('tire_batch_number'),
        func.count(models.LapDetail.id).filter(models.LapDetail.is_abnormal == True).label('abnormal_lap_count'),
        func.count(models.TuningChangeHistory.id).label('tuning_change_count'),
        func.count(models.VehicleFault.id).label('fault_count'),
    ).outerjoin(
        models.LapDetail, models.PracticeSession.id == models.LapDetail.practice_session_id
    ).outerjoin(
        models.TuningChangeHistory, models.PracticeSession.id == models.TuningChangeHistory.practice_session_id
    ).outerjoin(
        models.VehicleFault, models.PracticeSession.id == models.VehicleFault.practice_session_id
    ).join(
        models.Driver, models.PracticeSession.driver_id == models.Driver.id
    ).join(
        models.Track, models.PracticeSession.track_id == models.Track.id
    ).join(
        models.KartModel, models.PracticeSession.kart_model_id == models.KartModel.id
    ).outerjoin(
        models.TuningSetup, models.PracticeSession.tuning_setup_id == models.TuningSetup.id
    ).outerjoin(
        models.TireBatch, models.PracticeSession.tire_batch_id == models.TireBatch.id
    ).group_by(
        models.PracticeSession.id,
        models.Driver.name,
        models.Track.name,
        models.KartModel.name,
        models.TuningSetup.name,
        models.TireBatch.batch_number,
    )
    
    if driver_id:
        query = query.filter(models.PracticeSession.driver_id == driver_id)
    if track_id:
        query = query.filter(models.PracticeSession.track_id == track_id)
    if kart_model_id:
        query = query.filter(models.PracticeSession.kart_model_id == kart_model_id)
    
    return query.order_by(models.PracticeSession.session_date.desc()).offset(skip).limit(limit).all()

def create_practice_session(db: Session, session: schemas.PracticeSessionCreate):
    session_data = session.model_dump(exclude={'lap_details', 'tuning_change_histories', 'vehicle_faults'})
    db_session = models.PracticeSession(**session_data)
    db.add(db_session)
    db.flush()
    
    if session.lap_details:
        for detail in session.lap_details:
            detail_data = detail.model_dump()
            detail_data['practice_session_id'] = db_session.id
            db_detail = models.LapDetail(**detail_data)
            db.add(db_detail)
    
    if session.tuning_change_histories:
        for history in session.tuning_change_histories:
            history_data = history.model_dump()
            history_data['practice_session_id'] = db_session.id
            db_history = models.TuningChangeHistory(**history_data)
            db.add(db_history)
    
    if session.vehicle_faults:
        for fault in session.vehicle_faults:
            fault_data = fault.model_dump()
            fault_data['practice_session_id'] = db_session.id
            db_fault = models.VehicleFault(**fault_data)
            db.add(db_fault)
    
    db.commit()
    db.refresh(db_session)
    return db_session

def update_practice_session(db: Session, session_id: int, session_update: schemas.PracticeSessionUpdate):
    db_session = get_practice_session(db, session_id)
    if db_session:
        update_data = session_update.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_session, key, value)
        db.commit()
        db.refresh(db_session)
    return db_session

def get_session_aggregates(db: Session, group_by: str, track_id: Optional[int] = None, kart_model_id: Optional[int] = None, driver_id: Optional[int] = None, weather_condition: Optional[str] = None, time_of_day: Optional[str] = None, start_date: Optional[datetime] = None, end_date: Optional[datetime] = None):
    query = db.query(models.PracticeSession)
    
    if track_id:
        query = query.filter(models.PracticeSession.track_id == track_id)
    if kart_model_id:
        query = query.filter(models.PracticeSession.kart_model_id == kart_model_id)
    if driver_id:
        query = query.filter(models.PracticeSession.driver_id == driver_id)
    if weather_condition:
        query = query.filter(models.PracticeSession.weather_condition == weather_condition)
    if time_of_day:
        query = query.filter(models.PracticeSession.time_of_day == time_of_day)
    if start_date:
        query = query.filter(models.PracticeSession.session_date >= start_date)
    if end_date:
        query = query.filter(models.PracticeSession.session_date <= end_date)
    
    group_column = None
    join_model = None
    
    if group_by == 'track':
        group_column = models.Track.name
        join_model = models.Track
        join_condition = models.PracticeSession.track_id == models.Track.id
    elif group_by == 'kart_model':
        group_column = models.KartModel.name
        join_model = models.KartModel
        join_condition = models.PracticeSession.kart_model_id == models.KartModel.id
    elif group_by == 'driver':
        group_column = models.Driver.name
        join_model = models.Driver
        join_condition = models.PracticeSession.driver_id == models.Driver.id
    elif group_by == 'weather':
        group_column = models.PracticeSession.weather_condition
    elif group_by == 'time_of_day':
        group_column = models.PracticeSession.time_of_day
    else:
        return []
    
    aggregate_query = db.query(
        group_column.label('group_value'),
        func.count(models.PracticeSession.id).label('session_count'),
        func.sum(models.PracticeSession.total_laps).label('total_laps'),
        func.avg(models.PracticeSession.best_lap_time).label('avg_best_lap_time'),
        func.avg(models.PracticeSession.avg_lap_time).label('avg_avg_lap_time'),
        func.avg(models.PracticeSession.lap_time_std).label('avg_lap_std'),
        func.avg(models.PracticeSession.tire_wear_front_start).label('avg_front_start'),
        func.avg(models.PracticeSession.tire_wear_front_end).label('avg_front_end'),
        func.avg(models.PracticeSession.tire_wear_rear_start).label('avg_rear_start'),
        func.avg(models.PracticeSession.tire_wear_rear_end).label('avg_rear_end'),
        func.avg(models.PracticeSession.fuel_used).label('avg_fuel_used'),
        func.avg(models.PracticeSession.vehicle_utilization).label('avg_utilization'),
    )
    
    if join_model:
        aggregate_query = aggregate_query.select_from(models.PracticeSession).join(join_model, join_condition)
    
    results = aggregate_query.group_by(group_column).all()
    
    output = []
    for r in results:
        abnormal_query = db.query(
            func.count(models.LapDetail.id).label('total_laps'),
            func.sum(case((models.LapDetail.is_abnormal == True, 1), else_=0)).label('abnormal_count'),
        ).join(
            models.PracticeSession, models.LapDetail.practice_session_id == models.PracticeSession.id
        )
        
        if track_id:
            abnormal_query = abnormal_query.filter(models.PracticeSession.track_id == track_id)
        if kart_model_id:
            abnormal_query = abnormal_query.filter(models.PracticeSession.kart_model_id == kart_model_id)
        if driver_id:
            abnormal_query = abnormal_query.filter(models.PracticeSession.driver_id == driver_id)
        if group_by == 'track':
            abnormal_query = abnormal_query.filter(models.PracticeSession.track_id == models.Track.id).filter(models.Track.name == r.group_value)
        elif group_by == 'kart_model':
            abnormal_query = abnormal_query.filter(models.PracticeSession.kart_model_id == models.KartModel.id).filter(models.KartModel.name == r.group_value)
        elif group_by == 'driver':
            abnormal_query = abnormal_query.filter(models.PracticeSession.driver_id == models.Driver.id).filter(models.Driver.name == r.group_value)
        elif group_by == 'weather':
            abnormal_query = abnormal_query.filter(models.PracticeSession.weather_condition == r.group_value)
        elif group_by == 'time_of_day':
            abnormal_query = abnormal_query.filter(models.PracticeSession.time_of_day == r.group_value)
        
        abnormal_result = abnormal_query.first()
        total_laps_count = abnormal_result.total_laps or 1
        abnormal_count = abnormal_result.abnormal_count or 0
        abnormal_rate = abnormal_count / total_laps_count if total_laps_count > 0 else 0

        front_start = r.avg_front_start or 0
        front_end = r.avg_front_end or 0
        rear_start = r.avg_rear_start or 0
        rear_end = r.avg_rear_end or 0
        avg_front_wear = max(0.0, abs(front_end - front_start))
        avg_rear_wear = max(0.0, abs(rear_end - rear_start))
        
        output.append(schemas.SessionAggregateItem(
            group_key=group_by,
            group_value=str(r.group_value),
            session_count=r.session_count,
            total_laps=r.total_laps or 0,
            avg_best_lap_time=r.avg_best_lap_time or 0,
            avg_avg_lap_time=r.avg_avg_lap_time or 0,
            avg_lap_std=r.avg_lap_std or 0,
            avg_tire_wear_front=avg_front_wear,
            avg_tire_wear_rear=avg_rear_wear,
            avg_fuel_used=r.avg_fuel_used or 0,
            avg_utilization=r.avg_utilization or 0,
            abnormal_lap_rate=abnormal_rate
        ))
    
    return output

def compare_tuning_setups_with_reason(db: Session, track_id: int, setup_ids: List[int]):
    results = []
    all_track_records = db.query(models.LapRecord).filter(
        models.LapRecord.track_id == track_id,
        models.LapRecord.tuning_setup_id.isnot(None)
    ).all()
    
    overall_avg = sum(r.best_lap_time for r in all_track_records) / len(all_track_records) if all_track_records else 0
    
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
        
        sample_size = len(records)
        
        weather_conditions = list(set(r.weather_condition for r in records))
        track_conditions = list(set(r.track_condition for r in records))
        time_slots = list(set(r.time_of_day for r in records))
        
        applicable_conditions = []
        if avg_front_wear < 15:
            applicable_conditions.append("轮胎磨损控制优秀")
        if avg_avg - avg_best < 2:
            applicable_conditions.append("圈速稳定性良好")
        if fuel_efficiency and fuel_efficiency < 3.5:
            applicable_conditions.append("燃油经济性优秀")
        
        risk_warnings = []
        if sample_size < 5:
            risk_warnings.append(f"样本量较小({sample_size}次)，建议增加测试验证")
        if avg_front_wear > 20:
            risk_warnings.append("前胎磨损较高，需关注轮胎选择")
        if avg_rear_wear > 25:
            risk_warnings.append("后胎磨损较高，需关注调校")
        
        not_recommended_reasons = []
        if avg_best > overall_avg * 1.05:
            not_recommended_reasons.append("平均圈速高于赛道均值5%以上")
        if avg_front_wear > 22:
            not_recommended_reasons.append("轮胎磨损率高于平均水平")
        
        speed_score = max(0, 100 - ((avg_best - min(r.best_lap_time for r in all_track_records)) / min(r.best_lap_time for r in all_track_records)) * 500)
        stability_score = max(0, 100 - ((avg_avg - avg_best) / avg_best) * 1000)
        tire_score = max(0, 100 - (avg_front_wear + avg_rear_wear) / 50 * 100)
        fuel_score = max(0, 100 - (fuel_efficiency / 5) * 100) if fuel_efficiency else 50
        sample_score = min(100, sample_size / 10 * 100)
        
        overall_score = (speed_score * 0.4 + stability_score * 0.3 + tire_score * 0.15 + fuel_score * 0.1 + sample_score * 0.05)
        
        results.append(schemas.SetupComparisonWithReason(
            setup_id=setup_id,
            setup_name=setup.name if setup else f"Setup {setup_id}",
            kart_model=kart_model.name if kart_model else "Unknown",
            avg_best_lap=avg_best,
            avg_avg_lap=avg_avg,
            total_sessions=len(records),
            avg_tire_wear_front=avg_front_wear,
            avg_tire_wear_rear=avg_rear_wear,
            fuel_efficiency=fuel_efficiency,
            sample_size=sample_size,
            applicable_conditions=applicable_conditions + [f"适用天气: {', '.join(weather_conditions[:3])}"] + [f"适用赛道状态: {', '.join(track_conditions[:3])}"] + [f"适用时段: {', '.join(time_slots[:3])}"],
            risk_warnings=risk_warnings,
            not_recommended_reasons=not_recommended_reasons,
            overall_score=min(100, overall_score)
        ))
    
    return sorted(results, key=lambda x: -x.overall_score)

def get_recommended_setup_with_reason(db: Session, track_id: int, kart_model_id: int):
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
        sample_size = len(recs)
        
        weather_conditions = list(set(r.weather_condition for r in recs))
        track_conditions = list(set(r.track_condition for r in recs))
        time_periods = list(set(r.time_of_day for r in recs))
        
        risk_warnings = []
        if sample_size < 5:
            risk_warnings.append(f"基于{sample_size}次测试数据，建议更多验证")
        
        avg_front_wear = sum(r.tire_wear_front for r in recs) / len(recs)
        avg_rear_wear = sum(r.tire_wear_rear for r in recs) / len(recs)
        if avg_front_wear > 20:
            risk_warnings.append("前胎磨损较高")
        if avg_rear_wear > 25:
            risk_warnings.append("后胎磨损较高")
        
        contraindications = []
        if '湿润' in track_conditions and len([r for r in recs if r.track_condition == '湿润']) > 0:
            wet_records = [r for r in recs if r.track_condition == '湿润']
            if len(wet_records) > 0:
                wet_avg = sum(r.best_lap_time for r in wet_records) / len(wet_records)
                if wet_avg > overall_avg * 1.03:
                    contraindications.append("湿地表现不佳，不推荐湿地使用")
        
        key_benefits = []
        if improvement > 2:
            key_benefits.append(f"圈速提升{improvement:.1f}%")
        if avg_front_wear < 15:
            key_benefits.append("轮胎磨损控制优秀")
        
        recommendations.append(schemas.RecommendedSetupWithReason(
            setup_id=sid,
            setup_name=setup.name if setup else f"Setup {sid}",
            kart_model=kart_model.name if kart_model else "Unknown",
            avg_best_lap=avg_best,
            improvement_percent=improvement,
            confidence=confidence,
            sample_size=sample_size,
            applicable_track_conditions=track_conditions,
            applicable_weather=weather_conditions,
            applicable_time_periods=time_periods,
            risk_warnings=risk_warnings,
            contraindications=contraindications,
            key_benefits=key_benefits
        ))
    
    return sorted(recommendations, key=lambda x: -x.improvement_percent)[:5]

def get_setup_diff(db: Session, setup1_id: int, setup2_id: int):
    setup1 = db.query(models.TuningSetup).filter(models.TuningSetup.id == setup1_id).first()
    setup2 = db.query(models.TuningSetup).filter(models.TuningSetup.id == setup2_id).first()
    
    if not setup1 or not setup2:
        return []
    
    diff_params = [
        ('tire_pressure_front_left', '前左轮胎压', 'bar'),
        ('tire_pressure_front_right', '前右轮胎压', 'bar'),
        ('tire_pressure_rear_left', '后左轮胎压', 'bar'),
        ('tire_pressure_rear_right', '后右轮胎压', 'bar'),
        ('gear_ratio', '齿比', ''),
        ('seat_position', '座椅位置', ''),
        ('camber_front', '前轮外倾角', '°'),
        ('camber_rear', '后轮外倾角', '°'),
        ('toe_front', '前轮前束', '°'),
        ('toe_rear', '后轮前束', '°'),
        ('spring_rate_front', '前弹簧刚度', 'N/mm'),
        ('spring_rate_rear', '后弹簧刚度', 'N/mm'),
        ('anti_roll_bar', '防倾杆', ''),
    ]
    
    diffs = []
    for param, name, unit in diff_params:
        val1 = getattr(setup1, param)
        val2 = getattr(setup2, param)
        
        if val1 != val2:
            change_percent = None
            impact = "无明显影响"
            
            if isinstance(val1, (int, float)) and isinstance(val2, (int, float)) and val1 != 0:
                change_percent = ((val2 - val1) / abs(val1) * 100)
                
                if 'tire_pressure' in param:
                    if val2 > val1:
                        impact = "胎压升高，抓地力下降但磨损增加"
                    else:
                        impact = "胎压降低，抓地力提升但易爆胎"
                elif 'camber' in param:
                    if val2 < val1:
                        impact = "外倾角更负，弯道抓地力提升"
                    else:
                        impact = "外倾角更正，直线稳定性提升"
                elif 'toe' in param:
                    if val2 > val1:
                        impact = "前束增加，直线稳定性提升"
                    else:
                        impact = "前束减少，转向响应提升"
                elif 'gear_ratio' in param:
                    if val2 > val1:
                        impact = "齿比增大，加速性能提升"
                    else:
                        impact = "齿比减小，尾速提升"
            
            diffs.append(schemas.SetupDiff(
                parameter=name,
                old_value=f"{val1}{unit}" if isinstance(val1, (int, float)) else str(val1),
                new_value=f"{val2}{unit}" if isinstance(val2, (int, float)) else str(val2),
                change_percent=change_percent,
                impact_assessment=impact
            ))
    
    return diffs

def get_setup_stability_comparison(db: Session, setup1_id: int, setup2_id: int, track_id: int):
    setup1_records = db.query(models.LapRecord).filter(
        models.LapRecord.track_id == track_id,
        models.LapRecord.tuning_setup_id == setup1_id
    ).all()
    
    setup2_records = db.query(models.LapRecord).filter(
        models.LapRecord.track_id == track_id,
        models.LapRecord.tuning_setup_id == setup2_id
    ).all()
    
    if not setup1_records or not setup2_records:
        return None
    
    def calc_stats(records):
        if not records:
            return None
        times = [r.best_lap_time for r in records]
        avg = sum(times) / len(times)
        variance = sum((t - avg) ** 2 for t in times) / len(times)
        std = variance ** 0.5
        cv = std / avg * 100
        return {
            'avg': avg,
            'std': std,
            'cv': cv,
            'count': len(records),
            'avg_front_wear': sum(r.tire_wear_front for r in records) / len(records),
            'avg_rear_wear': sum(r.tire_wear_rear for r in records) / len(records),
            'avg_fuel': sum(r.fuel_consumption for r in records if r.fuel_consumption) / len([r for r in records if r.fuel_consumption]) if [r for r in records if r.fuel_consumption] else None,
            'avg_utilization': sum(r.laps_completed for r in records) / 40 * 100 / len(records) if records else 0,
        }
    
    stats1 = calc_stats(setup1_records)
    stats2 = calc_stats(setup2_records)
    
    setup1 = db.query(models.TuningSetup).filter(models.TuningSetup.id == setup1_id).first()
    setup2 = db.query(models.TuningSetup).filter(models.TuningSetup.id == setup2_id).first()
    
    return {
        'setup1': {
            'setup_id': setup1_id,
            'setup_name': setup1.name if setup1 else f"Setup {setup1_id}",
            **stats1
        },
        'setup2': {
            'setup_id': setup2_id,
            'setup_name': setup2.name if setup2 else f"Setup {setup2_id}",
            **stats2
        },
        'comparison': {
            'avg_diff': stats2['avg'] - stats1['avg'],
            'std_diff': stats2['std'] - stats1['std'],
            'cv_diff': stats2['cv'] - stats1['cv'],
            'front_wear_diff': stats2['avg_front_wear'] - stats1['avg_front_wear'],
            'rear_wear_diff': stats2['avg_rear_wear'] - stats1['avg_rear_wear'],
            'utilization_diff': stats2['avg_utilization'] - stats1['avg_utilization'],
            'more_stable': 'setup1' if stats1['cv'] < stats2['cv'] else 'setup2'
        }
    }
