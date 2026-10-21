from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


Unidad = Literal["dia", "semana", "quincena", "mes", "anio"]


class BaseInventarios(BaseModel):
    model_config = ConfigDict(extra="forbid")
    decimales: int = Field(default=4, ge=0, le=12)


class CostoAlmacenamientoMixin(BaseModel):
    C3: float | None = Field(default=None, gt=0)
    i: float | None = Field(default=None, gt=0)

    @model_validator(mode="after")
    def _c3_o_i(self):
        if (self.C3 is None) == (self.i is None):
            raise ValueError("Indica C3 o i (exactamente uno)")
        if self.i is not None and not getattr(self, "C1", 0):
            raise ValueError("Con i se requiere C1 mayor que 0")
        return self

    @property
    def costo_almacenamiento(self) -> float:
        if self.C3 is not None:
            return self.C3
        return self.i * self.C1


class EOQRequest(CostoAlmacenamientoMixin, BaseInventarios):
    modelo: Literal["eoq"]
    C1: float = Field(default=0, ge=0)
    C2: float = Field(gt=0)
    D: float = Field(gt=0)
    L: float | None = Field(default=None, ge=0)
    unidad_L: Unidad | None = None
    unidad_tiempo: Unidad | None = None


class EOQFaltantesRequest(CostoAlmacenamientoMixin, BaseInventarios):
    modelo: Literal["eoq_faltantes"]
    C1: float = Field(default=0, ge=0)
    C2: float = Field(gt=0)
    C4: float = Field(gt=0)
    D: float = Field(gt=0)
    unidad_tiempo: Unidad | None = None


class EOPRequest(CostoAlmacenamientoMixin, BaseInventarios):
    modelo: Literal["eop"]
    C1: float = Field(default=0, ge=0)
    C2: float = Field(gt=0)
    D: float = Field(gt=0)
    P: float = Field(gt=0)
    L: float | None = Field(default=None, ge=0)
    unidad_L: Unidad | None = None
    unidad_tiempo: Unidad | None = None


class EOPDeficitRequest(CostoAlmacenamientoMixin, BaseInventarios):
    modelo: Literal["eop_deficit"]
    C1: float = Field(default=0, ge=0)
    C2: float = Field(gt=0)
    C4: float = Field(gt=0)
    D: float = Field(gt=0)
    P: float = Field(gt=0)
    unidad_tiempo: Unidad | None = None


class IntervaloDescuento(BaseModel):
    model_config = ConfigDict(extra="forbid")
    minimo: float = Field(ge=0)
    maximo: float | None = Field(default=None, gt=0)
    C1: float = Field(gt=0)


class EOQDescuentosRequest(BaseInventarios):
    modelo: Literal["eoq_descuentos"]
    D: float = Field(gt=0)
    C2: float = Field(gt=0)
    i: float | None = Field(default=None, gt=0)
    C3: float | None = Field(default=None, gt=0)
    intervalos: list[IntervaloDescuento] = Field(min_length=1)

    @model_validator(mode="after")
    def validar_intervalos(self):
        if (self.C3 is None) == (self.i is None):
            raise ValueError("Indica C3 o i (exactamente uno)")
        intervalos = sorted(self.intervalos, key=lambda x: x.minimo)
        if intervalos[0].minimo not in (0, 1):
            raise ValueError("Los intervalos deben iniciar en 0 o 1")
        for indice, intervalo in enumerate(intervalos):
            if intervalo.maximo is None:
                if indice != len(intervalos) - 1:
                    raise ValueError("Solo el último intervalo puede ser ilimitado")
                continue
            if intervalo.maximo <= intervalo.minimo:
                raise ValueError("maximo debe ser mayor que minimo")
            if indice < len(intervalos) - 1:
                siguiente = intervalos[indice + 1].minimo
                if siguiente not in (intervalo.maximo, intervalo.maximo + 1):
                    raise ValueError("Los intervalos deben ser contiguos y sin traslape")
        if intervalos[-1].maximo is not None:
            raise ValueError("El último intervalo debe tener maximo=null")
        return self


class ItemABC(BaseModel):
    model_config = ConfigDict(extra="forbid")
    nombre: str
    demanda: float = Field(ge=0)
    costo_unitario: float = Field(ge=0)


class ABCRequest(BaseInventarios):
    modelo: Literal["abc"]
    items: list[ItemABC] = Field(min_length=1)
    umbral_a: float = Field(default=75, gt=0, le=100)
    umbral_b: float = Field(default=95, gt=0, le=100)

    @model_validator(mode="after")
    def validar_umbrales(self):
        if self.umbral_a >= self.umbral_b:
            raise ValueError("umbral_a debe ser menor que umbral_b")
        return self


class ProbabilisticoRequest(BaseInventarios):
    modelo: Literal["probabilistico"]
    D: float | None = Field(default=None, gt=0)
    consumos: list[Annotated[float, Field(ge=0)]] | None = Field(default=None, min_length=2)
    L: float | None = Field(default=None, ge=0)
    mu: float | None = Field(default=None, ge=0)
    sigma: float | None = Field(default=None, ge=0)
    nivel_servicio: float = Field(gt=0, lt=1)
    Z: float | None = None
    Q0: float | None = Field(default=None, gt=0)
    C2: float | None = Field(default=None, gt=0)
    C3: float | None = Field(default=None, gt=0)
    T: float | None = Field(default=None, gt=0)
    unidad_tiempo: Unidad | None = None
    unidad_L: Unidad | None = None

    @model_validator(mode="after")
    def _l_o_mu(self):
        if self.consumos is None and (self.D is None or self.sigma is None):
            raise ValueError("Indica D y σ, o los consumos históricos para calcularlos")
        if self.consumos is not None and sum(self.consumos) == 0:
            raise ValueError("Los consumos no pueden ser todos 0")
        if self.L is None and self.mu is None:
            raise ValueError("Indica L o μ (demanda durante el tiempo de entrega)")
        if self.T is not None and self.L is None:
            raise ValueError("Con T se requiere L")
        return self


InventariosRequest = Annotated[
    EOQRequest | EOQFaltantesRequest | EOPRequest | EOPDeficitRequest
    | EOQDescuentosRequest | ABCRequest | ProbabilisticoRequest,
    Field(discriminator="modelo"),
]


class InventariosResponse(BaseModel):
    modelo: str
    unidad_tiempo: str | None = None
    resultados: dict
    pasos: list[dict]
    tabla: list[dict] | None = None
    curva_costo: list[dict] | None = None
    dias: dict | None = None
    optimo: int | None = None
    advertencias: list[str] = Field(default_factory=list)
