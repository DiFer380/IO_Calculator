from pydantic import BaseModel, Field
from typing import Optional, Literal

class ColasRequest(BaseModel):
    modelo: Literal["mm1", "mms", "mm1k", "mmsk", "mm1k_ff", "mmsk_ff", "mg1", "md1", "mek1", "mds"]
    lamda: float = Field(alias="lambda")
    mu: float
    decimales: int
    servidores: Optional[int] = None
    capacidad_sistema: Optional[int] = None
    tamano_poblacion: Optional[int] = None
    orden_erlang: Optional[int] = None
    sigma: Optional[float] = None
    #Costos (opcionales): solo si el problema los incluye
    tipo_costos: Literal["sistema", "detallado"] = "sistema"
    costo_servidor: Optional[float] = Field(default=None, ge=0)   # Cs (capacidad)
    costo_espera: Optional[float] = Field(default=None, ge=0)     # Cq / Cw (espera)
    #Solo para tipo_costos="detallado":
    costo_perdida: Optional[float] = Field(default=None, ge=0)    # Cp — requiere modelo con capacidad finita
    costo_otros: Optional[float] = Field(default=None, ge=0)      # Co — otros costos del sistema, Q/hora

    class Config:
        populate_by_name = True