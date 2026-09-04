"""Punto de entrada del módulo: elige el método, lo ejecuta y arma la respuesta."""

from fractions import Fraction

from backend.services.ProgLineal import dosfases, grafico, granm, simplex
from backend.services.ProgLineal.comun import (
    Modelo,
    a_decimal,
    construir_modelo,
    formatear,
    formatear_expresion,
    formatear_restriccion,
    normalizar_lados_derechos,
)
from backend.services.ProgLineal.estandar import (
    DECISION,
    ETIQUETA_TIPO,
    EXCESO,
    HOLGURA,
    construir_forma_estandar,
    requiere_artificiales,
)
from backend.services.ProgLineal.salida import comprobar, leer_solucion, valor_objetivo

METODOS = {
    "grafico": grafico,
    "simplex": simplex,
    "granm": granm,
    "dosfases": dosfases,
}

ESTADO_TEXTO = {
    "optimo": "Solución óptima encontrada",
    "no_acotado": "El problema no está acotado",
    "infactible": "El problema no tiene solución factible",
    "ciclado": "El algoritmo no convergió (posible ciclado por degeneración)",
}


def analizar(modelo: Modelo) -> dict:
    """Determina qué métodos aplican al modelo ya normalizado."""
    n = len(modelo.nombres)
    con_artificiales = requiere_artificiales(modelo)
    tipos = sorted({r.operador for r in modelo.restricciones})

    aplicables = []

    aplicables.append({
        "clave": "grafico",
        "nombre": grafico.NOMBRE,
        "aplica": n == 2,
        "motivo": (
            "El modelo tiene exactamente 2 variables, así que se puede graficar en el plano."
            if n == 2 else
            f"Requiere exactamente 2 variables de decisión y el modelo tiene {n}."
        ),
    })
    aplicables.append({
        "clave": "simplex",
        "nombre": simplex.NOMBRE,
        "aplica": not con_artificiales,
        "motivo": (
            "Todas las restricciones son ≤ con lado derecho no negativo: las holguras "
            "forman la base identidad inicial."
            if not con_artificiales else
            "Hay restricciones ≥ o =, así que no existe base identidad inicial y el "
            "Simplex puro no puede arrancar."
        ),
    })
    for clave, modulo in (("granm", granm), ("dosfases", dosfases)):
        aplicables.append({
            "clave": clave,
            "nombre": modulo.NOMBRE,
            "aplica": con_artificiales,
            "motivo": (
                "Hay restricciones ≥ o =, que necesitan variables artificiales."
                if con_artificiales else
                "No hay restricciones ≥ ni =, así que no hacen falta variables "
                "artificiales: con Simplex es suficiente."
            ),
        })

    recomendado = "granm" if con_artificiales else "simplex"

    return {
        "num_variables": n,
        "num_restricciones": len(modelo.restricciones),
        "tipos_restriccion": tipos,
        "requiere_artificiales": con_artificiales,
        "recomendado": recomendado,
        "metodos": aplicables,
        "explicacion": (
            "Al menos una restricción es ≥ o =, así que hacen falta variables "
            "artificiales: elige entre Gran M y Dos Fases."
            if con_artificiales else
            "Todas las restricciones son ≤ con lado derecho no negativo, así que el "
            "Simplex estándar es suficiente; la Gran M y las Dos Fases no aportan nada aquí."
        ),
    }


def _validar_eleccion(metodo: str, analisis: dict):
    if metodo == "auto":
        return analisis["recomendado"]
    disponible = {m["clave"]: m for m in analisis["metodos"]}
    if metodo not in disponible:
        raise ValueError(f"Método desconocido: {metodo}.")
    if not disponible[metodo]["aplica"]:
        raise ValueError(
            f"{disponible[metodo]['nombre']} no aplica a este modelo. "
            f"{disponible[metodo]['motivo']}"
        )
    return metodo


def _auxiliares_desde_punto(forma, valores, decimales):
    """Holguras y excesos evaluadas en un punto, para el método gráfico."""
    auxiliares = []
    for detalle, restriccion in zip(forma.detalle, forma.modelo.restricciones):
        izquierda = sum(c * v for c, v in zip(restriccion.coeficientes, valores))
        for agregada in detalle["agregadas"]:
            if agregada["tipo"] == HOLGURA:
                valor = restriccion.rhs - izquierda
            elif agregada["tipo"] == EXCESO:
                valor = izquierda - restriccion.rhs
            else:
                continue
            auxiliares.append({
                "variable": agregada["variable"],
                "tipo": agregada["tipo"],
                "tipo_texto": ETIQUETA_TIPO[agregada["tipo"]],
                "valor": formatear(valor),
                "decimal": a_decimal(valor, decimales),
                "basica": valor != 0,
                "interpretacion": (
                    "La restricción quedó activa: el recurso se agotó por completo."
                    if agregada["tipo"] == HOLGURA and valor == 0 else
                    f"Sobraron {formatear(valor)} unidades del recurso."
                    if agregada["tipo"] == HOLGURA else
                    "El mínimo se cumple justo con igualdad."
                    if valor == 0 else
                    f"El mínimo exigido se sobrepasa en {formatear(valor)} unidades."
                ),
            })
    return auxiliares


def resolver(datos) -> dict:
    modelo_original = construir_modelo(
        datos.tipo, datos.objetivo, [r.model_dump() for r in datos.restricciones],
        datos.nombres_variables,
    )
    if not modelo_original.objetivo:
        raise ValueError("La función objetivo necesita al menos una variable.")
    if not modelo_original.restricciones:
        raise ValueError("El modelo necesita al menos una restricción.")

    decimales = datos.decimales
    modelo, pasos_normalizacion = normalizar_lados_derechos(modelo_original)
    analisis = analizar(modelo)
    metodo = _validar_eleccion(datos.metodo, analisis)

    forma = construir_forma_estandar(modelo)

    bloque_modelo = {
        "tipo": modelo.tipo,
        "variables": modelo.nombres,
        "objetivo": (
            f"{'max' if modelo.tipo == 'max' else 'min'} Z = "
            f"{formatear_expresion(modelo_original.objetivo, modelo_original.nombres)}"
        ),
        "restricciones": [
            formatear_restriccion(r, modelo_original.nombres)
            for r in modelo_original.restricciones
        ],
        "no_negatividad": f"{', '.join(modelo.nombres)} ≥ 0",
    }

    bloque_estandar = {
        "explicacion": (
            "≤ suma una holgura; ≥ resta una de exceso y suma una artificial; "
            "= suma una artificial. El lado derecho debe quedar siempre no negativo."
        ),
        "restricciones": forma.detalle,
        "columnas": [
            {"variable": c, "tipo": forma.tipos[c], "tipo_texto": ETIQUETA_TIPO[forma.tipos[c]]}
            for c in forma.columnas
        ],
        "basicas_iniciales": list(forma.basicas),
        "artificiales": list(forma.artificiales),
    }

    respuesta = {
        "metodo": metodo,
        "metodo_nombre": METODOS[metodo].NOMBRE,
        "cuando_se_usa": METODOS[metodo].CUANDO_SE_USA,
        "seleccion": {
            "solicitado": datos.metodo,
            "usado": metodo,
            "automatico": datos.metodo == "auto",
            **analisis,
        },
        "modelo": bloque_modelo,
        "normalizacion": pasos_normalizacion,
        "forma_estandar": bloque_estandar,
        "grafico": None,
        "fases": [],
        "notas": [],
    }

    if metodo == "grafico":
        detalle = grafico.resolver(modelo, decimales)
        respuesta["grafico"] = detalle
        respuesta["estado"] = detalle["estado"]
        respuesta["conclusion"] = detalle["conclusion"]

        if detalle["estado"] == "optimo":
            optimo = detalle["optimo"]
            valores = [Fraction(optimo["x"]), Fraction(optimo["y"])]
            variables = [
                {
                    "variable": nombre,
                    "valor": formatear(valor),
                    "decimal": a_decimal(valor, decimales),
                    "basica": valor != 0,
                }
                for nombre, valor in zip(modelo.nombres, valores)
            ]
            auxiliares = _auxiliares_desde_punto(forma, valores, decimales)
            respuesta["optimos_multiples"] = (
                [v["punto"] for v in detalle["vertices"] if v["optimo"]]
                if detalle["multiples_optimos"] else []
            )
        else:
            variables, auxiliares = [], []
            respuesta["optimos_multiples"] = []
    else:
        resultado = METODOS[metodo].resolver(forma, decimales)
        respuesta["fases"] = resultado["fases"]
        respuesta["estado"] = resultado["estado"]
        respuesta["notas"] = resultado["notas"]
        respuesta["optimos_multiples"] = resultado["optimos_multiples"]

        if resultado["estado"] == "optimo":
            variables, auxiliares = leer_solucion(resultado["tabla"], forma, decimales)
        else:
            variables, auxiliares = [], []
        respuesta["conclusion"] = _conclusion_algebraica(resultado, metodo)

    respuesta["solucion"] = _bloque_solucion(
        modelo_original, variables, auxiliares, respuesta["estado"], decimales,
        respuesta.get("optimos_multiples") or [],
    )
    respuesta["comprobacion"] = (
        comprobar(modelo_original, variables, decimales)
        if respuesta["estado"] == "optimo" else None
    )
    respuesta["resumen"] = _resumen(respuesta, modelo_original)
    return respuesta


def _conclusion_algebraica(resultado, metodo):
    estado = resultado["estado"]
    if estado == "optimo":
        texto = "Se alcanzó el criterio de paro: la tabla final es óptima."
        if resultado["optimos_multiples"]:
            variables = ", ".join(resultado["optimos_multiples"])
            texto += (
                f" Además hay óptimos múltiples: {variables} es no básica pero tiene "
                "coeficiente 0 en la fila Z, así que existe otro vértice con el mismo "
                "valor de Z."
            )
        return texto
    if estado == "no_acotado":
        return (
            "La columna de la variable entrante no tiene ningún coeficiente positivo, "
            "así que no hay razón que limite su crecimiento: el problema NO ESTÁ ACOTADO."
        )
    if estado == "infactible":
        return " ".join(resultado["notas"]) or "El problema no tiene solución factible."
    return (
        "El algoritmo superó el límite de iteraciones sin converger; suele indicar "
        "ciclado por degeneración."
    )


def _bloque_solucion(modelo, variables, auxiliares, estado, decimales, multiples):
    if estado != "optimo":
        return {
            "estado": estado,
            "estado_texto": ESTADO_TEXTO.get(estado, estado),
            "variables": [],
            "auxiliares": [],
            "z": None,
            "z_decimal": None,
            "interpretacion": ESTADO_TEXTO.get(estado, estado),
        }

    total, _ = valor_objetivo(modelo, variables)
    activas = [a["variable"] for a in auxiliares if a["tipo"] == HOLGURA and Fraction(a["valor"]) == 0]
    interpretacion = (
        f"El valor {'máximo' if modelo.tipo == 'max' else 'mínimo'} de Z es "
        f"{formatear(total)}, alcanzado con "
        + ", ".join(f"{v['variable']} = {v['valor']}" for v in variables)
        + "."
    )
    if activas:
        interpretacion += (
            f" Las holguras {', '.join(activas)} valen 0, así que esas restricciones "
            "están activas: son los cuellos de botella del modelo."
        )
    if multiples:
        interpretacion += " El problema tiene óptimos múltiples."

    return {
        "estado": estado,
        "estado_texto": ESTADO_TEXTO[estado],
        "variables": variables,
        "auxiliares": auxiliares,
        "z": formatear(total),
        "z_decimal": a_decimal(total, decimales),
        "tipo": modelo.tipo,
        "interpretacion": interpretacion,
        "optimos_multiples": multiples,
    }


def _resumen(respuesta, modelo):
    filas = [
        {"etiqueta": "Método utilizado", "valor": respuesta["metodo_nombre"]},
        {"etiqueta": "Estado", "valor": respuesta["solucion"]["estado_texto"]},
    ]
    for variable in respuesta["solucion"]["variables"]:
        filas.append({
            "etiqueta": variable["variable"],
            "valor": variable["valor"],
            "decimal": variable["decimal"],
        })
    for auxiliar in respuesta["solucion"]["auxiliares"]:
        filas.append({
            "etiqueta": f"{auxiliar['variable']} ({auxiliar['tipo_texto']})",
            "valor": auxiliar["valor"],
            "decimal": auxiliar["decimal"],
            "secundario": True,
        })
    if respuesta["solucion"]["z"] is not None:
        filas.append({
            "etiqueta": f"Z {'máximo' if modelo.tipo == 'max' else 'mínimo'}",
            "valor": respuesta["solucion"]["z"],
            "decimal": respuesta["solucion"]["z_decimal"],
            "destacado": True,
        })
    return filas
