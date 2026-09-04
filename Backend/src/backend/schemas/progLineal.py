from typing import Literal, Optional, Union

from pydantic import BaseModel, Field

# Los coeficientes se aceptan como número o como texto ("3/2", "0.75") para que
# el usuario pueda escribir fracciones exactas igual que en el cuaderno.
Numero = Union[float, str]


class RestriccionRequest(BaseModel):
    coeficientes: list[Numero]
    operador: Literal["<=", ">=", "="]
    rhs: Numero


class ProgLinealRequest(BaseModel):
    tipo: Literal["max", "min"]
    objetivo: list[Numero]
    restricciones: list[RestriccionRequest] = Field(min_length=1)
    metodo: Literal["auto", "grafico", "simplex", "granm", "dosfases"] = "auto"
    decimales: int = Field(default=4, ge=0, le=10)
    nombres_variables: Optional[list[str]] = None

    class Config:
        populate_by_name = True
