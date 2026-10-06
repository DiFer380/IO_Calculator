from fastapi import APIRouter, HTTPException 
from backend.schemas.inventarios import InventariosRequest, InventariosResponse
from backend.services.Inventarios.resolver import resolver


router = APIRouter(prefix="/api/inventarios", tags=["Teoría de Inventarios"])

@router.post("")
def calcular(req: InventariosRequest) -> InventariosResponse:
    try:
        return resolver(req)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
