from fastapi import APIRouter, HTTPException

from backend.schemas.progLineal import ProgLinealRequest
from backend.services.ProgLineal import resolver as servicio
from backend.services.ProgLineal.comun import construir_modelo, normalizar_lados_derechos

router = APIRouter(prefix="/api/programacion-lineal", tags=["Programación Lineal"])


@router.post("")
def resolver_programacion_lineal(datos: ProgLinealRequest):
    try:
        return servicio.resolver(datos)
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err))


@router.post("/analizar")
def analizar_modelo(datos: ProgLinealRequest):
    """Qué métodos aplican al modelo, sin resolverlo.

    Le sirve al frontend para armar el selector de método antes de calcular.
    """
    try:
        modelo = construir_modelo(
            datos.tipo,
            datos.objetivo,
            [r.model_dump() for r in datos.restricciones],
            datos.nombres_variables,
        )
        normalizado, normalizacion = normalizar_lados_derechos(modelo)
        return {**servicio.analizar(normalizado), "normalizacion": normalizacion}
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err))
