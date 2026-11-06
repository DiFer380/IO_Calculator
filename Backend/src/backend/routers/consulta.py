from fastapi import APIRouter, HTTPException
from google.genai import errors

from backend.schemas.consulta import ConsultaRequest, ConsultaResponse
from backend.services.Consulta.carga import cargar_contexto
from backend.services.Consulta.gemini import consultar
from backend.services.Consulta.instrucciones import INSTRUCCIONES

router = APIRouter(prefix="/api/consulta", tags=["consulta"])


@router.post("", response_model=ConsultaResponse)
def hacer_consulta(datos: ConsultaRequest):
    try:
        contexto = cargar_contexto()
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))

    try:
        texto = consultar(datos.pregunta, contexto, INSTRUCCIONES)
    except errors.ServerError:
        raise HTTPException(status_code=503, detail="El modelo está saturado, intenta de nuevo")
    except errors.ClientError as e:
        if e.code == 429:
            raise HTTPException(
                status_code=429,
                detail="Se alcanzó el límite de consultas del modelo, intenta en unos minutos",
            )
        raise HTTPException(status_code=502, detail=f"Error al consultar el modelo: {e}")

    return ConsultaResponse(respuesta=texto)