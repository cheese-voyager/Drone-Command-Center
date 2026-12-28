"""Server API. Jalankan dari folder backend/ dengan:

    uvicorn app.main:app --host 0.0.0.0 --port 8000

Lalu buka http://<IP_HOST>:8000/docs untuk mencoba semua fitur.
"""
import json
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.router import api_router
from app.core.config import Settings, get_settings
from app.core.exceptions import AppError
from app.core.logger import get_logger, setup_logging
from app.db import MongoDatabase
from app.schemas.drop import is_valid_geo
from app.services import build_container
from app.services.camera_service import CameraService
from app.services.dataset_store import DatasetStore
from app.services.mavlink_client import MavlinkFactory
from app.services.mqtt_service import MqttClientFactory

log = get_logger("main")

_AUDITED_REST_COMMANDS = {
    "/drop": "drop",
    "/drop/config": "drop-config",
    "/seed/load": "seed-load",
    "/battery": "battery",
    "/thruster/test": "thruster-test",
    "/thruster/stop": "thruster-stop",
}
_BATTERY_SEED_EVENT_TYPES = {
    "battery": "battery_reset",
    "seed-load": "seed_load",
    "drop-config": "drop_config",
}


def _parse_json_dict(raw: bytes) -> dict:
    if not raw:
        return {}
    try:
        parsed = json.loads(raw)
        return parsed if isinstance(parsed, dict) else {}
    except ValueError:
        return {}


def create_app(
    settings: Settings | None = None,
    link_factory: MavlinkFactory | None = None,
    camera: CameraService | None = None,
    mqtt_factory: MqttClientFactory | None = None,
    mongo_db: MongoDatabase | None = None,
) -> FastAPI:
    """`link_factory`, `camera`, `mqtt_factory`, dan `mongo_db` bisa diganti tiruan saat tes."""
    settings = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        setup_logging(settings.log_level, settings.log_dir)
        container = build_container(
            settings,
            link_factory=link_factory,
            camera=camera,
            mqtt_factory=mqtt_factory,
            mongo_db=mongo_db,
        )
        app.state.container = container
        if settings.mavlink_enabled:
            container.drone.start()
        else:
            log.warning("MAVLINK_ENABLED=false: Pixhawk tidak dihubungi")
        container.mqtt.start()  # tidak melakukan apa-apa kalau MQTT_ENABLED=false
        container.logs.start()  # tidak melakukan apa-apa kalau MONGO_ENABLED=false
        try:
            yield
        finally:
            container.shutdown()

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="Backend drone penebar benih (Pixhawk + ESP32).",
        lifespan=lifespan,
    )

    app.state.settings = settings
    app.state.dataset_store = DatasetStore(settings.data_dir)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.middleware("http")
    async def audit_rest_commands(request: Request, call_next):
        cmd_name = _AUDITED_REST_COMMANDS.get(request.url.path)
        if request.method != "POST" or cmd_name is None:
            return await call_next(request)

        container = getattr(request.app.state, "container", None)
        if container is None or not container.logs.enabled:
            return await call_next(request)

        started = time.perf_counter()
        payload = _parse_json_dict(await request.body())
        response = await call_next(request)
        duration_ms = round((time.perf_counter() - started) * 1000, 2)

        error_code: str | None = None
        error_detail: str | None = None
        ok = response.status_code < 400
        if not ok:
            chunks = [chunk async for chunk in response.body_iterator]
            raw_resp = b"".join(chunks)
            err_body = _parse_json_dict(raw_resp)
            code = err_body.get("code")
            detail = err_body.get("detail")
            error_code = str(code) if code is not None else f"http_{response.status_code}"
            error_detail = detail if isinstance(detail, str) else json.dumps(detail)
            headers = {k: v for k, v in response.headers.items() if k.lower() != "content-length"}
            response = Response(
                content=raw_resp,
                status_code=response.status_code,
                headers=headers,
                media_type=response.media_type,
            )

        container.logs.record_command(
            channel="rest",
            cmd=cmd_name,
            payload=payload,
            ok=ok,
            error_code=error_code,
            error_detail=error_detail,
            duration_ms=duration_ms,
        )
        if ok and cmd_name in _BATTERY_SEED_EVENT_TYPES:
            snap = container.drone.get_status()
            has_fix = snap.connected and is_valid_geo(snap.lat, snap.lon) and (
                snap.gps_fix is None or snap.gps_fix >= 2
            )
            container.logs.record_battery_seed_event(
                event_type=_BATTERY_SEED_EVENT_TYPES[cmd_name],
                channel="rest",
                details=payload,
                lat=snap.lat if has_fix else None,
                lon=snap.lon if has_fix else None,
                alt=snap.alt if snap.connected else None,
                gps_fix=has_fix if snap.connected else None,
            )
        return response

    @app.exception_handler(AppError)
    async def app_error_handler(request: Request, exc: AppError):
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.message, "code": exc.code},
        )

    app.include_router(api_router)
    return app


app = create_app()


if __name__ == "__main__":
    import uvicorn

    _s = get_settings()
    uvicorn.run("app.main:app", host=_s.host, port=_s.port)
