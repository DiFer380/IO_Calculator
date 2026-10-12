from fractions import Fraction

from .matrices import Matriz


def _matriz_decimal(matriz: Matriz, decimales: int) -> list[list[float]]:
    return [Matriz.a_decimales(fila, decimales) for fila in matriz.valores]


def _texto_vector(vector: list[float]) -> str:
    return "[" + ", ".join(str(valor) for valor in vector) + "]"


def _texto_matriz(matriz: list[list[float]]) -> str:
    return "[" + ", ".join(_texto_vector(fila) for fila in matriz) + "]"


def _matriz_estabilizada(transicion: Matriz, decimales: int):
    """Devuelve el límite de P^n si las potencias convergen numéricamente."""
    try:
        distribucion = transicion.distribucion_estable()
    except ValueError:
        return None

    actual = [[float(valor) for valor in fila] for fila in transicion.valores]
    consecutivas_estables = 0
    for _ in range(10000):
        siguiente = [
            [
                sum(actual[i][k] * float(transicion.valores[k][j])
                    for k in range(transicion.columnas))
                for j in range(transicion.columnas)
            ]
            for i in range(transicion.filas)
        ]
        diferencia = max(
            abs(siguiente[i][j] - actual[i][j])
            for i in range(transicion.filas)
            for j in range(transicion.columnas)
        )
        consecutivas_estables = consecutivas_estables + 1 if diferencia < 1e-12 else 0
        if consecutivas_estables >= 5:
            valores = [distribucion[:] for _ in range(transicion.filas)]
            return _matriz_decimal(Matriz(valores), decimales)
        actual = siguiente
    return None


def resolver(datos):
    """Resuelve una cadena de Markov sin estados absorbentes.

    Si no se envía vector inicial, devuelve P elevada al número de pasos.
    Si se envía, devuelve la distribución en cada paso usando v_k = v_(k-1)P.
    """
    decimales = datos.decimales
    meses = datos.pasos
    transicion = Matriz(datos.matriz_transicion)
    matriz_entrada = _matriz_decimal(transicion, decimales)

    pasos_procedimiento = [{
        "titulo": "Matriz de transición",
        "formula": "P = [pᵢⱼ]",
        "sustitucion": "Matriz ingresada",
        "resultado": _texto_matriz(matriz_entrada),
    }]
    matriz_estabilizada = _matriz_estabilizada(transicion, decimales)

    if datos.vector_inicial is None:
        matriz_final = transicion.potencia(meses)
        matriz_decimal = _matriz_decimal(matriz_final, decimales)
        formula = "P⁰ = I" if meses == 0 else f"P^{meses} = P^{meses - 1} · P"
        pasos_procedimiento.append({
            "titulo": f"Probabilidades de transición después de {meses} meses",
            "formula": formula,
            "sustitucion": f"Elevar la matriz de transición a la potencia {meses}",
            "resultado": _texto_matriz(matriz_decimal),
        })
        if matriz_estabilizada is not None:
            pasos_procedimiento.append({
                "titulo": "Matriz estabilizada",
                "formula": "Pⁿ → P_estable",
                "sustitucion": "Cada fila converge a la distribución estacionaria",
                "resultado": _texto_matriz(matriz_estabilizada),
            })

        return {
            "modelo": "markov_sin_ea",
            "modo": "matriz",
            "estados": datos.estados,
            "meses": meses,
            "matriz_final": matriz_decimal,
            "matriz_estabilizada": matriz_estabilizada,
            "distribucion_final": None,
            "historico": [],
            "pasos": pasos_procedimiento,
            "advertencias": [],
        }

    vector = [Fraction(str(valor)) for valor in datos.vector_inicial]
    vector_decimal = Matriz.a_decimales(vector, decimales)
    historico = [vector_decimal]
    pasos_procedimiento.append({
        "titulo": "Distribución inicial",
        "formula": "v₀",
        "sustitucion": "Vector de estado inicial ingresado",
        "resultado": _texto_vector(vector_decimal),
    })

    for mes in range(1, meses + 1):
        anterior_decimal = Matriz.a_decimales(vector, decimales)
        vector = transicion.multiplicar_vector_fila(vector)
        vector_decimal = Matriz.a_decimales(vector, decimales)
        historico.append(vector_decimal)
        pasos_procedimiento.append({
            "titulo": f"Probabilidades después de {mes} mes(es)",
            "formula": f"v_{mes} = v_{mes - 1} · P",
            "sustitucion": f"{_texto_vector(anterior_decimal)} · P",
            "resultado": _texto_vector(vector_decimal),
        })

    if matriz_estabilizada is not None:
        pasos_procedimiento.append({
            "titulo": "Matriz estabilizada",
            "formula": "Pⁿ → P_estable",
            "sustitucion": "Cada fila converge a la distribución estacionaria",
            "resultado": _texto_matriz(matriz_estabilizada),
        })

    return {
        "modelo": "markov_sin_ea",
        "modo": "vector",
        "estados": datos.estados,
        "meses": meses,
        "matriz_final": None,
        "matriz_estabilizada": matriz_estabilizada,
        "distribucion_final": vector_decimal,
        "historico": historico,
        "pasos": pasos_procedimiento,
        "advertencias": [],
    }
