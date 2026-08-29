from pydantic import BaseModel, Field
from typing import Optional, Literal

class ColasRequest(BaseModel):
    modelo: Literal["mm1", "mm1n", "mg1", "md1", "mms"]
    lamda: float = Field(alias="lambda")
    mu: float
    decimales: int
    servidores: Optional[int] = None
    capacidad: Optional[int] = None
    sigma: Optional[float] = None

    class Config:
        populate_by_name = True