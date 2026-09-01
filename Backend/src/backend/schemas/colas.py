from pydantic import BaseModel, Field
from typing import Optional, Literal

class ColasRequest(BaseModel):
    modelo: Literal["mm1", "mms", "mm1k", "mmsk", "mm1k_ff", "mmsk_ff", "mg1", "md1", "mek1"]
    lamda: float = Field(alias="lambda")
    mu: float
    decimales: int
    servidores: Optional[int] = None
    capacidad_sistema: Optional[int] = None
    tamano_poblacion: Optional[int] = None
    orden_erlang: Optional[int] = None
    sigma: Optional[float] = None

    class Config:
        populate_by_name = True