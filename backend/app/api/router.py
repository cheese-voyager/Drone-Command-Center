from fastapi import APIRouter

from app.api import battery, drop, logs, mqtt, seed, status, thruster, video, websocket

api_router = APIRouter()
for module in (status, websocket, mqtt, battery, seed, drop, thruster, video, logs):
    api_router.include_router(module.router)
