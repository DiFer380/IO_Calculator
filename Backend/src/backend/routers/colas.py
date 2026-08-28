from fastapi import APIRouter, HTTPException
from backend.schemas.colas import ColasRequest
from backend.services.Colas import mm1, mm1n, mg1, md1, mms
from backend.services.Colas.comun import calcular_rho, validar_estabilidad

router = APIRouter(prefix="/api/colas", tags=["Teoría de Colas"])

MODELOS = {
    "mm1": mm1.calcular,
    "mm1n": mm1n.calcular,
    "mg1": mg1.calcular,
    "md1": md1.calcular,
    "mms": mms.calcular,
}

@router.post("")
def resolver_colas(datos: ColasRequest):
    if datos.lamda <= 0 or datos.mu <= 0:
        raise HTTPException(status_code=400, detail="λ y μ deben ser mayores que cero.")

    servidores = datos.servidores if datos.modelo == "mms" else 1

    if datos.modelo == "mms" and (servidores is None or servidores < 1):
        raise HTTPException(status_code=400, detail="El modelo M/M/S requiere al menos un servidor.")

    rho = calcular_rho(datos.lamda, datos.mu, servidores)

    if datos.modelo != "mm1n":
        try:
            validar_estabilidad(rho)
        except ValueError as err:
            raise HTTPException(status_code=400, detail=str(err))

    funcion = MODELOS[datos.modelo]

    try:
        return funcion(datos, rho)
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err))
