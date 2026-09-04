"""Método de la Gran M.

Cuando hay restricciones ≥ o = no existe base identidad de arranque, así que se
agregan variables artificiales y se penalizan en la función objetivo con una
constante positiva "suficientemente grande", M. La penalización hace que
mantener una artificial en la base sea tan caro que el propio algoritmo la
expulsa; si aun así alguna sobrevive con valor distinto de cero, el problema no
tiene solución factible.

La artificial siempre debe empeorar la función objetivo:

    minimizar  →  Z = c·x + M·A   (se suma)     →  fila Z: coeficiente −M
    maximizar  →  Z = c·x − M·A   (se resta)    →  fila Z: coeficiente +M
"""

from backend.services.ProgLineal import dosfases
from backend.services.ProgLineal.comun import CoefM, formatear, formatear_expresion
from backend.services.ProgLineal.estandar import FormaEstandar
from backend.services.ProgLineal.motor import (
    canonizar,
    detectar_optimos_multiples,
    ejecutar_simplex,
)
from backend.services.ProgLineal.salida import (
    artificiales_activas,
    construir_fila_objetivo,
    crear_tabla,
    texto_objetivo_despejado,
)

NOMBRE = "Método de la Gran M"

CUANDO_SE_USA = (
    "Se usa cuando el modelo tiene al menos una restricción ≥ o = (después de dejar "
    "todos los lados derechos no negativos), que es justo cuando el Simplex no "
    "encuentra una base identidad inicial. Frente a las Dos Fases tiene la ventaja de "
    "resolverse en una sola secuencia de tablas, y la desventaja de arrastrar la M "
    "simbólica en la aritmética, que es donde más errores se cometen a mano."
)


def resolver(forma: FormaEstandar, decimales: int) -> dict:
    modelo = forma.modelo

    # La artificial entra a la F.O. empeorándola; al despejar Z el signo se invierte
    signo_en_fo = "+" if modelo.tipo == "min" else "−"
    coeficiente_artificial = CoefM(0, -1) if modelo.tipo == "min" else CoefM(0, 1)

    tabla = crear_tabla(forma, construir_fila_objetivo(forma, coeficiente_artificial))
    tabla_sin_canonizar = tabla.serializar()
    operaciones_canonizacion = canonizar(tabla)

    fase = {
        "nombre": "Gran M",
        "descripcion": (
            f"Cada artificial se penaliza con M en la función objetivo. Como el problema "
            f"es de {'minimización' if modelo.tipo == 'min' else 'maximización'}, "
            f"la penalización se {'suma' if modelo.tipo == 'min' else 'resta'} "
            f"(Z = c·x {signo_en_fo} M·A), de modo que en la fila Z la artificial aparece "
            f"con coeficiente {'−M' if modelo.tipo == 'min' else '+M'}."
        ),
        "fila_objetivo": {
            "original": (
                f"{modelo.tipo} Z = {formatear_expresion(modelo.objetivo, modelo.nombres)}"
                + "".join(f" {signo_en_fo} M{a}" for a in forma.artificiales)
            ),
            "despejada": texto_objetivo_despejado(
                modelo,
                artificiales=forma.artificiales,
                signo_m="−" if modelo.tipo == "min" else "+",
            ),
            "explicacion": (
                "Regla práctica: la artificial siempre empeora la función objetivo. "
                "Si se minimiza se suma, si se maximiza se resta."
            ),
        },
        "tabla_sin_canonizar": tabla_sin_canonizar,
        "canonizacion": {
            "necesaria": bool(operaciones_canonizacion),
            "operaciones": operaciones_canonizacion,
            "explicacion": (
                "Las artificiales son básicas, así que deben tener coeficiente 0 en la "
                "fila Z. Se elimina la M sumando M veces la fila de cada artificial a la "
                "fila Z; el lado derecho pasa a reflejar el valor real del objetivo."
            ),
        },
        "tabla_inicial": tabla.serializar(),
        "nota_comparacion": (
            "Para comparar coeficientes como M−1.5 contra M−2.5 no hace falta darle un "
            "valor a M: como M es arbitrariamente grande, primero se compara el término "
            "en M y solo si empatan se compara el término independiente."
        ),
    }

    estado, iteraciones = ejecutar_simplex(tabla, modelo.tipo)

    fase["iteraciones"] = iteraciones
    fase["tabla_final"] = tabla.serializar()
    fase["estado"] = estado

    notas = []
    pendientes = artificiales_activas(tabla, forma)

    if estado == "no_acotado" and forma.artificiales:
        # Un rayo no acotado en el problema penalizado no distingue por sí solo
        # entre "el modelo original no está acotado" y "el modelo original es
        # infactible". Se desempata con una verificación de factibilidad tipo
        # Fase 1, que siempre da un veredicto claro.
        factible, r0 = dosfases.verificar_factibilidad(forma)
        if factible is False:
            estado = "infactible"
            notas.append(
                f"La Gran M encontró una columna sin coeficientes positivos antes de "
                f"llegar a una solución factible. Verificando aparte la factibilidad "
                f"(minimizando la suma de artificiales) resulta r₀ = {formatear(r0)} ≠ 0, "
                f"así que el modelo es INFACTIBLE, no un caso de solución no acotada."
            )
        elif factible:
            notas.append(
                "Existe solución factible (la suma de artificiales llega a 0), y aun así "
                "la función objetivo puede crecer sin límite: el problema NO ESTÁ ACOTADO."
            )

    if estado == "optimo" and pendientes:
        estado = "infactible"
        detalle = ", ".join(f"{p['variable']} = {p['valor']}" for p in pendientes)
        notas.append(
            f"El Simplex terminó pero quedaron artificiales en la base con valor distinto "
            f"de cero ({detalle}). Eso significa que NO existe solución factible: las "
            f"restricciones del modelo se contradicen entre sí."
        )
    elif estado == "optimo":
        notas.append(
            "Todas las variables artificiales quedaron en 0, así que la solución "
            "encontrada es válida para el modelo original."
        )

    return {
        "estado": estado,
        "fases": [fase],
        "tabla": tabla,
        "optimos_multiples": detectar_optimos_multiples(tabla) if estado == "optimo" else [],
        "artificiales_pendientes": pendientes,
        "notas": notas,
    }
