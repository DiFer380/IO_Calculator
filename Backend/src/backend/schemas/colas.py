from pydantic import BaseModel, Field
from typing import Optional, Literal

class ColasRequest(BaseModel):
    modelo: Literal["mm1", "mms", "mm1k", "mmsk", "mm1k_ff", "mmsk_ff", "mg1", "md1", "mek1", "mds", "meks", "mmss", "mgs", "gg1", "ggs", "gd1", "gds"]
    lamda: float = Field(alias="lambda")
    mu: float
    decimales: int = 4
    servidores: Optional[int] = None
    capacidad_sistema: Optional[int] = None
    tamano_poblacion: Optional[int] = None
    orden_erlang: Optional[int] = None
    varianza_servicio: Optional[float] = None
    sigma: Optional[float] = None                # σ del tiempo de servicio
    sigma_llegadas: Optional[float] = None       # σₐ del tiempo entre llegadas (modelos G/…)
    num_probabilidades: Optional[int] = Field(default=None, ge=1)   # None: infinitos usan 10, finitos devuelven todo el rango
    #Costos (opcionales): solo si el problema los incluye
    tipo_costos: Literal["sistema", "detallado"] = "sistema"
    costo_servidor: Optional[float] = Field(default=None, ge=0)   # Cs (capacidad)
    costo_espera: Optional[float] = Field(default=None, ge=0)     # Cq / Cw (espera)
    #Solo para tipo_costos="detallado":
    costo_perdida: Optional[float] = Field(default=None, ge=0)    # Cp — requiere modelo con capacidad finita
    costo_otros: Optional[float] = Field(default=None, ge=0)      # Co — otros costos del sistema, Q/hora

    class Config:
        populate_by_name = True