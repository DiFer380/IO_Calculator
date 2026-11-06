from typing import Literal
from pydantic import BaseModel, Field

class MensajeHistorial(BaseModel):
    rol: Literal["usuario", "asistente"]
    texto: str = Field(max_length=4000)

class ConsultaRequest(BaseModel):
    pregunta: str = Field(min_length=3, max_length=1000)
    historial: list[MensajeHistorial] = Field(default_factory=list, max_length=10)


class ConsultaResponse(BaseModel):
    respuesta: str