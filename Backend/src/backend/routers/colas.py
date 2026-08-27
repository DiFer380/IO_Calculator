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
    servidores = datos.servidores if datos.modelo == "mms" else 1
    rho = calcular_rho(datos.lamda, datos.mu, servidores)

    if datos.modelo != "mm1n":
        try:
            validar_estabilidad(rho)
        except ValueError as err:
            raise HTTPException(status_code=400, detail=str(err))

    funcion = MODELOS[datos.modelo]
    return funcion(datos, rho)