from fastapi import APIRouter, HTTPException

from backend.schemas.markov import MarkovAbsorbentesRequest, MarkovRequest
from backend.services.Markov.Markov_con_EA import resolver as resolver_absorbentes
from backend.services.Markov.Markov_sin_EA import resolver


router = APIRouter(prefix="/api/markov", tags=["Cadenas de Markov"])


@router.post("")
def calcular(datos: MarkovRequest):
    try:
        return resolver(datos)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@router.post("/con-absorbentes")
def calcular_con_absorbentes(datos: MarkovAbsorbentesRequest):
    try:
        return resolver_absorbentes(datos)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
