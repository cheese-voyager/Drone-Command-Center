from fastapi import APIRouter

from app.api import (
    battery,
    dataset,
    drop,
    events,
    logs,
    mqtt,
    seed,
    status,
    telemetry,
    thruster,
    video,
    websocket,
)

api_router = APIRouter()
for module in (
    status,
    websocket,
    mqtt,
    battery,
    seed,
    drop,
    thruster,
    video,
    dataset,
    telemetry,
    logs,
    events,
):
    api_router.include_router(module.router)
