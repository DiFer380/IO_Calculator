from fractions import Fraction

from . import esquina_noroeste, costo_minimo, multiplicadores, vogel, banquillo
from .comun import balancear, completar_base, costo_total

INICIALES = {
    "esquina_noroeste": esquina_noroeste.resolver,
    "costo_minimo": costo_minimo.resolver,
    "vogel": vogel.resolver,
}
OPTIMIZADORES = {"multiplicadores": multiplicadores.resolver, "banquillo": banquillo.resolver}


def _numero(valor, decimales):
    if isinstance(valor, Fraction):
        return round(float(valor), decimales)
    if isinstance(valor, list):
        return [_numero(x, decimales) for x in valor]
    if isinstance(valor, tuple):
        return [_numero(x, decimales) for x in valor]
    if isinstance(valor, dict):
        return {k: _numero(v, decimales) for k, v in valor.items()}
    return valor


def resolver(datos):
    oferta, demanda, costos = datos.oferta, datos.demanda, datos.costos
    balanceo = balancear(oferta, demanda, costos)
    o, d, c = balanceo["oferta"], balanceo["demanda"], balanceo["costos"]
    inicial = INICIALES[datos.metodo_inicial](o, d, c) if datos.metodo_inicial != "esquina_noroeste" else INICIALES[datos.metodo_inicial](o, d)
    asignacion = inicial["asignacion"]
    basicas, degeneradas = completar_base(asignacion, inicial["basicas"])
    for i, j in degeneradas:
        asignacion[i][j] = Fraction(0)
    inicial_costo = costo_total(asignacion, c)
    inicial_salida = {
        "metodo": datos.metodo_inicial,
        "pasos": inicial["pasos"],
        "asignacion": asignacion,
        "basicas": basicas,
        "celdas_degeneradas": degeneradas,
        "costo_total": inicial_costo,
    }

    optimizacion_salida = None
    asignacion_final, base_final = asignacion, basicas
    costo_final = inicial_costo
    advertencias = []
    ficticio = balanceo["ficticio"]
    if ficticio:
        if ficticio["tipo"] == "destino":
            interpretacion = "capacidad ociosa"
        else:
            interpretacion = "demanda insatisfecha"
        advertencias.append(
            f"Se agregó un {ficticio['tipo']} ficticio; el flujo asignado representa {interpretacion}."
        )
    basicas_cero = [celda for celda in basicas if asignacion[celda[0]][celda[1]] == 0]
    if basicas_cero:
        advertencias.append(f"La base contiene celdas degeneradas con valor 0: {basicas_cero}.")

    if datos.metodo_optimizacion is not None:
        optimizacion_salida, asignacion_final, base_final = OPTIMIZADORES[
            datos.metodo_optimizacion
        ](asignacion, basicas, c)
        costo_final = costo_total(asignacion_final, c)
        if any(iteracion.get("theta") == 0 for iteracion in optimizacion_salida["iteraciones"]):
            advertencias.append("Ocurrió una iteración degenerada con θ = 0.")
        if optimizacion_salida["soluciones_multiples"]:
            advertencias.append(
                "Existen soluciones óptimas alternativas en las celdas "
                f"{optimizacion_salida['celdas_alternativas']}."
            )

    filas_etiqueta = list(datos.etiquetas_origenes or [f"Origen {i + 1}" for i in range(len(oferta))])
    columnas_etiqueta = list(datos.etiquetas_destinos or [f"Destino {j + 1}" for j in range(len(demanda))])
    if ficticio:
        if ficticio["tipo"] == "origen":
            filas_etiqueta.append("Ficticio")
        else:
            columnas_etiqueta.append("Ficticio")

    envios = [
        {"origen": i, "destino": j, "cantidad": asignacion_final[i][j],
         "costo_unitario": c[i][j], "subtotal": asignacion_final[i][j] * c[i][j]}
        for i in range(len(o)) for j in range(len(d)) if asignacion_final[i][j] > 0
    ]
    resultado = {
        "etiquetas": {"origenes": filas_etiqueta, "destinos": columnas_etiqueta},
        "balanceo": balanceo,
        "inicial": inicial_salida,
        "optimizacion": optimizacion_salida,
        "solucion_final": {
            "asignacion": asignacion_final, "basicas": base_final,
            "costo_total": costo_final, "envios": envios,
        },
        "comparacion": {
            "costo_inicial": inicial_costo, "costo_final": costo_final,
            "mejora": inicial_costo - costo_final,
        },
        "advertencias": advertencias,
    }
    return _numero(resultado, datos.decimales)
