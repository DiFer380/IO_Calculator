"""Método Simplex estándar.

Aplica cuando todas las restricciones son ≤ con lado derecho no negativo: en ese
caso las holguras ya forman por sí solas la base identidad inicial y no hacen
falta variables artificiales.
"""

from backend.services.ProgLineal.comun import formatear_expresion
from backend.services.ProgLineal.estandar import FormaEstandar
from backend.services.ProgLineal.motor import (
    canonizar,
    detectar_optimos_multiples,
    ejecutar_simplex,
)
from backend.services.ProgLineal.salida import (
    construir_fila_objetivo,
    crear_tabla,
    texto_objetivo_despejado,
)

NOMBRE = "Método Simplex"

CUANDO_SE_USA = (
    "Se usa cuando hay tres o más variables (o simplemente cuando se quiere un "
    "procedimiento algebraico en lugar del gráfico) y todas las restricciones son ≤ "
    "con el lado derecho no negativo. Bajo esas condiciones las variables de holgura "
    "forman la base identidad inicial y el algoritmo puede arrancar desde el origen. "
    "Si aparece una restricción ≥ o =, el Simplex puro ya no tiene solución básica "
    "factible de arranque y hay que recurrir a la Gran M o a las Dos Fases."
)


def resolver(forma: FormaEstandar, decimales: int) -> dict:
    modelo = forma.modelo
    tabla = crear_tabla(forma, construir_fila_objetivo(forma))

    operaciones_canonizacion = canonizar(tabla)

    fase = {
        "nombre": "Simplex",
        "descripcion": (
            "Las holguras son las variables básicas iniciales, así que la fila Z ya "
            "está canonizada y se puede iterar directamente."
        ),
        "fila_objetivo": {
            "original": (
                f"{'max' if modelo.tipo == 'max' else 'min'} Z = "
                f"{formatear_expresion(modelo.objetivo, modelo.nombres)}"
            ),
            "despejada": texto_objetivo_despejado(modelo),
            "explicacion": (
                "La función objetivo se despeja e iguala a cero, así que la fila Z "
                "guarda los coeficientes con el signo cambiado (−cⱼ)."
            ),
        },
        "canonizacion": {
            "necesaria": bool(operaciones_canonizacion),
            "operaciones": operaciones_canonizacion,
            "explicacion": (
                "No hace falta canonizar: las holguras tienen coeficiente 0 en la fila Z."
                if not operaciones_canonizacion else
                "Se dejan en cero los coeficientes de las variables básicas en la fila Z."
            ),
        },
        "tabla_inicial": tabla.serializar(),
    }

    estado, iteraciones = ejecutar_simplex(tabla, modelo.tipo)

    fase["iteraciones"] = iteraciones
    fase["tabla_final"] = tabla.serializar()
    fase["estado"] = estado

    return {
        "estado": estado,
        "fases": [fase],
        "tabla": tabla,
        "optimos_multiples": detectar_optimos_multiples(tabla) if estado == "optimo" else [],
        "notas": [],
    }
