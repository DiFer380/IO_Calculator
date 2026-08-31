from fastapi import APIRouter, HTTPException
from backend.schemas.colas import ColasRequest
from backend.services.Colas import mm1, mms, mm1k, mmsk, mm1k_ff, mmsk_ff, mg1, md1, mek1, mds
from backend.services.Colas.comun import calcular_rho, validar_estabilidad

router = APIRouter(prefix="/api/colas", tags=["Teoría de Colas"])

MODELOS = {
    "mm1": mm1.calcular,
    "mms": mms.calcular,
    "mm1k": mm1k.calcular,          #K = tamano_poblacion
    "mmsk": mmsk.calcular,          #K = tamano_poblacion
    "mm1k_ff": mm1k_ff.calcular,
    "mmsk_ff": mmsk_ff.calcular,
    "mg1": mg1.calcular,
    "md1": md1.calcular,
    "mek1": mek1.calcular,
    "mds": mds.calcular,
}

@router.post("")
def resolver_colas(datos: ColasRequest):
    modelo = datos.modelo
    lamda = datos.lamda
    mu = datos.mu
    servidores = datos.servidores if datos.modelo == "mms" else 1
    
    if lamda <= 0 or mu <= 0:
        raise HTTPException(status_code=400, detail="λ y μ deben ser mayores que cero.")


    if modelo == "mms" and (servidores is None or servidores < 1):
        raise HTTPException(status_code=400, detail="El modelo M/M/S requiere al menos un servidor.")

    rho = calcular_rho(datos.lamda, datos.mu, servidores)

    if modelo != "mm1k":
        try:
            validar_estabilidad(rho)
        except ValueError as err:
            raise HTTPException(status_code=400, detail=str(err))

    funcion = MODELOS[modelo]

    try:
        return funcion(datos, rho)
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err))
