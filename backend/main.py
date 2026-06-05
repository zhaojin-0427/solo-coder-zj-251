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

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=9602)
