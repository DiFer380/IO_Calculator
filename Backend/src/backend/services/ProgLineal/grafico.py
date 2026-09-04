"""Método gráfico.

Solo aplica con dos variables de decisión, una por eje del plano. El número de
restricciones no importa. El procedimiento es el del curso: graficar cada
restricción como recta, sombrear el semiplano que la cumple, quedarse con la
intersección de todos los semiplanos y el primer cuadrante, hallar los vértices
de esa región y evaluar Z en cada uno.

Los datos que devuelve están pensados para que el frontend dibuje el plano: cada
recta viene ya recortada a la ventana de graficación, la región factible viene
como polígono ordenado y los vértices traen su valor de Z.
"""

from fractions import Fraction
from math import atan2

from backend.services.ProgLineal.comun import (
    Modelo,
    OPERADORES,
    a_decimal,
    formatear,
    formatear_expresion,
    formatear_restriccion,
)

NOMBRE = "Método gráfico"

CUANDO_SE_USA = (
    "Se usa únicamente con dos variables de decisión, porque cada variable ocupa un eje "
    "del plano cartesiano. La cantidad de restricciones es libre. Con tres variables "
    "haría falta espacio tridimensional y con más ya no se puede dibujar, así que a "
    "partir de ahí se usa Simplex. Su ventaja es que los casos especiales —óptimos "
    "múltiples, región no acotada, infactibilidad— se reconocen a simple vista, y sirve "
    "de verificación para los métodos algebraicos."
)

MARGEN = Fraction(6, 5)      # 20% de aire alrededor de lo que hay que mostrar
VENTANA_MINIMA = Fraction(10)


# --------------------------------------------------------------------------
# Geometría con fracciones exactas
# --------------------------------------------------------------------------

def _interseccion(recta_a, recta_b):
    """Punto donde se cruzan a1x + b1y = c1 y a2x + b2y = c2, o None si son paralelas."""
    a1, b1, c1 = recta_a
    a2, b2, c2 = recta_b
    determinante = a1 * b2 - a2 * b1
    if determinante == 0:
        return None
    x = (c1 * b2 - c2 * b1) / determinante
    y = (a1 * c2 - a2 * c1) / determinante
    return (x, y)


def _cumple(restriccion, punto):
    izquierda = restriccion.coeficientes[0] * punto[0] + restriccion.coeficientes[1] * punto[1]
    if restriccion.operador == "<=":
        return izquierda <= restriccion.rhs
    if restriccion.operador == ">=":
        return izquierda >= restriccion.rhs
    return izquierda == restriccion.rhs


def _etiqueta_punto(punto):
    return f"({formatear(punto[0])}, {formatear(punto[1])})"


def _recortar(recta, x_max, y_max):
    """Recorta la recta al rectángulo [0,x_max]×[0,y_max] para poder dibujarla."""
    a, b, c = (float(v) for v in recta)
    xf, yf = float(x_max), float(y_max)
    candidatos = []
    if b != 0:
        for x in (0.0, xf):
            candidatos.append((x, (c - a * x) / b))
    if a != 0:
        for y in (0.0, yf):
            candidatos.append(((c - b * y) / a, y))

    tolerancia = 1e-9
    dentro = [
        (x, y) for x, y in candidatos
        if -tolerancia <= x <= xf + tolerancia and -tolerancia <= y <= yf + tolerancia
    ]
    unicos = []
    for punto in dentro:
        if not any(abs(punto[0] - u[0]) < 1e-9 and abs(punto[1] - u[1]) < 1e-9 for u in unicos):
            unicos.append(punto)
    if len(unicos) < 2:
        return None
    mejor = max(
        ((p, q) for i, p in enumerate(unicos) for q in unicos[i + 1:]),
        key=lambda par: (par[0][0] - par[1][0]) ** 2 + (par[0][1] - par[1][1]) ** 2,
    )
    return [
        [round(mejor[0][0], 6), round(mejor[0][1], 6)],
        [round(mejor[1][0], 6), round(mejor[1][1], 6)],
    ]


def _direcciones_candidatas(modelo: Modelo):
    """Rayos extremos posibles del cono de recesión, en el primer cuadrante.

    En dos dimensiones un rayo extremo del cono {d ≥ 0 : A d ≤/≥/= 0} queda
    determinado por una sola restricción activa: o es un eje, o va a lo largo de
    la frontera de alguna restricción.
    """
    direcciones = [(Fraction(1), Fraction(0)), (Fraction(0), Fraction(1))]
    for restriccion in modelo.restricciones:
        a, b = restriccion.coeficientes
        for direccion in ((b, -a), (-b, a)):
            if direccion[0] == 0 and direccion[1] == 0:
                continue
            direcciones.append((Fraction(direccion[0]), Fraction(direccion[1])))
    return [d for d in direcciones if d[0] >= 0 and d[1] >= 0 and (d[0] or d[1])]


def _es_direccion_de_recesion(modelo: Modelo, direccion):
    for restriccion in modelo.restricciones:
        producto = (
            restriccion.coeficientes[0] * direccion[0]
            + restriccion.coeficientes[1] * direccion[1]
        )
        if restriccion.operador == "<=" and producto > 0:
            return False
        if restriccion.operador == ">=" and producto < 0:
            return False
        if restriccion.operador == "=" and producto != 0:
            return False
    return True


# --------------------------------------------------------------------------
# Resolución
# --------------------------------------------------------------------------

def resolver(modelo: Modelo, decimales: int) -> dict:
    if len(modelo.nombres) != 2:
        raise ValueError(
            "El método gráfico solo aplica a modelos de exactamente 2 variables de "
            f"decisión; este tiene {len(modelo.nombres)}. Usa Simplex, Gran M o Dos Fases."
        )

    nombre_x, nombre_y = modelo.nombres
    rectas = []
    for indice, restriccion in enumerate(modelo.restricciones, start=1):
        rectas.append({
            "id": f"R{indice}",
            "recta": (
                restriccion.coeficientes[0],
                restriccion.coeficientes[1],
                restriccion.rhs,
            ),
            "restriccion": restriccion,
        })

    eje_y = {"id": f"{nombre_x} = 0", "recta": (Fraction(1), Fraction(0), Fraction(0))}
    eje_x = {"id": f"{nombre_y} = 0", "recta": (Fraction(0), Fraction(1), Fraction(0))}
    todas = rectas + [eje_y, eje_x]

    # ---- Análisis restricción por restricción ----
    detalle_restricciones = []
    cortes_x = []
    cortes_y = []
    for entrada in rectas:
        restriccion = entrada["restriccion"]
        a, b = restriccion.coeficientes
        rhs = restriccion.rhs

        corte_x = None
        if a != 0:
            corte_x = (rhs / a, Fraction(0))
        corte_y = None
        if b != 0:
            corte_y = (Fraction(0), rhs / b)

        if corte_x:
            cortes_x.append(corte_x[0])
        if corte_y:
            cortes_y.append(corte_y[1])

        cumple_origen = _cumple(restriccion, (Fraction(0), Fraction(0)))
        detalle_restricciones.append({
            "id": entrada["id"],
            "etiqueta": formatear_restriccion(restriccion, modelo.nombres),
            "ecuacion_recta": (
                f"{formatear_expresion(restriccion.coeficientes, modelo.nombres)} "
                f"= {formatear(rhs)}"
            ),
            "operador": restriccion.operador,
            "corte_eje_x": {
                "texto": _etiqueta_punto(corte_x),
                "punto": [float(corte_x[0]), 0.0],
            } if corte_x else None,
            "corte_eje_y": {
                "texto": _etiqueta_punto(corte_y),
                "punto": [0.0, float(corte_y[1])],
            } if corte_y else None,
            "prueba_origen": {
                "cumple": cumple_origen,
                "explicacion": (
                    f"En el origen (0, 0): 0 {OPERADORES[restriccion.operador]} "
                    f"{formatear(rhs)} "
                    + ("se cumple, así que se sombrea el semiplano que contiene al origen."
                       if cumple_origen else
                       "no se cumple, así que se sombrea el semiplano del lado contrario.")
                ),
            },
        })

    # ---- Puntos candidatos: todas las intersecciones por pares ----
    candidatos = []
    vistos = set()
    for i in range(len(todas)):
        for j in range(i + 1, len(todas)):
            punto = _interseccion(todas[i]["recta"], todas[j]["recta"])
            if punto is None:
                continue
            origen = f"{todas[i]['id']} ∩ {todas[j]['id']}"
            clave = (punto[0], punto[1])
            fallas = []
            if punto[0] < 0:
                fallas.append(f"{nombre_x} = {formatear(punto[0])} < 0 (no negatividad)")
            if punto[1] < 0:
                fallas.append(f"{nombre_y} = {formatear(punto[1])} < 0 (no negatividad)")
            for entrada in rectas:
                if not _cumple(entrada["restriccion"], punto):
                    fallas.append(
                        f"{entrada['id']}: "
                        f"{formatear(entrada['restriccion'].coeficientes[0] * punto[0] + entrada['restriccion'].coeficientes[1] * punto[1])} "
                        f"{OPERADORES[entrada['restriccion'].operador]} "
                        f"{formatear(entrada['restriccion'].rhs)} no se cumple"
                    )
            registro = {
                "punto": _etiqueta_punto(punto),
                "x": formatear(punto[0]),
                "y": formatear(punto[1]),
                "origen": origen,
                "factible": not fallas,
                "fallas": fallas,
            }
            if clave in vistos:
                # Mismo punto por otro par de rectas: se anota el origen y no se duplica
                for previo in candidatos:
                    if previo["x"] == registro["x"] and previo["y"] == registro["y"]:
                        previo["origen"] += f"; {origen}"
                        break
                continue
            vistos.add(clave)
            candidatos.append(registro)

    factibles = [c for c in candidatos if c["factible"]]

    # ---- Ventana de graficación y recorte de las rectas ----
    valores_x = cortes_x + [Fraction(c["x"]) for c in factibles]
    valores_y = cortes_y + [Fraction(c["y"]) for c in factibles]
    x_max = max([v for v in valores_x if v > 0] + [VENTANA_MINIMA]) * MARGEN
    y_max = max([v for v in valores_y if v > 0] + [VENTANA_MINIMA]) * MARGEN
    ventana = {"x_max": round(float(x_max), 4), "y_max": round(float(y_max), 4)}

    for entrada, detalle in zip(rectas, detalle_restricciones):
        detalle["segmento"] = _recortar(entrada["recta"], x_max, y_max)

    if not factibles:
        return {
            "aplica": True,
            "estado": "infactible",
            "variables": modelo.nombres,
            "restricciones": detalle_restricciones,
            "candidatos": candidatos,
            "vertices": [],
            "poligono": [],
            "ventana": ventana,
            "optimo": None,
            "multiples_optimos": False,
            "rectas_objetivo": [],
            "conclusion": (
                "Ningún punto cumple todas las restricciones a la vez: no hay región "
                "factible, así que el problema es INFACTIBLE."
            ),
        }

    # ---- Vértices con su valor de Z ----
    vertices = []
    for candidato in factibles:
        x = Fraction(candidato["x"])
        y = Fraction(candidato["y"])
        z = modelo.objetivo[0] * x + modelo.objetivo[1] * y
        vertices.append({
            "punto": candidato["punto"],
            "x": candidato["x"],
            "y": candidato["y"],
            "x_dec": float(x),
            "y_dec": float(y),
            "sustitucion": (
                f"{formatear(modelo.objetivo[0])}({formatear(x)}) + "
                f"{formatear(modelo.objetivo[1])}({formatear(y)})"
            ),
            "z": formatear(z),
            "z_dec": a_decimal(z, decimales),
            "_z": z,
            "optimo": False,
        })

    # Orden antihorario alrededor del centroide, para poder dibujar el polígono
    cx = sum(v["x_dec"] for v in vertices) / len(vertices)
    cy = sum(v["y_dec"] for v in vertices) / len(vertices)
    vertices.sort(key=lambda v: atan2(v["y_dec"] - cy, v["x_dec"] - cx))

    # ---- ¿La región se extiende al infinito en la dirección de mejora? ----
    direccion_no_acotada = None
    for direccion in _direcciones_candidatas(modelo):
        if not _es_direccion_de_recesion(modelo, direccion):
            continue
        variacion = modelo.objetivo[0] * direccion[0] + modelo.objetivo[1] * direccion[1]
        mejora = variacion > 0 if modelo.tipo == "max" else variacion < 0
        if mejora:
            direccion_no_acotada = {
                "direccion": _etiqueta_punto(direccion),
                "variacion_z": formatear(variacion),
                "explicacion": (
                    f"Moviéndose desde cualquier punto factible en la dirección "
                    f"{_etiqueta_punto(direccion)} nunca se sale de la región, y Z "
                    f"{'aumenta' if modelo.tipo == 'max' else 'disminuye'} "
                    f"{formatear(abs(variacion))} por cada unidad recorrida."
                ),
            }
            break

    # ---- Óptimo ----
    if direccion_no_acotada:
        estado = "no_acotado"
        optimo = None
        multiples = False
        conclusion = (
            "La región factible se extiende al infinito justo en la dirección en la que "
            f"Z {'crece' if modelo.tipo == 'max' else 'decrece'}, así que el problema NO "
            "ESTÁ ACOTADO. Casi siempre significa que falta una restricción en el "
            "planteamiento."
        )
    else:
        estado = "optimo"
        mejor = (max if modelo.tipo == "max" else min)(v["_z"] for v in vertices)
        empatados = [v for v in vertices if v["_z"] == mejor]
        for vertice in empatados:
            vertice["optimo"] = True
        optimo = empatados[0]
        multiples = len(empatados) > 1
        conclusion = (
            f"El mejor valor se alcanza en {optimo['punto']} con Z = {optimo['z']}."
            + (
                f" Hay óptimos múltiples: la función objetivo es paralela a una arista de "
                f"la región y todos los puntos del segmento entre "
                f"{' y '.join(v['punto'] for v in empatados)} dan el mismo valor de Z."
                if multiples else ""
            )
        )

    rectas_objetivo = []
    if optimo:
        recta_z = (modelo.objetivo[0], modelo.objetivo[1], optimo["_z"])
        segmento = _recortar(recta_z, x_max, y_max)
        if segmento:
            rectas_objetivo.append({
                "etiqueta": (
                    f"{formatear_expresion(modelo.objetivo, modelo.nombres)} = {optimo['z']}"
                ),
                "z": optimo["z"],
                "segmento": segmento,
                "optima": True,
            })

    for vertice in vertices:
        vertice.pop("_z", None)

    return {
        "aplica": True,
        "estado": estado,
        "variables": modelo.nombres,
        "restricciones": detalle_restricciones,
        "candidatos": candidatos,
        "vertices": vertices,
        "poligono": [[v["x_dec"], v["y_dec"]] for v in vertices] if estado == "optimo" else [],
        "ventana": ventana,
        "optimo": optimo,
        "multiples_optimos": multiples if optimo else False,
        "rectas_objetivo": rectas_objetivo,
        "direccion_no_acotada": direccion_no_acotada,
        "conclusion": conclusion,
    }
