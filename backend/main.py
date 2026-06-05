from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta
import random

from database import engine, get_db, Base
import models
import schemas
import crud

Base.metadata.create_all(bind=engine)

app = FastAPI(title="卡丁车场圈速记录与车辆调校管理系统")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def init_sample_data(db: Session):
    if db.query(models.Driver).count() > 0:
        return
    
    drivers = [
        {"name": "张伟", "license_number": "DRV001", "phone": "13800138001"},
        {"name": "李明", "license_number": "DRV002", "phone": "13800138002"},
        {"name": "王芳", "license_number": "DRV003", "phone": "13800138003"},
        {"name": "刘洋", "license_number": "DRV004", "phone": "13800138004"},
        {"name": "陈静", "license_number": "DRV005", "phone": "13800138005"},
    ]
    for d in drivers:
        db.add(models.Driver(**d))
    
    tracks = [
        {"name": "上海国际卡丁车场", "length_km": 1.2, "location": "上海市浦东新区"},
        {"name": "北京金港卡丁车场", "length_km": 1.0, "location": "北京市朝阳区"},
        {"name": "广州番禺卡丁车场", "length_km": 0.9, "location": "广州市番禺区"},
    ]
    for t in tracks:
        db.add(models.Track(**t))
    
    kart_models = [
        {"name": "CRG Road Rebel", "brand": "CRG", "engine_size": 125.0, "description": "专业竞赛级卡丁车"},
        {"name": "Tony Kart Racer", "brand": "Tony Kart", "engine_size": 125.0, "description": "顶级竞赛车型"},
        {"name": "Birel ART KZ", "brand": "Birel ART", "engine_size": 125.0, "description": "高性能竞赛车"},
        {"name": "Sodi RT8", "brand": "Sodi Kart", "engine_size": 270.0, "description": "娱乐休闲车型"},
    ]
    for km in kart_models:
        db.add(models.KartModel(**km))
    
    db.commit()
    
    for i, driver in enumerate(db.query(models.Driver).all()):
        for j, km in enumerate(db.query(models.KartModel).limit(2).all()):
            setup = models.TuningSetup(
                driver_id=driver.id,
                kart_model_id=km.id,
                name=f"配置方案 {i*2+j+1}",
                tire_pressure_front_left=1.1 + random.uniform(-0.1, 0.1),
                tire_pressure_front_right=1.1 + random.uniform(-0.1, 0.1),
                tire_pressure_rear_left=1.3 + random.uniform(-0.1, 0.1),
                tire_pressure_rear_right=1.3 + random.uniform(-0.1, 0.1),
                gear_ratio=3.5 + random.uniform(-0.2, 0.2),
                seat_position=random.choice(["靠前", "中间", "靠后"]),
                camber_front=-1.5 + random.uniform(-0.3, 0.3),
                camber_rear=-1.0 + random.uniform(-0.3, 0.3),
                toe_front=0.1 + random.uniform(-0.05, 0.05),
                toe_rear=0.2 + random.uniform(-0.05, 0.05),
                spring_rate_front=8.0 + random.uniform(-1, 1),
                spring_rate_rear=10.0 + random.uniform(-1, 1),
                anti_roll_bar=random.choice(["硬", "中", "软"]),
                notes=f"赛道日测试配置 {i*2+j+1}"
            )
            db.add(setup)
    
    db.commit()
    
    time_slots = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00"]
    weather_conditions = ["晴朗", "多云", "阴天"]
    track_conditions = ["干燥", "微湿", "湿润"]
    
    for day in range(60):
        session_date = datetime.utcnow() - timedelta(days=60 - day)
        for _ in range(random.randint(2, 6)):
            driver = random.choice(db.query(models.Driver).all())
            track = random.choice(db.query(models.Track).all())
            kart_model = random.choice(db.query(models.KartModel).all())
            setups = db.query(models.TuningSetup).filter(
                models.TuningSetup.driver_id == driver.id,
                models.TuningSetup.kart_model_id == kart_model.id
            ).all()
            setup = random.choice(setups) if setups else None
            
            base_time = 55.0 if track.name == "广州番禺卡丁车场" else 62.0 if track.name == "北京金港卡丁车场" else 68.0
            variance = random.uniform(-3, 5)
            
            lap_record = models.LapRecord(
                driver_id=driver.id,
                track_id=track.id,
                kart_model_id=kart_model.id,
                tuning_setup_id=setup.id if setup else None,
                session_date=session_date,
                time_of_day=random.choice(time_slots),
                laps_completed=random.randint(15, 40),
                best_lap_time=base_time + variance,
                avg_lap_time=base_time + variance + random.uniform(1, 3),
                tire_wear_front=random.uniform(5, 25),
                tire_wear_rear=random.uniform(8, 30),
                weather_condition=random.choice(weather_conditions),
                track_condition=random.choice(track_conditions),
                fuel_consumption=random.uniform(2.5, 5.0),
                notes=f"练习日记录 - 第 {day} 天"
            )
            db.add(lap_record)
    
    db.commit()
    
    tire_batches = [
        {"batch_number": "TB20240101", "brand": "MG", "model": "Yellow", "compound": "软", "manufacture_date": datetime.utcnow() - timedelta(days=30), "purchase_date": datetime.utcnow() - timedelta(days=25), "total_tires": 50, "used_tires": 20, "notes": "2024赛季首批"},
        {"batch_number": "TB20240115", "brand": "Dunlop", "model": "DHH", "compound": "中", "manufacture_date": datetime.utcnow() - timedelta(days=20), "purchase_date": datetime.utcnow() - timedelta(days=15), "total_tires": 40, "used_tires": 10, "notes": "练习专用胎"},
        {"batch_number": "TB20240201", "brand": "MG", "model": "White", "compound": "硬", "manufacture_date": datetime.utcnow() - timedelta(days=15), "purchase_date": datetime.utcnow() - timedelta(days=10), "total_tires": 60, "used_tires": 5, "notes": "长距离训练用胎"},
    ]
    for tb in tire_batches:
        db.add(models.TireBatch(**tb))
    
    db.commit()
    
    for day in range(30):
        session_date = datetime.utcnow() - timedelta(days=30 - day)
        for _ in range(random.randint(1, 3)):
            driver = random.choice(db.query(models.Driver).all())
            track = random.choice(db.query(models.Track).all())
            kart_model = random.choice(db.query(models.KartModel).all())
            setups = db.query(models.TuningSetup).filter(
                models.TuningSetup.driver_id == driver.id,
                models.TuningSetup.kart_model_id == kart_model.id
            ).all()
            setup = random.choice(setups) if setups else None
            tire_batch = random.choice(db.query(models.TireBatch).all())
            
            base_time = 55.0 if track.name == "广州番禺卡丁车场" else 62.0 if track.name == "北京金港卡丁车场" else 68.0
            
            total_laps = random.randint(10, 25)
            lap_times = []
            lap_details = []
            
            for lap_num in range(1, total_laps + 1):
                lap_variance = random.uniform(-2, 4)
                lap_time = base_time + lap_variance
                lap_times.append(lap_time)
                
                is_abnormal = random.random() < 0.1
                abnormal_reason = ""
                if is_abnormal:
                    reasons = ["堵车", "失误冲出赛道", "引擎故障", "轮胎抱死"]
                    abnormal_reason = random.choice(reasons)
                    lap_time += random.uniform(5, 15)
                
                lap_detail = models.LapDetail(
                    lap_number=lap_num,
                    lap_time=lap_time,
                    sector1_time=lap_time * 0.35 + random.uniform(-0.5, 0.5),
                    sector2_time=lap_time * 0.30 + random.uniform(-0.5, 0.5),
                    sector3_time=lap_time * 0.35 + random.uniform(-0.5, 0.5),
                    speed_max=110 + random.uniform(-10, 15),
                    speed_avg=80 + random.uniform(-10, 10),
                    g_force_max=1.5 + random.uniform(-0.3, 0.5),
                    tire_temp_front_left=60 + random.uniform(-10, 15),
                    tire_temp_front_right=60 + random.uniform(-10, 15),
                    tire_temp_rear_left=65 + random.uniform(-10, 15),
                    tire_temp_rear_right=65 + random.uniform(-10, 15),
                    is_abnormal=is_abnormal,
                    abnormal_reason=abnormal_reason if is_abnormal else None,
                    notes=f"第{lap_num}圈记录"
                )
                lap_details.append(lap_detail)
            
            valid_times = [t for t, d in zip(lap_times, lap_details) if not d.is_abnormal]
            best_lap = min(valid_times) if valid_times else min(lap_times)
            avg_lap = sum(valid_times) / len(valid_times) if valid_times else sum(lap_times) / len(lap_times)
            lap_std = (sum((t - avg_lap) ** 2 for t in valid_times) / len(valid_times)) ** 0.5 if valid_times else 0
            
            tire_front_start = random.uniform(90, 100)
            tire_front_end = tire_front_start - random.uniform(5, 20)
            tire_rear_start = random.uniform(90, 100)
            tire_rear_end = tire_rear_start - random.uniform(8, 25)
            
            practice_session = models.PracticeSession(
                driver_id=driver.id,
                track_id=track.id,
                kart_model_id=kart_model.id,
                tuning_setup_id=setup.id if setup else None,
                tire_batch_id=tire_batch.id,
                session_date=session_date,
                time_of_day=random.choice(time_slots),
                weather_condition=random.choice(weather_conditions),
                track_condition=random.choice(track_conditions),
                temperature=25 + random.uniform(-10, 15),
                humidity=50 + random.uniform(-20, 30),
                wind_speed=random.uniform(0, 15),
                total_laps=total_laps,
                total_time=sum(lap_times),
                best_lap_time=best_lap,
                avg_lap_time=avg_lap,
                lap_time_std=lap_std,
                tire_wear_front_start=tire_front_start,
                tire_wear_front_end=tire_front_end,
                tire_wear_rear_start=tire_rear_start,
                tire_wear_rear_end=tire_rear_end,
                fuel_used=random.uniform(2, 6),
                vehicle_utilization=random.uniform(60, 95),
                notes=f"练习会话复盘 - 第 {day + 1} 天"
            )
            
            db.add(practice_session)
            db.flush()
            
            for detail in lap_details:
                detail.practice_session_id = practice_session.id
                db.add(detail)
            
            if random.random() < 0.3:
                fault = models.VehicleFault(
                    kart_model_id=kart_model.id,
                    practice_session_id=practice_session.id,
                    fault_type=random.choice(["引擎故障", "刹车故障", "悬挂故障", "电气故障"]),
                    description="练习中发现的故障记录",
                    severity=random.choice(["轻微", "中等", "严重"]),
                    detected_at=session_date + timedelta(minutes=random.randint(10, 60)),
                    resolved=random.random() < 0.7,
                    resolution_notes="已修复" if random.random() < 0.7 else None
                )
                db.add(fault)
            
            if random.random() < 0.4:
                tuning_change = models.TuningChangeHistory(
                    practice_session_id=practice_session.id,
                    tuning_setup_id=setup.id if setup else random.choice(db.query(models.TuningSetup).all()).id,
                    change_type=random.choice(["胎压调整", "齿比调整", "外倾角调整"]),
                    old_value=str(round(random.uniform(1.0, 1.5), 2)),
                    new_value=str(round(random.uniform(1.0, 1.5), 2)),
                    changed_by=driver.name,
                    change_reason=random.choice(["圈速不理想", "轮胎磨损异常", "操控反馈不佳"])
                )
                db.add(tuning_change)
    
    db.commit()

@app.on_event("startup")
async def startup_event():
    db = next(get_db())
    init_sample_data(db)
    db.close()

@app.get("/")
def read_root():
    return {"message": "卡丁车场圈速记录与车辆调校管理系统 API"}

@app.get("/drivers/", response_model=List[schemas.Driver])
def read_drivers(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_drivers(db, skip=skip, limit=limit)

@app.post("/drivers/", response_model=schemas.Driver)
def create_driver(driver: schemas.DriverCreate, db: Session = Depends(get_db)):
    db_driver = crud.get_driver_by_license(db, license_number=driver.license_number)
    if db_driver:
        raise HTTPException(status_code=400, detail="驾驶证号已存在")
    return crud.create_driver(db=db, driver=driver)

@app.get("/tracks/", response_model=List[schemas.Track])
def read_tracks(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_tracks(db, skip=skip, limit=limit)

@app.post("/tracks/", response_model=schemas.Track)
def create_track(track: schemas.TrackCreate, db: Session = Depends(get_db)):
    return crud.create_track(db=db, track=track)

@app.get("/kart-models/", response_model=List[schemas.KartModel])
def read_kart_models(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_kart_models(db, skip=skip, limit=limit)

@app.post("/kart-models/", response_model=schemas.KartModel)
def create_kart_model(kart_model: schemas.KartModelCreate, db: Session = Depends(get_db)):
    return crud.create_kart_model(db=db, kart_model=kart_model)

@app.get("/tuning-setups/", response_model=List[schemas.TuningSetup])
def read_tuning_setups(driver_id: Optional[int] = None, kart_model_id: Optional[int] = None, 
                       skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_tuning_setups(db, driver_id=driver_id, kart_model_id=kart_model_id, skip=skip, limit=limit)

@app.post("/tuning-setups/", response_model=schemas.TuningSetup)
def create_tuning_setup(setup: schemas.TuningSetupCreate, db: Session = Depends(get_db)):
    return crud.create_tuning_setup(db=db, setup=setup)

@app.get("/tuning-setups/{setup_id}", response_model=schemas.TuningSetup)
def read_tuning_setup(setup_id: int, db: Session = Depends(get_db)):
    db_setup = crud.get_tuning_setup(db, setup_id=setup_id)
    if db_setup is None:
        raise HTTPException(status_code=404, detail="调校配置不存在")
    return db_setup

@app.get("/lap-records/", response_model=List[schemas.LapRecord])
def read_lap_records(driver_id: Optional[int] = None, track_id: Optional[int] = None,
                     kart_model_id: Optional[int] = None, skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_lap_records(db, driver_id=driver_id, track_id=track_id, kart_model_id=kart_model_id, skip=skip, limit=limit)

@app.get("/lap-records/detailed/")
def read_lap_records_detailed(track_id: Optional[int] = None, limit: int = 100, db: Session = Depends(get_db)):
    results = crud.get_lap_records_with_details(db, track_id=track_id, limit=limit)
    output = []
    for record, driver_name, track_name, kart_model_name, setup_name in results:
        item = schemas.LapRecordWithDetails(
            **record.__dict__,
            driver_name=driver_name,
            track_name=track_name,
            kart_model_name=kart_model_name,
            setup_name=setup_name
        )
        output.append(item)
    return output

@app.post("/lap-records/", response_model=schemas.LapRecord)
def create_lap_record(lap_record: schemas.LapRecordCreate, db: Session = Depends(get_db)):
    return crud.create_lap_record(db=db, lap_record=lap_record)

@app.get("/leaderboard/{track_id}")
def get_leaderboard(track_id: int, limit: int = 20, db: Session = Depends(get_db)):
    results = crud.get_leaderboard(db, track_id=track_id, limit=limit)
    output = []
    for i, (record, driver_name, track_name, kart_model_name, setup_name) in enumerate(results, 1):
        output.append({
            "rank": i,
            "record_id": record.id,
            "driver_name": driver_name,
            "kart_model_name": kart_model_name,
            "setup_name": setup_name,
            "best_lap_time": record.best_lap_time,
            "avg_lap_time": record.avg_lap_time,
            "session_date": record.session_date,
            "weather_condition": record.weather_condition,
            "track_condition": record.track_condition
        })
    return output

@app.get("/analysis/compare-tuning/")
def compare_tuning_setups(track_id: int, setup_ids: str, db: Session = Depends(get_db)):
    setup_id_list = [int(x) for x in setup_ids.split(",")]
    return crud.compare_tuning_setups(db, track_id=track_id, setup_ids=setup_id_list)

@app.get("/analysis/recommended-setup/")
def get_recommended_setup(track_id: int, kart_model_id: int, db: Session = Depends(get_db)):
    return crud.get_recommended_setup(db, track_id=track_id, kart_model_id=kart_model_id)

@app.get("/analysis/lap-distribution/")
def get_lap_distribution(track_id: Optional[int] = None, db: Session = Depends(get_db)):
    return crud.get_lap_distribution(db, track_id=track_id)

@app.get("/analysis/tire-trend/")
def get_tire_trend(days: int = 30, db: Session = Depends(get_db)):
    return crud.get_tire_trend(db, days=days)

@app.get("/analysis/utilization/")
def get_utilization(db: Session = Depends(get_db)):
    return crud.get_utilization(db)

@app.get("/analysis/popular-setups/")
def get_popular_setups(limit: int = 10, db: Session = Depends(get_db)):
    return crud.get_popular_setups(db, limit=limit)

@app.get("/analysis/driver-progress/{driver_id}")
def get_driver_progress(driver_id: int, track_id: Optional[int] = None, db: Session = Depends(get_db)):
    result = crud.get_driver_progress(db, driver_id=driver_id, track_id=track_id)
    if result is None:
        return {"message": "数据不足，无法计算进步情况"}
    return result

@app.get("/tire-batches/", response_model=List[schemas.TireBatch])
def read_tire_batches(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_tire_batches(db, skip=skip, limit=limit)

@app.post("/tire-batches/", response_model=schemas.TireBatch)
def create_tire_batch(tire_batch: schemas.TireBatchCreate, db: Session = Depends(get_db)):
    return crud.create_tire_batch(db=db, tire_batch=tire_batch)

@app.get("/tire-batches/{batch_id}", response_model=schemas.TireBatch)
def read_tire_batch(batch_id: int, db: Session = Depends(get_db)):
    db_batch = crud.get_tire_batch(db, tire_batch_id=batch_id)
    if db_batch is None:
        raise HTTPException(status_code=404, detail="轮胎批次不存在")
    return db_batch

@app.get("/vehicle-faults/", response_model=List[schemas.VehicleFault])
def read_vehicle_faults(kart_model_id: Optional[int] = None, practice_session_id: Optional[int] = None, skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_vehicle_faults(db, kart_model_id=kart_model_id, practice_session_id=practice_session_id, skip=skip, limit=limit)

@app.post("/vehicle-faults/", response_model=schemas.VehicleFault)
def create_vehicle_fault(fault: schemas.VehicleFaultCreate, db: Session = Depends(get_db)):
    return crud.create_vehicle_fault(db=db, fault=fault)

@app.put("/vehicle-faults/{fault_id}/resolve")
def resolve_vehicle_fault(fault_id: int, resolution_notes: Optional[str] = None, db: Session = Depends(get_db)):
    result = crud.update_vehicle_fault(db, fault_id=fault_id, resolved=True, resolution_notes=resolution_notes)
    if result is None:
        raise HTTPException(status_code=404, detail="故障记录不存在")
    return result

@app.get("/tuning-change-histories/", response_model=List[schemas.TuningChangeHistory])
def read_tuning_change_histories(practice_session_id: Optional[int] = None, tuning_setup_id: Optional[int] = None, skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_tuning_change_histories(db, practice_session_id=practice_session_id, tuning_setup_id=tuning_setup_id, skip=skip, limit=limit)

@app.post("/tuning-change-histories/", response_model=schemas.TuningChangeHistory)
def create_tuning_change_history(history: schemas.TuningChangeHistoryCreate, db: Session = Depends(get_db)):
    return crud.create_tuning_change_history(db=db, history=history)

@app.get("/lap-details/", response_model=List[schemas.LapDetail])
def read_lap_details(practice_session_id: Optional[int] = None, skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_lap_details(db, practice_session_id=practice_session_id, skip=skip, limit=limit)

@app.post("/lap-details/", response_model=schemas.LapDetail)
def create_lap_detail(detail: schemas.LapDetailCreate, db: Session = Depends(get_db)):
    return crud.create_lap_detail(db=db, detail=detail)

@app.put("/lap-details/{detail_id}/mark-abnormal")
def mark_lap_abnormal(detail_id: int, is_abnormal: bool, abnormal_reason: Optional[str] = None, db: Session = Depends(get_db)):
    result = crud.update_lap_detail(db, detail_id=detail_id, is_abnormal=is_abnormal, abnormal_reason=abnormal_reason)
    if result is None:
        raise HTTPException(status_code=404, detail="圈速明细不存在")
    return result

@app.get("/practice-sessions/", response_model=List[schemas.PracticeSession])
def read_practice_sessions(driver_id: Optional[int] = None, track_id: Optional[int] = None, kart_model_id: Optional[int] = None, skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_practice_sessions(db, driver_id=driver_id, track_id=track_id, kart_model_id=kart_model_id, skip=skip, limit=limit)

@app.get("/practice-sessions/detailed/")
def read_practice_sessions_detailed(driver_id: Optional[int] = None, track_id: Optional[int] = None, kart_model_id: Optional[int] = None, skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    results = crud.get_practice_sessions_with_details(db, driver_id=driver_id, track_id=track_id, kart_model_id=kart_model_id, skip=skip, limit=limit)
    output = []
    for session, driver_name, track_name, kart_model_name, setup_name, tire_batch_number, abnormal_lap_count, tuning_change_count, fault_count in results:
        item = schemas.PracticeSessionWithDetails(
            **session.__dict__,
            driver_name=driver_name,
            track_name=track_name,
            kart_model_name=kart_model_name,
            setup_name=setup_name,
            tire_batch_number=tire_batch_number,
            abnormal_lap_count=abnormal_lap_count,
            tuning_change_count=tuning_change_count,
            fault_count=fault_count
        )
        output.append(item)
    return output

@app.post("/practice-sessions/", response_model=schemas.PracticeSession)
def create_practice_session(session: schemas.PracticeSessionCreate, db: Session = Depends(get_db)):
    return crud.create_practice_session(db=db, session=session)

@app.get("/practice-sessions/{session_id}", response_model=schemas.PracticeSession)
def read_practice_session(session_id: int, db: Session = Depends(get_db)):
    db_session = crud.get_practice_session(db, session_id=session_id)
    if db_session is None:
        raise HTTPException(status_code=404, detail="练习会话不存在")
    return db_session

@app.put("/practice-sessions/{session_id}", response_model=schemas.PracticeSession)
def update_practice_session(session_id: int, session_update: schemas.PracticeSessionUpdate, db: Session = Depends(get_db)):
    result = crud.update_practice_session(db, session_id=session_id, session_update=session_update)
    if result is None:
        raise HTTPException(status_code=404, detail="练习会话不存在")
    return result

@app.get("/analysis/session-aggregates/")
def get_session_aggregates(group_by: str, track_id: Optional[int] = None, kart_model_id: Optional[int] = None, driver_id: Optional[int] = None, weather_condition: Optional[str] = None, time_of_day: Optional[str] = None, start_date: Optional[datetime] = None, end_date: Optional[datetime] = None, db: Session = Depends(get_db)):
    valid_groups = ['track', 'kart_model', 'driver', 'weather', 'time_of_day']
    if group_by not in valid_groups:
        raise HTTPException(status_code=400, detail=f"group_by 必须是以下值之一: {', '.join(valid_groups)}")
    return crud.get_session_aggregates(db, group_by=group_by, track_id=track_id, kart_model_id=kart_model_id, driver_id=driver_id, weather_condition=weather_condition, time_of_day=time_of_day, start_date=start_date, end_date=end_date)

@app.get("/analysis/compare-tuning-with-reason/")
def compare_tuning_setups_with_reason(track_id: int, setup_ids: str, db: Session = Depends(get_db)):
    setup_id_list = [int(x) for x in setup_ids.split(",")]
    return crud.compare_tuning_setups_with_reason(db, track_id=track_id, setup_ids=setup_id_list)

@app.get("/analysis/recommended-setup-with-reason/")
def get_recommended_setup_with_reason(track_id: int, kart_model_id: int, db: Session = Depends(get_db)):
    return crud.get_recommended_setup_with_reason(db, track_id=track_id, kart_model_id=kart_model_id)

@app.get("/analysis/setup-diff/")
def get_setup_diff(setup1_id: int, setup2_id: int, db: Session = Depends(get_db)):
    return crud.get_setup_diff(db, setup1_id=setup1_id, setup2_id=setup2_id)

@app.get("/analysis/setup-stability-comparison/")
def get_setup_stability_comparison(setup1_id: int, setup2_id: int, track_id: int, db: Session = Depends(get_db)):
    result = crud.get_setup_stability_comparison(db, setup1_id=setup1_id, setup2_id=setup2_id, track_id=track_id)
    if result is None:
        return {"message": "数据不足，无法进行稳定性对比"}
    return result

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=9602)
