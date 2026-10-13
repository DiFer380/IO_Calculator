from fastapi import APIRouter, HTTPException

from backend.schemas.transportes import TransportesRequest
from backend.services.Transportes.resolver import resolver

router = APIRouter(prefix="/api/transporte", tags=["Transporte"])


@router.post("")
def calcular(datos: TransportesRequest):
    try:
        return resolver(datos)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except RuntimeError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error
    except AssertionError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error
