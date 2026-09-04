"""Utilidades compartidas por los métodos de programación lineal.

Toda la aritmética se hace con fracciones exactas (`fractions.Fraction`). El
material del curso trabaja con fracciones (1/6, 5/7, 3/2) y una tabla simplex
encadena decenas de operaciones entre iteraciones: con decimales el error de
redondeo se acumula y las tablas dejan de coincidir con las del cuaderno.

La fila Z se maneja con coeficientes de la forma `a + b·M` (clase `CoefM`) para
que la Gran M reutilice la misma maquinaria que el Simplex normal. En Simplex y
en Dos Fases el término `b` simplemente vale 0.
"""

from dataclasses import dataclass, field
from fractions import Fraction


# --------------------------------------------------------------------------
# Números
# --------------------------------------------------------------------------

def a_fraccion(valor) -> Fraction:
    """Convierte a Fraction exacta. Acepta int, float, str decimal y str '3/2'."""
    if isinstance(valor, Fraction):
        return valor
    if isinstance(valor, int):
        return Fraction(valor)
    if isinstance(valor, float):
        # str() primero para que 0.1 sea 1/10 y no el binario 3602879701896397/2^55
        return Fraction(str(valor))
    texto = str(valor).strip().replace(",", ".")
    if not texto:
        return Fraction(0)
    return Fraction(texto)


def formatear(valor) -> str:
    """Fracción en texto: '3', '3/2', '-5/7'."""
    f = Fraction(valor)
    if f.denominator == 1:
        return str(f.numerator)
    return f"{f.numerator}/{f.denominator}"


def a_decimal(valor, decimales: int) -> float:
    return round(float(Fraction(valor)), decimales)


class CoefM:
    """Coeficiente de la forma `a + b·M`, con M la penalización de la Gran M.

    M representa "un número positivo suficientemente grande", así que al
    comparar dos coeficientes el término en M manda sobre el término
    independiente: eso es exactamente el truco de probar con M = 500 que usa el
    curso, pero resuelto de forma exacta y sin elegir un valor arbitrario.
    """

    __slots__ = ("a", "b")

    def __init__(self, a=0, b=0):
        self.a = a_fraccion(a)
        self.b = a_fraccion(b)

    def __add__(self, otro):
        otro = coef(otro)
        return CoefM(self.a + otro.a, self.b + otro.b)

    def __sub__(self, otro):
        otro = coef(otro)
        return CoefM(self.a - otro.a, self.b - otro.b)

    def __neg__(self):
        return CoefM(-self.a, -self.b)

    def __mul__(self, escalar):
        e = a_fraccion(escalar)
        return CoefM(self.a * e, self.b * e)

    __rmul__ = __mul__

    def __eq__(self, otro):
        otro = coef(otro)
        return self.a == otro.a and self.b == otro.b

    @property
    def clave(self):
        """Clave de orden: primero el término en M, luego el independiente."""
        return (self.b, self.a)

    def es_cero(self) -> bool:
        return self.a == 0 and self.b == 0

    def es_positivo(self) -> bool:
        return self.clave > (0, 0)

    def es_negativo(self) -> bool:
        return self.clave < (0, 0)

    def texto(self) -> str:
        if self.b == 0:
            return formatear(self.a)
        if self.b == 1:
            parte_m = "M"
        elif self.b == -1:
            parte_m = "-M"
        else:
            parte_m = f"{formatear(self.b)}M"
        if self.a == 0:
            return parte_m
        signo = "+" if self.a > 0 else "-"
        return f"{parte_m} {signo} {formatear(abs(self.a))}"

    def __repr__(self):
        return f"CoefM({self.texto()})"


def coef(valor) -> CoefM:
    return valor if isinstance(valor, CoefM) else CoefM(valor)


# --------------------------------------------------------------------------
# Modelo
# --------------------------------------------------------------------------

OPERADORES = {"<=": "≤", ">=": "≥", "=": "="}
OPUESTO = {"<=": ">=", ">=": "<=", "=": "="}


@dataclass
class Restriccion:
    coeficientes: list
    operador: str
    rhs: Fraction

    def copia(self):
        return Restriccion(list(self.coeficientes), self.operador, self.rhs)


@dataclass
class Modelo:
    tipo: str                    # 'max' | 'min'
    objetivo: list               # coeficientes c_j
    restricciones: list          # list[Restriccion]
    nombres: list                # nombres de las variables de decisión


def construir_modelo(tipo, objetivo, restricciones, nombres=None) -> Modelo:
    coefs_obj = [a_fraccion(c) for c in objetivo]
    n = len(coefs_obj)
    if not nombres:
        nombres = [f"X{i + 1}" for i in range(n)]
    lista = []
    for r in restricciones:
        coefs = [a_fraccion(c) for c in r["coeficientes"]]
        if len(coefs) != n:
            raise ValueError(
                "Cada restricción debe tener exactamente un coeficiente por variable "
                f"({n} en este modelo)."
            )
        lista.append(Restriccion(coefs, r["operador"], a_fraccion(r["rhs"])))
    return Modelo(tipo, coefs_obj, lista, list(nombres))


def formatear_expresion(coeficientes, nombres) -> str:
    """'50X1 + 80X2', omitiendo los coeficientes en cero."""
    partes = []
    for c, nombre in zip(coeficientes, nombres):
        if c == 0:
            continue
        signo = "-" if c < 0 else ("+" if partes else "")
        magnitud = abs(c)
        cuerpo = nombre if magnitud == 1 else f"{formatear(magnitud)}{nombre}"
        partes.append(f"{signo} {cuerpo}".strip() if partes else f"{signo}{cuerpo}")
    return " ".join(partes) if partes else "0"


def formatear_restriccion(restriccion, nombres) -> str:
    izquierda = formatear_expresion(restriccion.coeficientes, nombres)
    return f"{izquierda} {OPERADORES[restriccion.operador]} {formatear(restriccion.rhs)}"


def normalizar_lados_derechos(modelo: Modelo):
    """Deja todos los b_i ≥ 0. Al multiplicar por −1 se invierte la desigualdad.

    Devuelve (modelo_normalizado, pasos) donde pasos documenta cada fila tocada.
    """
    pasos = []
    nuevas = []
    for indice, restriccion in enumerate(modelo.restricciones, start=1):
        if restriccion.rhs < 0:
            invertida = Restriccion(
                [-c for c in restriccion.coeficientes],
                OPUESTO[restriccion.operador],
                -restriccion.rhs,
            )
            pasos.append({
                "restriccion": indice,
                "antes": formatear_restriccion(restriccion, modelo.nombres),
                "despues": formatear_restriccion(invertida, modelo.nombres),
                "motivo": "El lado derecho era negativo: se multiplica toda la fila por −1 "
                          "y el sentido de la desigualdad se invierte.",
            })
            nuevas.append(invertida)
        else:
            nuevas.append(restriccion.copia())
    return Modelo(modelo.tipo, list(modelo.objetivo), nuevas, list(modelo.nombres)), pasos
