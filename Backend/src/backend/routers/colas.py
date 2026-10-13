import math

from fastapi import APIRouter, HTTPException
from backend.schemas.colas import ColasRequest
from backend.services.Colas import mm1, mms, mm1k, mmsk, mm1k_ff, mmsk_ff, mg1, md1, mek1, mds, meks, mmss, mgs, gg1, ggs, gd1, gds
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
    "meks": meks.calcular,
    "mmss": mmss.calcular,
    "mgs": mgs.calcular,
    "gg1": gg1.calcular,
    "ggs": ggs.calcular,
    "gd1": gd1.calcular,
    "gds": gds.calcular,
}

@router.post("")
def resolver_colas(datos: ColasRequest):
    modelo = datos.modelo
    lamda = datos.lamda
    mu = datos.mu
    servidores = datos.servidores
    capacidad_sistema = datos.capacidad_sistema
    tamano_poblacion = datos.tamano_poblacion
    erlang = datos.orden_erlang

    if lamda <= 0 or mu <= 0:
        raise HTTPException(status_code=400, detail="λ y μ deben ser mayores que cero.")

    if modelo in ("mms", "mmsk", "mmsk_ff", "mds", "meks", "mmss", "mgs", "ggs", "gds") and (servidores is None or servidores < 1):
        raise HTTPException(status_code=400, detail="Este modelo requiere el número de servidores (S).")

    if modelo in ("mm1k", "mmsk") and (capacidad_sistema is None or capacidad_sistema < 1):
        raise HTTPException(status_code=400, detail="Este modelo requiere la capacidad del sistema (K) como entero ≥ 1.")

    if modelo in ("mm1k_ff", "mmsk_ff") and (tamano_poblacion is None or tamano_poblacion < 1):
        raise HTTPException(status_code=400, detail="Este modelo requiere el tamaño de la población (N) como entero ≥ 1.")

    if modelo in ("mek1", "meks") and (not isinstance(erlang, int) or erlang < 1):
        raise HTTPException(status_code=400, detail="Este modelo requiere que el orden Erlang sea un entero ≥ 1.")

    if modelo == "mg1":
        if datos.varianza_servicio is None and datos.sigma is None:
            raise HTTPException(
                status_code=400,
                detail="El modelo M/G/1 requiere la varianza del tiempo de servicio (varianza_servicio) o su desviación estándar (sigma).",
            )
        if datos.varianza_servicio is not None and datos.varianza_servicio < 0:
            raise HTTPException(status_code=400, detail="La varianza del servicio no puede ser negativa.")
        if datos.sigma is not None and datos.sigma < 0:
            raise HTTPException(status_code=400, detail="La desviación estándar del servicio no puede ser negativa.")

    if modelo in ("mgs", "gg1", "ggs"):
        if datos.sigma is None and datos.varianza_servicio is not None:
            if datos.varianza_servicio < 0:
                raise HTTPException(status_code=400, detail="La varianza del servicio no puede ser negativa.")
            datos.sigma = math.sqrt(datos.varianza_servicio)
        elif datos.sigma is None or datos.sigma < 0:
            raise HTTPException(status_code=400, detail="Este modelo requiere la desviación estándar del servicio (σ ≥ 0).")

    if modelo in ("gg1", "ggs", "gd1", "gds") and (datos.sigma_llegadas is None or datos.sigma_llegadas < 0):
        raise HTTPException(status_code=400, detail="Este modelo requiere la desviación estándar del tiempo entre llegadas (σₐ ≥ 0).")

    #Costos: son opcionales, pero si se pide uno se necesitan los dos
    if (datos.costo_servidor is None) != (datos.costo_espera is None):
        raise HTTPException(
            status_code=400,
            detail="Para calcular costos se requieren ambos: el costo del servidor (Cs) y el costo de espera (Cq). Usa 0 en el que no aplique.",
        )

    #Costo detallado con pérdidas: Cp (costo por cliente perdido) solo tiene sentido
    #en modelos con capacidad finita, donde existe una probabilidad de rechazo (PK).
    if datos.costo_perdida is not None:
        if datos.tipo_costos != "detallado":
            raise HTTPException(
                status_code=400,
                detail="El costo por cliente perdido (Cp) solo aplica con tipo_costos='detallado'.",
            )
        if modelo not in ("mm1k", "mmsk", "mmss"):
            raise HTTPException(
                status_code=400,
                detail="El costo por cliente perdido (Cp) solo aplica a modelos con capacidad finita (mm1k, mmsk, mmss).",
            )


    #Cálculo de rho
    s_para_rho = servidores if modelo in ("mms", "mmsk", "mmsk_ff", "meks", "mmss", "mgs", "ggs", "gds") else 1
    rho = calcular_rho(lamda, mu, s_para_rho)

    #Estabilidad (ρ<1) solo aplica a modelos de capacidad y población infinitas
    if modelo not in ("mm1k", "mmsk", "mm1k_ff", "mmsk_ff", "mmss"):
        try:
            validar_estabilidad(rho)
        except ValueError as err:
            raise HTTPException(status_code=400, detail=str(err))

    #Validaciones cruzadas de S y K/N
    if modelo == "mmsk" and servidores >= capacidad_sistema:
        raise HTTPException(status_code=400, detail="El modelo M/M/S/K requiere que S < K.")

    if modelo == "mmsk_ff" and servidores > tamano_poblacion:
        raise HTTPException(status_code=400, detail="El modelo M/M/S/K con fuente finita requiere que S ≤ N.")

    funcion = MODELOS[modelo]

    try:
        return funcion(datos, rho)
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err))
