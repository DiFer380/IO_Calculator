from fastapi import APIRouter, HTTPException

from backend.schemas.cpm import CPMRequest
from backend.services.CPM import resolver as servicio

router = APIRouter(prefix="/api/cpm", tags=["CPM / PERT"])


@router.post("")
def resolver_cpm(datos: CPMRequest):
    try:
        return servicio.resolver(datos)
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err))
