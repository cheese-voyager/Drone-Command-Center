from fastapi import APIRouter

from app.api import battery, dataset, drop, mqtt, seed, status, thruster, video, websocket

api_router = APIRouter()
for module in (status, websocket, mqtt, battery, seed, drop, thruster, video, dataset):
    api_router.include_router(module.router)
