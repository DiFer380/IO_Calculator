"""Método de las Dos Fases.

Alternativa a la Gran M que evita la aritmética simbólica:

  Fase 1: se olvida la función objetivo original y se minimiza la suma de las
          artificiales, r₀ = A₁ + A₂ + ... El único propósito es encontrar una
          solución factible. Si r₀ termina en 0 hay solución factible; si termina
          distinta de 0, el problema es infactible y no se sigue.
  Fase 2: se eliminan las columnas artificiales, se recupera la función objetivo
          original y se sigue iterando desde la tabla final de la Fase 1.
"""

from backend.services.ProgLineal.comun import CoefM, formatear, formatear_expresion
from backend.services.ProgLineal.estandar import ARTIFICIAL, DECISION, FormaEstandar
from backend.services.ProgLineal.motor import (
    canonizar,
    detectar_optimos_multiples,
    ejecutar_simplex,
    pivotear,
)
from backend.services.ProgLineal.salida import crear_tabla, texto_objetivo_despejado

NOMBRE = "Método de las Dos Fases"

CUANDO_SE_USA = (
    "Se usa en los mismos casos que la Gran M —cuando hay al menos una restricción ≥ o "
    "= y no existe base identidad inicial— pero repartiendo el trabajo en dos etapas. "
    "Al no manejar el símbolo M toda la aritmética es numérica, así que es la opción "
    "preferible en problemas grandes o al implementarlo en código; a cambio hay que "
    "llevar dos secuencias de tablas en vez de una."
)


def _fila_objetivo_fase1(forma: FormaEstandar):
    """r₀ − ΣA = 0 → coeficiente −1 en cada artificial y 0 en el resto."""
    return [
        CoefM(-1) if forma.tipos[nombre] == ARTIFICIAL else CoefM(0)
        for nombre in forma.columnas
    ]


def _limpiar_artificiales_basicas(tabla):
    """Saca de la base las artificiales que quedaron en cero.

    Puede pasar en problemas degenerados o con restricciones redundantes. Si la
    fila tiene algún coeficiente no nulo en una columna no artificial se pivotea
    ahí (la solución no cambia porque el valor es 0); si toda la fila es cero, la
    restricción era combinación de las demás y se elimina.
    """
    notas = []
    operaciones = []
    fila = 0
    while fila < len(tabla.basicas):
        nombre = tabla.basicas[fila]
        if tabla.tipos.get(nombre) != ARTIFICIAL:
            fila += 1
            continue
        candidata = next(
            (
                j for j, columna in enumerate(tabla.columnas)
                if tabla.tipos[columna] != ARTIFICIAL and tabla.filas[fila][j] != 0
            ),
            None,
        )
        if candidata is None:
            notas.append(
                f"La fila de {nombre} quedó con ceros en todas las columnas no "
                f"artificiales: esa restricción era redundante (combinación de las "
                f"otras) y se elimina de la tabla."
            )
            del tabla.filas[fila]
            del tabla.rhs[fila]
            del tabla.basicas[fila]
        else:
            notas.append(
                f"{nombre} seguía en la base con valor 0; se pivotea sobre "
                f"{tabla.columnas[candidata]} para sacarla sin alterar la solución."
            )
            operaciones += pivotear(tabla, fila, candidata)
            fila += 1
    return notas, operaciones


def _quitar_columnas_artificiales(tabla):
    conservar = [
        j for j, nombre in enumerate(tabla.columnas)
        if tabla.tipos[nombre] != ARTIFICIAL
    ]
    eliminadas = [n for n in tabla.columnas if tabla.tipos[n] == ARTIFICIAL]
    tabla.columnas = [tabla.columnas[j] for j in conservar]
    tabla.filas = [[fila[j] for j in conservar] for fila in tabla.filas]
    tabla.z = [tabla.z[j] for j in conservar]
    tabla.tipos = {n: t for n, t in tabla.tipos.items() if t != ARTIFICIAL}
    return eliminadas


def resolver(forma: FormaEstandar, decimales: int) -> dict:
    modelo = forma.modelo

    # ---------------- Fase 1 ----------------
    tabla = crear_tabla(forma, _fila_objetivo_fase1(forma), nombre_z="r₀")
    tabla_sin_canonizar = tabla.serializar()
    operaciones_canonizacion = canonizar(tabla)

    fase1 = {
        "nombre": "Fase 1 — minimizar la suma de artificiales",
        "descripcion": (
            "Se deja de lado la función objetivo original y se minimiza "
            f"r₀ = {' + '.join(forma.artificiales)}. El objetivo de esta fase es "
            "únicamente llegar a una solución factible."
        ),
        "fila_objetivo": {
            "original": f"min r₀ = {' + '.join(forma.artificiales)}",
            "despejada": f"r₀ − {' − '.join(forma.artificiales)} = 0",
            "explicacion": (
                "Igual que con Z, la fila r₀ se escribe despejada e igualada a cero, "
                "así que las artificiales entran con coeficiente −1."
            ),
        },
        "tabla_sin_canonizar": tabla_sin_canonizar,
        "canonizacion": {
            "necesaria": bool(operaciones_canonizacion),
            "operaciones": operaciones_canonizacion,
            "explicacion": (
                "Las artificiales son básicas y deben tener coeficiente 0 en la fila r₀. "
                "Al sumar sus filas, el lado derecho pasa a valer la suma de las "
                "artificiales, que es exactamente el valor actual de r₀."
            ),
        },
        "tabla_inicial": tabla.serializar(),
    }

    estado1, iteraciones1 = ejecutar_simplex(tabla, "min")
    fase1["iteraciones"] = iteraciones1
    fase1["tabla_final"] = tabla.serializar()
    fase1["estado"] = estado1

    r0 = tabla.z_rhs.a
    fase1["r0"] = formatear(r0)
    fase1["factible"] = r0 == 0

    notas = []

    if estado1 != "optimo":
        fase1["conclusion"] = (
            "La Fase 1 no llegó a un óptimo, así que no se puede continuar."
        )
        return {
            "estado": estado1,
            "fases": [fase1],
            "tabla": tabla,
            "optimos_multiples": [],
            "notas": notas,
        }

    if r0 != 0:
        fase1["conclusion"] = (
            f"r₀ = {formatear(r0)} ≠ 0 al terminar la Fase 1: no existe ninguna "
            "combinación que satisfaga todas las restricciones a la vez, así que el "
            "problema es INFACTIBLE y no se pasa a la Fase 2."
        )
        notas.append(fase1["conclusion"])
        return {
            "estado": "infactible",
            "fases": [fase1],
            "tabla": tabla,
            "optimos_multiples": [],
            "notas": notas,
        }

    fase1["conclusion"] = (
        "r₀ = 0: todas las artificiales valieron cero, existe solución factible y "
        "se puede pasar a la Fase 2."
    )

    # ---------------- Transición ----------------
    notas_limpieza, operaciones_limpieza = _limpiar_artificiales_basicas(tabla)
    eliminadas = _quitar_columnas_artificiales(tabla)

    tabla.z = [
        CoefM(-modelo.objetivo[modelo.nombres.index(nombre)])
        if tabla.tipos[nombre] == DECISION else CoefM(0)
        for nombre in tabla.columnas
    ]
    tabla.z_rhs = CoefM(0)
    tabla.nombre_z = "Z"

    tabla_sin_canonizar2 = tabla.serializar()
    operaciones_canonizacion2 = canonizar(tabla)

    fase2 = {
        "nombre": "Fase 2 — optimizar la función objetivo original",
        "descripcion": (
            f"Se eliminan las columnas artificiales ({', '.join(eliminadas)}) y se "
            "recupera la función objetivo original, partiendo de la base que dejó la "
            "Fase 1."
        ),
        "transicion": {
            "columnas_eliminadas": eliminadas,
            "notas": notas_limpieza,
            "operaciones": operaciones_limpieza,
        },
        "fila_objetivo": {
            "original": (
                f"{modelo.tipo} Z = {formatear_expresion(modelo.objetivo, modelo.nombres)}"
            ),
            "despejada": texto_objetivo_despejado(modelo),
            "explicacion": (
                "La fila Z se vuelve a escribir despejada e igualada a cero, con los "
                "coeficientes originales cambiados de signo."
            ),
        },
        "tabla_sin_canonizar": tabla_sin_canonizar2,
        "canonizacion": {
            "necesaria": bool(operaciones_canonizacion2),
            "operaciones": operaciones_canonizacion2,
            "explicacion": (
                "Las básicas que heredó la Fase 1 deben quedar en 0 en la nueva fila Z; "
                "sin este paso el lado derecho no representa el valor real de Z."
            ),
        },
        "tabla_inicial": tabla.serializar(),
    }

    estado2, iteraciones2 = ejecutar_simplex(tabla, modelo.tipo)
    fase2["iteraciones"] = iteraciones2
    fase2["tabla_final"] = tabla.serializar()
    fase2["estado"] = estado2

    return {
        "estado": estado2,
        "fases": [fase1, fase2],
        "tabla": tabla,
        "optimos_multiples": detectar_optimos_multiples(tabla) if estado2 == "optimo" else [],
        "notas": notas + notas_limpieza,
    }


def verificar_factibilidad(forma: FormaEstandar):
    """Corre solo la Fase 1 para saber si existe solución factible.

    La Fase 1 nunca puede quedar no acotada (r₀ es una suma de variables no
    negativas, así que está acotada inferiormente por 0), de modo que siempre da
    un veredicto claro. La usa la Gran M cuando necesita desempatar entre "no
    acotado" e "infactible".
    """
    tabla = crear_tabla(forma, _fila_objetivo_fase1(forma), nombre_z="r₀")
    canonizar(tabla)
    estado, _ = ejecutar_simplex(tabla, "min")
    if estado != "optimo":
        return None, None
    return tabla.z_rhs.a == 0, tabla.z_rhs.a
