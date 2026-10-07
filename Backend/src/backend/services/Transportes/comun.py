"""Primitivas compartidas para el modelo de transporte (aritmética exacta)."""

from collections import deque
from fractions import Fraction
from typing import Iterable

Celda = tuple[int, int]


def fraccion(valor) -> Fraction:
    """Convierte el valor JSON decimal sin introducir error binario."""
    return valor if isinstance(valor, Fraction) else Fraction(str(valor))


def validar(oferta, demanda, costos):
    """Valida las dimensiones y devuelve una copia exacta de los datos."""
    o = [fraccion(x) for x in oferta]
    d = [fraccion(x) for x in demanda]
    c = [[fraccion(x) for x in fila] for fila in costos]
    if not o or not d or len(o) > 10 or len(d) > 10:
        raise ValueError("oferta y demanda deben tener entre 1 y 10 valores")
    if len(c) != len(o) or any(len(fila) != len(d) for fila in c):
        raise ValueError("costos debe tener dimensiones m × n")
    if any(x < 0 for x in o + d):
        raise ValueError("oferta y demanda no pueden ser negativas")
    if sum(o) == 0 or sum(d) == 0:
        raise ValueError("la oferta total y la demanda total deben ser mayores que cero")
    return o, d, c


def balancear(oferta, demanda, costos):
    """Balancea agregando al final la fila o columna ficticia necesaria."""
    o, d, c = validar(oferta, demanda, costos)
    total_o, total_d = sum(o), sum(d)
    ficticio = None
    if total_o > total_d:
        cantidad = total_o - total_d
        d.append(cantidad)
        for fila in c:
            fila.append(Fraction(0))
        ficticio = {"tipo": "destino", "indice": len(d) - 1, "cantidad": cantidad}
    elif total_d > total_o:
        cantidad = total_d - total_o
        o.append(cantidad)
        c.append([Fraction(0) for _ in d])
        ficticio = {"tipo": "origen", "indice": len(o) - 1, "cantidad": cantidad}
    return {
        "balanceado": ficticio is None,
        "ficticio": ficticio,
        "oferta": o,
        "demanda": d,
        "costos": c,
    }


def costo_total(asignacion, costos) -> Fraction:
    return sum(
        (fraccion(asignacion[i][j]) * fraccion(costos[i][j])
         for i in range(len(asignacion)) for j in range(len(asignacion[i]))),
        Fraction(0),
    )


def completar_base(asignacion, basicas: Iterable[Celda]):
    """Completa una base acíclica a m+n-1; devuelve (base, nuevas_celdas)."""
    m = len(asignacion)
    n = len(asignacion[0]) if m else 0
    base = set(tuple(celda) for celda in basicas)
    limite = m + n - 1
    if len(base) > limite:
        raise ValueError("la solución contiene más celdas básicas que m+n-1")
    agregadas = []

    def raiz(padre, nodo):
        while padre[nodo] != nodo:
            padre[nodo] = padre[padre[nodo]]
            nodo = padre[nodo]
        return nodo

    while len(base) < limite:
        padre = list(range(m + n))
        for i, j in base:
            ri, rj = raiz(padre, i), raiz(padre, m + j)
            if ri == rj:
                raise ValueError("las celdas básicas existentes forman un ciclo")
            padre[ri] = rj
        candidata = next(
            ((i, j) for i in range(m) for j in range(n)
             if (i, j) not in base and raiz(padre, i) != raiz(padre, m + j)),
            None,
        )
        if candidata is None:
            raise ValueError("no se pudo completar la base")
        base.add(candidata)
        agregadas.append(candidata)
    return sorted(base), agregadas


def ciclo_para(celda: Celda, basicas: Iterable[Celda]):
    """Devuelve el ciclo fundamental: entrante + y camino de base alternado."""
    i0, j0 = celda
    base = set(tuple(x) for x in basicas)
    if celda in base:
        raise ValueError("la celda del ciclo debe ser no básica")
    # Grafo bipartito: filas 0..m-1 y columnas m..m+n-1.
    m = max((i for i, _ in base), default=i0) + 1
    n = max((j for _, j in base), default=j0) + 1
    inicio, fin = i0, m + j0
    ady = {k: [] for k in range(m + n)}
    for i, j in base:
        ady[i].append((m + j, (i, j)))
        ady[m + j].append((i, (i, j)))
    cola = deque([inicio])
    anterior = {inicio: None}
    arista_anterior = {}
    while cola and fin not in anterior:
        nodo = cola.popleft()
        for vecino, arista in ady[nodo]:
            if vecino not in anterior:
                anterior[vecino] = nodo
                arista_anterior[vecino] = arista
                cola.append(vecino)
    if fin not in anterior:
        raise ValueError("no existe camino en la base entre los extremos de la celda")
    camino = []
    nodo = fin
    while nodo != inicio:
        camino.append(arista_anterior[nodo])
        nodo = anterior[nodo]
    camino.reverse()
    ciclo = [(celda, "+")]
    ciclo.extend((arista, "-" if indice % 2 == 0 else "+")
                 for indice, arista in enumerate(camino))
    return ciclo


def redondear(valor, decimales: int):
    """Serializa fracciones como número JSON, redondeando solo al final."""
    return round(float(valor), decimales)


def serializar_matriz(matriz, decimales: int):
    return [[redondear(valor, decimales) for valor in fila] for fila in matriz]
