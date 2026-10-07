from math import isfinite
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


class TransportesRequest(BaseModel):
    """Entrada validada para el problema balanceado de transporte."""

    model_config = ConfigDict(extra="forbid")

    oferta: list[float] = Field(min_length=1, max_length=10)
    demanda: list[float] = Field(min_length=1, max_length=10)
    costos: list[list[float]] = Field(min_length=1, max_length=10)
    metodo_inicial: Literal["esquina_noroeste", "costo_minimo", "vogel"]
    metodo_optimizacion: Literal["multiplicadores", "banquillo"] | None = "multiplicadores"
    etiquetas_origenes: list[str] | None = None
    etiquetas_destinos: list[str] | None = None
    decimales: int = Field(default=2, ge=0, le=8)

    @model_validator(mode="after")
    def validar_dimensiones_y_valores(self):
        filas = len(self.oferta)
        columnas = len(self.demanda)
        if len(self.costos) != filas:
            raise ValueError("costos debe tener una fila por cada valor de oferta")
        if any(len(fila) != columnas for fila in self.costos):
            raise ValueError("cada fila de costos debe tener un valor por cada demanda")
        if self.etiquetas_origenes is not None and len(self.etiquetas_origenes) != filas:
            raise ValueError("etiquetas_origenes debe coincidir con la cantidad de ofertas")
        if self.etiquetas_destinos is not None and len(self.etiquetas_destinos) != columnas:
            raise ValueError("etiquetas_destinos debe coincidir con la cantidad de demandas")
        valores = [*self.oferta, *self.demanda]
        valores.extend(costo for fila in self.costos for costo in fila)
        if not all(isfinite(valor) for valor in valores):
            raise ValueError("oferta, demanda y costos deben contener valores finitos")
        if any(valor < 0 for valor in (*self.oferta, *self.demanda)):
            raise ValueError("oferta y demanda no pueden contener valores negativos")
        return self
