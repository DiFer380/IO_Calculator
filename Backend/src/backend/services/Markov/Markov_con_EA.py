from .matrices import Matriz


def _matriz_decimal(matriz: Matriz, decimales: int) -> list[list[float]]:
    return [Matriz.a_decimales(fila, decimales) for fila in matriz.valores]


def _texto_vector(vector: list[float]) -> str:
    return "[" + ", ".join(str(valor) for valor in vector) + "]"


def _texto_matriz(matriz: list[list[float]]) -> str:
    return "[" + ", ".join(_texto_vector(fila) for fila in matriz) + "]"


def _es_absorbente(filas: list[list], indice: int) -> bool:
    return all(
        valor == (1 if columna == indice else 0)
        for columna, valor in enumerate(filas[indice])
    )


def resolver(datos):
    """Resuelve una cadena ordenada con estados absorbentes al final."""
    decimales = datos.decimales
    transicion = Matriz(datos.matriz_transicion)
    filas = transicion.valores
    cantidad_estados = transicion.filas

    inicio_absorbentes = cantidad_estados
    while (
        inicio_absorbentes > 0
        and _es_absorbente(filas, inicio_absorbentes - 1)
    ):
        inicio_absorbentes -= 1

    if inicio_absorbentes == cantidad_estados:
        raise ValueError(
            "No se encontró un bloque identidad de estados absorbentes "
            "en la esquina inferior derecha."
        )
    if inicio_absorbentes == 0:
        raise ValueError(
            "La matriz debe tener al menos un estado transitorio y uno absorbente."
        )
    if any(_es_absorbente(filas, i) for i in range(inicio_absorbentes)):
        raise ValueError(
            "Ordena todos los estados transitorios primero y los absorbentes "
            "al final de la matriz."
        )

    cantidad_transitorios = inicio_absorbentes
    estados_transitorios = datos.estados[:cantidad_transitorios]
    estados_absorbentes = datos.estados[cantidad_transitorios:]

    q = Matriz([
        fila[:cantidad_transitorios]
        for fila in filas[:cantidad_transitorios]
    ])
    r = Matriz([
        fila[cantidad_transitorios:]
        for fila in filas[:cantidad_transitorios]
    ])
    c = Matriz([
        fila[:cantidad_transitorios]
        for fila in filas[cantidad_transitorios:]
    ])
    identidad_absorbentes = Matriz([
        fila[cantidad_transitorios:]
        for fila in filas[cantidad_transitorios:]
    ])

    if any(valor != 0 for fila in c.valores for valor in fila):
        raise ValueError(
            "El bloque inferior izquierdo debe contener únicamente ceros."
        )

    identidad_q = Matriz.identidad(cantidad_transitorios)
    identidad_menos_q = identidad_q - q
    try:
        matriz_fundamental = identidad_menos_q.inversa()
    except ValueError as error:
        raise ValueError(
            "I - Q no tiene inversa. Verifica que los estados transitorios "
            "puedan alcanzar algún estado absorbente."
        ) from error

    probabilidades_absorcion = matriz_fundamental * r
    q_decimal = _matriz_decimal(q, decimales)
    r_decimal = _matriz_decimal(r, decimales)
    c_decimal = _matriz_decimal(c, decimales)
    identidad_absorbentes_decimal = _matriz_decimal(
        identidad_absorbentes, decimales
    )
    identidad_menos_q_decimal = _matriz_decimal(identidad_menos_q, decimales)
    fundamental_decimal = _matriz_decimal(matriz_fundamental, decimales)
    absorcion_decimal = _matriz_decimal(probabilidades_absorcion, decimales)

    tiempos = [sum(fila) for fila in matriz_fundamental.valores]
    tiempos_decimal = Matriz.a_decimales(tiempos, decimales)
    tiempo_total = round(
        float(sum((sum(fila) for fila in matriz_fundamental.valores), 0)),
        decimales,
    )

    pasos = [
        {
            "titulo": "Identificación de estados absorbentes",
            "formula": "P = [[Q, R], [0, I]]",
            "sustitucion": (
                f"{cantidad_transitorios} estados transitorios y "
                f"{len(estados_absorbentes)} absorbentes"
            ),
            "resultado_lineas": [
                f"Q = {_texto_matriz(q_decimal)}",
                f"R = {_texto_matriz(r_decimal)}",
                f"0 = {_texto_matriz(c_decimal)}",
                f"I = {_texto_matriz(identidad_absorbentes_decimal)}",
            ],
        },
        {
            "titulo": "Resta de la matriz identidad y Q",
            "formula": "I - Q",
            "sustitucion": (
                f"{_texto_matriz(_matriz_decimal(identidad_q, decimales))} - "
                f"{_texto_matriz(q_decimal)}"
            ),
            "resultado": _texto_matriz(identidad_menos_q_decimal),
        },
        {
            "titulo": "Matriz fundamental",
            "formula": "N = (I - Q)⁻¹",
            "sustitucion": f"N = {_texto_matriz(identidad_menos_q_decimal)}⁻¹",
            "resultado": _texto_matriz(fundamental_decimal),
        },
        {
            "titulo": "Tiempo esperado en cada estado transitorio",
            "formula": "tᵢ = Σⱼ Nᵢⱼ",
            "lineas": [
                f"{estado}: suma de la fila {i + 1} de N"
                for i, estado in enumerate(estados_transitorios)
            ],
            "resultado": _texto_vector(tiempos_decimal),
        },
        {
            "titulo": "Suma de tiempos esperados",
            "formula": "T = Σᵢ tᵢ",
            "sustitucion": " + ".join(str(valor) for valor in tiempos_decimal),
            "resultado": str(tiempo_total),
        },
        {
            "titulo": "Probabilidades de absorción",
            "formula": "B = N · R",
            "sustitucion": (
                f"{_texto_matriz(fundamental_decimal)} · "
                f"{_texto_matriz(r_decimal)}"
            ),
            "resultado": _texto_matriz(absorcion_decimal),
        },
    ]

    return {
        "modelo": "markov_con_ea",
        "estados_transitorios": estados_transitorios,
        "estados_absorbentes": estados_absorbentes,
        "Q": q_decimal,
        "R": r_decimal,
        "bloque_inferior_izquierdo": c_decimal,
        "identidad_absorbentes": identidad_absorbentes_decimal,
        "I_menos_Q": identidad_menos_q_decimal,
        "matriz_fundamental": fundamental_decimal,
        "tiempos_esperados": [
            {"estado": estado, "tiempo": tiempos_decimal[i]}
            for i, estado in enumerate(estados_transitorios)
        ],
        "tiempo_total": tiempo_total,
        "probabilidades_absorcion": absorcion_decimal,
        "pasos": pasos,
        "advertencias": [],
    }
