"""Tabla simplex y motor de iteración.

La fila objetivo siempre se escribe despejada e igualada a cero,

    Z − c₁X₁ − c₂X₂ − ... = 0

es decir, los coeficientes que se guardan son −cⱼ. Con esa convención los dos
criterios del curso quedan así:

    maximizar  →  entra el coeficiente MÁS NEGATIVO; se para cuando no quedan negativos
    minimizar  →  entra el coeficiente MÁS POSITIVO; se para cuando no quedan positivos

y el lado derecho de la fila objetivo se lee directamente como el valor actual
de Z, sin cambiarle el signo.
"""

from dataclasses import dataclass, field

from backend.services.ProgLineal.comun import CoefM, coef, formatear
from backend.services.ProgLineal.estandar import ARTIFICIAL

# A partir de esta cantidad de iteraciones se cambia a la regla de Bland. La
# regla del curso (el coeficiente más negativo / más positivo) puede ciclar en
# problemas degenerados; la de Bland es más lenta pero tiene terminación
# garantizada, así que sirve de red de seguridad sin alterar el recorrido
# normal de un problema de examen.
UMBRAL_BLAND = 30
MAX_ITERACIONES = 120


@dataclass
class Tabla:
    columnas: list
    tipos: dict
    filas: list
    rhs: list
    basicas: list
    z: list
    z_rhs: CoefM
    nombre_z: str = "Z"

    def copiar(self):
        return Tabla(
            columnas=list(self.columnas),
            tipos=dict(self.tipos),
            filas=[list(f) for f in self.filas],
            rhs=list(self.rhs),
            basicas=list(self.basicas),
            z=[coef(c) for c in self.z],
            z_rhs=coef(self.z_rhs),
            nombre_z=self.nombre_z,
        )

    def indice(self, columna):
        return self.columnas.index(columna)

    def serializar(self):
        encabezados = ["Básicas", self.nombre_z] + list(self.columnas) + ["R"]
        filas = [{
            "basica": self.nombre_z,
            "tipo": "objetivo",
            "celdas": ["1"] + [c.texto() for c in self.z] + [self.z_rhs.texto()],
        }]
        for basica, fila, r in zip(self.basicas, self.filas, self.rhs):
            filas.append({
                "basica": basica,
                "tipo": "restriccion",
                "celdas": ["0"] + [formatear(v) for v in fila] + [formatear(r)],
            })
        return {"encabezados": encabezados, "filas": filas}

    def valor_de(self, columna):
        """Valor de una variable en la solución que representa la tabla."""
        if columna in self.basicas:
            return self.rhs[self.basicas.index(columna)]
        return 0


def canonizar(tabla: Tabla):
    """Deja en cero los coeficientes de las variables básicas en la fila objetivo.

    Es el paso que el material llama "eliminar la M de la fila Z" en Gran M y
    "canonizar r₀" en Dos Fases: mientras una básica tenga coeficiente distinto
    de cero en la fila objetivo, el lado derecho no refleja el valor real del
    objetivo y los criterios de entrada dan resultados equivocados.
    """
    operaciones = []
    for indice, basica in enumerate(tabla.basicas):
        j = tabla.indice(basica)
        factor = tabla.z[j]
        if factor.es_cero():
            continue
        for k in range(len(tabla.columnas)):
            tabla.z[k] = tabla.z[k] - factor * tabla.filas[indice][k]
        tabla.z_rhs = tabla.z_rhs - factor * tabla.rhs[indice]
        operaciones.append(texto_operacion(tabla.nombre_z, factor, basica))
    return operaciones


def texto_operacion(destino, factor, origen):
    """'F(Z) ← F(Z) − (M)·F(A1)', con el factor entre paréntesis si hace falta."""
    factor = coef(factor)
    texto = factor.texto()
    if factor.b == 0 and factor.a > 0:
        cuerpo = f"− {texto}·F({origen})"
    elif factor.b == 0 and factor.a < 0:
        cuerpo = f"+ {formatear(-factor.a)}·F({origen})"
    else:
        cuerpo = f"− ({texto})·F({origen})"
    return f"F({destino}) ← F({destino}) {cuerpo}"


def columnas_candidatas(tabla: Tabla):
    """Columnas que pueden entrar a la base.

    Una artificial que ya salió de la base no vuelve a entrar: su única función
    es dar una columna identidad de arranque, y una vez fuera reintroducirla
    solo puede alejar la solución de la factibilidad.
    """
    return [
        j for j, nombre in enumerate(tabla.columnas)
        if not (tabla.tipos.get(nombre) == ARTIFICIAL and nombre not in tabla.basicas)
    ]


def elegir_columna(tabla: Tabla, sentido: str, usar_bland: bool):
    candidatas = columnas_candidatas(tabla)
    if sentido == "max":
        elegibles = [j for j in candidatas if tabla.z[j].es_negativo()]
    else:
        elegibles = [j for j in candidatas if tabla.z[j].es_positivo()]

    if not elegibles:
        return None
    if usar_bland:
        return elegibles[0]
    # Entre coeficientes empatados se toma la columna más a la izquierda
    if sentido == "max":
        return min(elegibles, key=lambda j: (tabla.z[j].clave, j))
    return max(elegibles, key=lambda j: (tabla.z[j].clave, -j))


def calcular_razones(tabla: Tabla, columna: int):
    """Razón = R ÷ coeficiente de la columna pivote, fila por fila.

    Se descartan las de denominador cero (indeterminadas) y las de denominador
    negativo; la fila objetivo nunca entra en el cálculo.
    """
    razones = []
    for indice, basica in enumerate(tabla.basicas):
        denominador = tabla.filas[indice][columna]
        registro = {
            "fila": basica,
            "numerador": formatear(tabla.rhs[indice]),
            "denominador": formatear(denominador),
            "valida": False,
            "razon": None,
            "valor": None,
            "nota": "",
        }
        if denominador == 0:
            registro["nota"] = "Denominador 0: razón indeterminada, se descarta."
        elif denominador < 0:
            registro["nota"] = "Denominador negativo: se descarta."
        else:
            valor = tabla.rhs[indice] / denominador
            registro["valida"] = True
            registro["valor"] = valor
            registro["razon"] = formatear(valor)
        razones.append(registro)
    return razones


def elegir_fila(tabla: Tabla, razones, usar_bland: bool):
    validas = [(i, r) for i, r in enumerate(razones) if r["valida"]]
    if not validas:
        return None
    minimo = min(r["valor"] for _, r in validas)
    empatadas = [i for i, r in validas if r["valor"] == minimo]
    if len(empatadas) == 1:
        return empatadas[0]
    if usar_bland:
        # Menor índice de columna entre las básicas empatadas
        return min(empatadas, key=lambda i: tabla.indice(tabla.basicas[i]))
    return empatadas[0]


def pivotear(tabla: Tabla, fila: int, columna: int):
    """Vuelve 1 el elemento pivote y 0 el resto de su columna."""
    entrante = tabla.columnas[columna]
    saliente = tabla.basicas[fila]
    pivote = tabla.filas[fila][columna]
    operaciones = []

    if pivote != 1:
        tabla.filas[fila] = [v / pivote for v in tabla.filas[fila]]
        tabla.rhs[fila] = tabla.rhs[fila] / pivote
        operaciones.append(
            f"F({entrante}) ← F({saliente}) ÷ {formatear(pivote)}"
        )
    else:
        operaciones.append(
            f"F({entrante}) ← F({saliente})  (el elemento pivote ya vale 1)"
        )

    tabla.basicas[fila] = entrante

    for indice in range(len(tabla.filas)):
        if indice == fila:
            continue
        factor = tabla.filas[indice][columna]
        if factor == 0:
            continue
        tabla.filas[indice] = [
            v - factor * p for v, p in zip(tabla.filas[indice], tabla.filas[fila])
        ]
        tabla.rhs[indice] = tabla.rhs[indice] - factor * tabla.rhs[fila]
        operaciones.append(texto_operacion(tabla.basicas[indice], factor, entrante))

    factor_z = tabla.z[columna]
    if not factor_z.es_cero():
        for k in range(len(tabla.columnas)):
            tabla.z[k] = tabla.z[k] - factor_z * tabla.filas[fila][k]
        tabla.z_rhs = tabla.z_rhs - factor_z * tabla.rhs[fila]
        operaciones.append(texto_operacion(tabla.nombre_z, factor_z, entrante))

    return operaciones


CRITERIO = {
    "max": "Maximización → entra la variable con el coeficiente MÁS NEGATIVO de la fila {z}.",
    "min": "Minimización → entra la variable con el coeficiente MÁS POSITIVO de la fila {z}.",
}

PARO = {
    "max": "No quedan coeficientes negativos en la fila {z}: la solución es óptima.",
    "min": "No quedan coeficientes positivos en la fila {z}: la solución es óptima.",
}


def ejecutar_simplex(tabla: Tabla, sentido: str):
    """Itera hasta el óptimo o hasta detectar que no está acotado.

    Devuelve (estado, iteraciones) con estado en {'optimo', 'no_acotado', 'ciclado'}.
    Cada iteración guarda la tabla con la que arranca, el criterio aplicado, todas
    las razones (incluidas las descartadas y por qué), el elemento pivote y las
    operaciones de renglón que se ejecutaron.
    """
    iteraciones = []
    numero = 0

    while True:
        numero += 1
        if numero > MAX_ITERACIONES:
            return "ciclado", iteraciones

        usar_bland = numero > UMBRAL_BLAND
        columna = elegir_columna(tabla, sentido, usar_bland)

        if columna is None:
            return "optimo", iteraciones

        registro = {
            "numero": numero,
            "tabla": tabla.serializar(),
            "criterio": CRITERIO[sentido].format(z=tabla.nombre_z),
            "regla_bland": usar_bland,
            "entra": tabla.columnas[columna],
            "coeficiente_entrante": tabla.z[columna].texto(),
        }

        razones = calcular_razones(tabla, columna)
        registro["razones"] = [
            {k: v for k, v in r.items() if k != "valor"} for r in razones
        ]

        fila = elegir_fila(tabla, razones, usar_bland)
        if fila is None:
            registro["sale"] = None
            registro["conclusion"] = (
                f"Ninguna razón es válida: la columna de {tabla.columnas[columna]} no tiene "
                "coeficientes positivos, así que la variable puede crecer sin límite. "
                "El problema NO está acotado."
            )
            iteraciones.append(registro)
            return "no_acotado", iteraciones

        registro["sale"] = tabla.basicas[fila]
        registro["razon_minima"] = razones[fila]["razon"]
        registro["elemento_pivote"] = formatear(tabla.filas[fila][columna])
        registro["explicacion_fila"] = (
            f"La razón no negativa más pequeña es {razones[fila]['razon']}, en la fila de "
            f"{tabla.basicas[fila]}: esa variable sale de la base."
        )
        registro["operaciones"] = pivotear(tabla, fila, columna)
        iteraciones.append(registro)


def detectar_optimos_multiples(tabla: Tabla):
    """Una no básica con coeficiente 0 en la fila objetivo indica otro vértice
    con el mismo valor de Z."""
    candidatas = []
    for j, nombre in enumerate(tabla.columnas):
        if nombre in tabla.basicas:
            continue
        if tabla.tipos.get(nombre) == ARTIFICIAL:
            continue
        if tabla.z[j].es_cero():
            candidatas.append(nombre)
    return candidatas
