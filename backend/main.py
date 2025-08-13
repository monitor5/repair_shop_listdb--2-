from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import text
import socketio
import asyncio
from typing import Optional

# Support running both as `backend.main` and directly `main.py`
try:
    from .database import engine, SessionLocal, Base  # type: ignore
    from .models import RepairRequest as RepairRequestModel  # type: ignore
    from .schemas import RepairRequestCreate, RepairRequestRead, RepairRequestUpdate  # type: ignore
except ImportError:
    from database import engine, SessionLocal, Base  # type: ignore
    from models import RepairRequest as RepairRequestModel  # type: ignore
    from schemas import RepairRequestCreate, RepairRequestRead, RepairRequestUpdate  # type: ignore

app = FastAPI()

# CORS for local dev Vite
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins='*')
app.mount('/socket.io', socketio.ASGIApp(sio))

# Dependency

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def _ensure_status_column() -> None:
    with engine.connect() as conn:
        cols = conn.execute(text("PRAGMA table_info('repair_requests')")).fetchall()
        col_names = {row[1] for row in cols}
        if 'status' not in col_names:
            conn.execute(text("ALTER TABLE repair_requests ADD COLUMN status VARCHAR NOT NULL DEFAULT '접수'"))
            conn.commit()


EVENT_LOOP: Optional[asyncio.AbstractEventLoop] = None


@app.on_event("startup")
async def startup():
    global EVENT_LOOP
    Base.metadata.create_all(bind=engine)
    _ensure_status_column()
    # Capture the running loop for cross-thread emits
    EVENT_LOOP = asyncio.get_running_loop()

# Socket.IO events
@sio.event
async def connect(sid, environ):
    print("Client connected")

@sio.event
async def disconnect(sid):
    print("Client disconnected")


def broadcast_update() -> None:
    # Ensure emits work from worker threads
    if EVENT_LOOP is None:
        return
    try:
        asyncio.run_coroutine_threadsafe(sio.emit('update'), EVENT_LOOP)
    except Exception:
        # Best-effort; avoid crashing request thread
        pass




@app.get("/")
def read_root():
    return {"status": "ok"}


@app.post("/repair_requests/", response_model=RepairRequestRead)
def create_repair_request(repair_request: RepairRequestCreate, db: Session = Depends(get_db)):
    payload = repair_request.dict(exclude_unset=True)
    db_repair = RepairRequestModel(**payload)
    db.add(db_repair)
    db.commit()
    db.refresh(db_repair)
    broadcast_update()
    return db_repair


@app.get("/repair_requests/", response_model=list[RepairRequestRead])
def read_repair_requests(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    repair_requests = db.query(RepairRequestModel).offset(skip).limit(limit).all()
    return repair_requests


@app.get("/repair_requests/{repair_id}", response_model=RepairRequestRead)
def read_repair_request(repair_id: int, db: Session = Depends(get_db)):
    repair_request = db.query(RepairRequestModel).filter(RepairRequestModel.id == repair_id).first()
    if repair_request is None:
        raise HTTPException(status_code=404, detail="Repair request not found")
    return repair_request


@app.put("/repair_requests/{repair_id}", response_model=RepairRequestRead)
def update_repair_request(repair_id: int, repair_request: RepairRequestUpdate, db: Session = Depends(get_db)):
    db_repair = db.query(RepairRequestModel).filter(RepairRequestModel.id == repair_id).first()
    if db_repair is None:
        raise HTTPException(status_code=404, detail="Repair request not found")
    for key, value in repair_request.dict(exclude_unset=True).items():
        setattr(db_repair, key, value)
    db.commit()
    db.refresh(db_repair)
    broadcast_update()
    return db_repair


@app.delete("/repair_requests/{repair_id}")
def delete_repair_request(repair_id: int, db: Session = Depends(get_db)):
    db_repair = db.query(RepairRequestModel).filter(RepairRequestModel.id == repair_id).first()
    if db_repair is None:
        raise HTTPException(status_code=404, detail="Repair request not found")
    db.delete(db_repair)
    db.commit()
    broadcast_update()
    return {"ok": True}