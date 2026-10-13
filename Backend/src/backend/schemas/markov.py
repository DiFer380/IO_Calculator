from math import isfinite

from pydantic import BaseModel, ConfigDict, Field, model_validator


class MarkovRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    estados: list[str] = Field(min_length=2, max_length=10)
    matriz_transicion: list[list[float]] = Field(min_length=2, max_length=10)
    vector_inicial: list[float] | None = None
    pasos: int = Field(ge=0)
    decimales: int = Field(default=4, ge=0, le=10)

    @model_validator(mode="after")
    def validar_datos(self):
        n = len(self.estados)
        if any(not nombre.strip() for nombre in self.estados):
            raise ValueError("Los nombres de los estados no pueden estar vacíos.")
        if len(self.matriz_transicion) != n:
            raise ValueError(
                "La matriz de transición debe tener una fila por cada estado."
            )
        if any(len(fila) != n for fila in self.matriz_transicion):
            raise ValueError(
                "La matriz de transición debe ser cuadrada y tener una columna por estado."
            )

        for i, fila in enumerate(self.matriz_transicion):
            if not all(isfinite(valor) for valor in fila):
                raise ValueError("La matriz debe contener valores finitos.")
            if any(valor < 0 or valor > 1 for valor in fila):
                raise ValueError(
                    "Las probabilidades de transición deben estar entre 0 y 1."
                )
            if abs(sum(fila) - 1) > 1e-9:
                raise ValueError(f"La fila {i + 1} de la matriz debe sumar 1.")

        if self.vector_inicial is not None:
            if len(self.vector_inicial) != n:
                raise ValueError(
                    "El vector inicial debe tener un valor por cada estado."
                )
            if not all(isfinite(valor) for valor in self.vector_inicial):
                raise ValueError("El vector inicial debe contener valores finitos.")
            if any(valor < 0 or valor > 1 for valor in self.vector_inicial):
                raise ValueError(
                    "Las probabilidades iniciales deben estar entre 0 y 1."
                )
            if abs(sum(self.vector_inicial) - 1) > 1e-9:
                raise ValueError("El vector inicial debe sumar 1.")

        return self


class MarkovAbsorbentesRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    estados: list[str] = Field(min_length=2, max_length=10)
    matriz_transicion: list[list[float]] = Field(min_length=2, max_length=10)
    decimales: int = Field(default=4, ge=0, le=10)

    @model_validator(mode="after")
    def validar_datos(self):
        n = len(self.estados)
        if any(not nombre.strip() for nombre in self.estados):
            raise ValueError("Los nombres de los estados no pueden estar vacíos.")
        if len(self.matriz_transicion) != n:
            raise ValueError(
                "La matriz de transición debe tener una fila por cada estado."
            )
        if any(len(fila) != n for fila in self.matriz_transicion):
            raise ValueError(
                "La matriz de transición debe ser cuadrada y tener una columna por estado."
            )

        for i, fila in enumerate(self.matriz_transicion):
            if not all(isfinite(valor) for valor in fila):
                raise ValueError("La matriz debe contener valores finitos.")
            if any(valor < 0 or valor > 1 for valor in fila):
                raise ValueError(
                    "Las probabilidades de transición deben estar entre 0 y 1."
                )
            if abs(sum(fila) - 1) > 1e-9:
                raise ValueError(f"La fila {i + 1} de la matriz debe sumar 1.")

        return self
