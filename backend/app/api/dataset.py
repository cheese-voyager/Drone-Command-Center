"""Receive and retrieve completed drone flight datasets."""
from fastapi import APIRouter, HTTPException, Request, status

from app.schemas.dataset import FlightDataset
from app.services.dataset_store import DatasetStore

router = APIRouter(prefix="/dataset", tags=["Flight datasets"])


def _store(request: Request) -> DatasetStore:
    store = getattr(request.app.state, "dataset_store", None)
    if store is None:
        store = DatasetStore(request.app.state.settings.data_dir)
        request.app.state.dataset_store = store
    return store


@router.post("/flights", status_code=status.HTTP_201_CREATED)
def upload_flight_dataset(dataset: FlightDataset, request: Request):
    """Store one completed flight session as a JSON dataset."""
    store = _store(request)
    existing = store.load(dataset.session_id)
    if existing is not None:
        raise HTTPException(status_code=409, detail="Session dataset already exists")
    store.save(dataset)
    return {"status": "stored", "session_id": dataset.session_id}


@router.get("/flights")
def list_flight_datasets(request: Request):
    """List uploaded flight session IDs."""
    return {"sessions": _store(request).list_ids()}


@router.get("/flights/{session_id}")
def get_flight_dataset(session_id: str, request: Request):
    """Retrieve a stored flight session dataset."""
    dataset = _store(request).load(session_id)
    if dataset is None:
        raise HTTPException(status_code=404, detail="Flight dataset not found")
    return dataset
