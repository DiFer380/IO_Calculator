from typing import Literal, Optional, Union

from pydantic import BaseModel, Field

# Número o texto ("3/2", "4.17"): el backend convierte a fracción exacta.
Numero = Union[float, str]


class ActividadCPM(BaseModel):
    id: str
    # "B, C" | ["B", "C"] | "-" | vacío
    predecesores: Union[list[str], str, None] = None
    # CPM y compresión (duración normal)
    duracion: Optional[Numero] = None
    # Compresión
    costo_normal: Optional[Numero] = None
    duracion_limite: Optional[Numero] = None
    costo_limite: Optional[Numero] = None
    # PERT
    optimista: Optional[Numero] = None
    probable: Optional[Numero] = None
    pesimista: Optional[Numero] = None


class CPMRequest(BaseModel):
    modo: Literal["cpm", "compresion", "pert"]
    actividades: list[ActividadCPM] = Field(min_length=1)
    decimales: int = Field(default=2, ge=0, le=10)
    # Compresión
    costo_indirecto: Optional[Numero] = None   # por unidad de tiempo
    multa: Optional[Numero] = None             # por unidad de tiempo de retraso
    # Compresión: plazo objetivo · PERT: tiempo objetivo X para el índice Z
    plazo: Optional[Numero] = None
