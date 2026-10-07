from fractions import Fraction

from .comun import costo_total, ciclo_para


def potenciales(costos, basicas):
    m, n = len(costos), len(costos[0])
    u, v = [None] * m, [None] * n
    u[0] = Fraction(0)
    pendientes = True
    while pendientes:
        anteriores = (u.copy(), v.copy())
        for i, j in basicas:
            if u[i] is not None and v[j] is None:
                v[j] = costos[i][j] - u[i]
            elif v[j] is not None and u[i] is None:
                u[i] = costos[i][j] - v[j]
        if all(x is not None for x in u + v):
            break
        if anteriores == (u, v):
            raise ValueError("la base no conecta todas las filas y columnas")
    return u, v


def optimizar(asignacion, basicas, costos, metodo="multiplicadores"):
    x = [[Fraction(valor) for valor in fila] for fila in asignacion]
    base = set(tuple(celda) for celda in basicas)
    m, n = len(x), len(x[0])
    max_iteraciones = 100 + 10 * m * n
    iteraciones = []

    for numero in range(1, max_iteraciones + 2):
        u, v = potenciales(costos, base)
        evaluaciones = []
        reducidos = [[None for _ in range(n)] for _ in range(m)]
        for i in range(m):
            for j in range(n):
                if (i, j) in base:
                    continue
                delta = costos[i][j] - u[i] - v[j]
                reducidos[i][j] = delta
                ciclo = ciclo_para((i, j), base)
                indice = sum((costos[a][b] if signo == "+" else -costos[a][b]
                              for (a, b), signo in ciclo), Fraction(0))
                if indice != delta:
                    raise AssertionError(f"Índice Stepping Stone {indice} distinto de Δ {delta} en {(i, j)}")
                evaluaciones.append({
                    "celda": [i, j],
                    "ciclo": [{"celda": [a, b], "signo": signo} for (a, b), signo in ciclo],
                    "indice": indice,
                })

        entrantes = [(valor, i, j) for i, fila in enumerate(reducidos)
                     for j, valor in enumerate(fila) if valor is not None and valor < 0]
        entrantes.sort(key=lambda e: (e[0], e[1], e[2]))
        costo_actual = costo_total(x, costos)
        es_optima = not entrantes
        registro = {
            "n": numero, "asignacion": [fila.copy() for fila in x],
            "basicas": sorted(base), "costo_total": costo_actual,
            "es_optima": es_optima, "u": u, "v": v,
            "costos_reducidos": reducidos,
        }
        if metodo == "banquillo":
            registro["evaluaciones"] = evaluaciones
        if es_optima:
            alternativas = [[i, j] for i in range(m) for j in range(n)
                            if (i, j) not in base and reducidos[i][j] == 0]
            iteraciones.append(registro)
            return {
                "metodo": metodo, "iteraciones": iteraciones, "optima": True,
                "soluciones_multiples": bool(alternativas),
                "celdas_alternativas": alternativas,
            }, x, sorted(base)
        if numero > max_iteraciones:
            raise RuntimeError("El método de transporte excedió el límite de iteraciones sin converger.")

        _, ei, ej = entrantes[0]
        celda_entrante = (ei, ej)
        ciclo = ciclo_para(celda_entrante, base)
        negativas = [(celda, x[celda[0]][celda[1]]) for celda, signo in ciclo if signo == "-"]
        theta = min(valor for _, valor in negativas)
        saliente = min(celda for celda, valor in negativas if valor == theta)
        for (i, j), signo in ciclo:
            x[i][j] += theta if signo == "+" else -theta
        base.add(celda_entrante)
        base.remove(saliente)
        costo_siguiente = costo_total(x, costos)
        if costo_siguiente != costo_actual + theta * reducidos[ei][ej]:
            raise AssertionError("El costo del pivote no coincide con θ·Δ")
        registro.update({
            "celda_entrante": [ei, ej],
            "ciclo": [{"celda": [i, j], "signo": signo} for (i, j), signo in ciclo],
            "theta": theta, "celda_saliente": list(saliente),
            "costo_siguiente": costo_siguiente,
        })
        iteraciones.append(registro)
    raise RuntimeError("El método de transporte excedió el límite de iteraciones sin converger.")
