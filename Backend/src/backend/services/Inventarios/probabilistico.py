import math
from statistics import NormalDist

from .comun import con_dias, FACTOR_ANUAL, fmt, lead_time, paso, paso_latex, redondear


def resolver(req):
    dec = req.decimales
    D, sigma, T = req.D, req.sigma, req.T
    pasos, resultados, tabla = [], {}, None
    f = lambda x: fmt(x, dec)

    # σ y D̄ desde los consumos históricos, con la tabla de la presentación.
    if req.consumos:
        xs, n = req.consumos, len(req.consumos)
        D = sum(xs) / n
        pasos.append(paso_latex("Demanda promedio por período", "D̄ = ΣD/n", f"{f(sum(xs))}/{n}", D, dec,
                                r"\bar{D} = \dfrac{\sum D}{n}", rf"\bar{{D}} = \dfrac{{{f(sum(xs))}}}{{{n}}}"))
        cuadrados = [(x - D) ** 2 for x in xs]
        tabla = [{"Período": i, "Consumo": x, "D̄": D, "(D − D̄)²": c} for i, (x, c) in enumerate(zip(xs, cuadrados), 1)]
        tabla.append({"Período": "Suma", "Consumo": sum(xs), "D̄": "", "(D − D̄)²": sum(cuadrados)})
        sigma = math.sqrt(sum(cuadrados) / (n - 1))
        pasos.append(paso_latex("Desviación estándar", "σ = √[Σ(D − D̄)²/(n − 1)]",
                                f"√[{f(sum(cuadrados))}/({n} − 1)]", sigma, dec,
                                r"\sigma = \sqrt{\dfrac{\sum (D - \bar{D})^2}{n - 1}}",
                                rf"\sigma = \sqrt{{\dfrac{{{f(sum(cuadrados))}}}{{{n} - 1}}}}"))
        if req.L is not None:
            T = T or 1  # σ quedó medida en el mismo período que D
        resultados["D"], resultados["sigma"] = D, sigma

    # Con históricos se escribe como la inga en Manríquez (Qo, β, P.R.); sin ellos, como su ejemplo de µ (Q, B, R).
    q, b, b_tex, r, r_tex = ("Qo", "β", r"\beta", "P.R.", "P.R.") if req.consumos else ("Q", "B", "B", "R", "R")
    Q0 = req.Q0
    if Q0 is None and req.C2 is not None and req.C3 is not None:
        Q0 = math.sqrt(2 * req.C2 * D / req.C3)
        pasos.append(paso("Cantidad de pedido", f"{q} = √(2·Co·D/Cm)", f"√(2·{f(req.C2)}·{f(D)}/{f(req.C3)})", Q0, dec))
        resultados["Q"] = Q0

    ns = req.nivel_servicio
    if Q0 is not None:
        unidad = req.unidad_tiempo or "anio"
        d_anual = D * FACTOR_ANUAL[unidad]
        if unidad != "anio":
            pasos.append(paso("Demanda anual", f"D anual = D·{FACTOR_ANUAL[unidad]}", f"{f(D)}·{FACTOR_ANUAL[unidad]}", d_anual, dec))
        N = d_anual / Q0
        F = (1 - ns) * N
        pasos.extend([
            paso("Número de pedidos anuales", f"N = D/{q}", f"{f(d_anual)}/{f(Q0)}", N, dec),
            paso("Faltantes de pedidos anuales", "F = (% de faltantes)·N", f"({f((1 - ns) * 100)}%)·{f(N)}", F, dec),
            paso_latex("Nivel de servicio", "n.s. = (N − F)/N·100%", f"({f(N)} − {f(F)})/{f(N)}·100%", ns * 100, dec,
                       r"n.s. = \dfrac{N - F}{N} \times 100\%", rf"n.s. = \dfrac{{{f(N)} - {f(F)}}}{{{f(N)}}} \times 100\%"),
        ])
        resultados["N"] = N

    if req.Z is not None:
        z = req.Z
        pasos.append(paso(f"Valor Z de la tabla normal para n.s. = {f(ns * 100)}%", "Z = valor de tabla", "Z", z, dec))
    else:
        # Como en la tabla: primer Z con 2 decimales cuya área alcanza el n.s. (80% → 0.85, 95% → 1.65).
        z = math.ceil(round(NormalDist().inv_cdf(ns) * 100, 6)) / 100
        pasos.append(paso(f"Valor Z de la tabla normal para n.s. = {f(ns * 100)}%", "Φ(Z) ≥ n.s.", f"Φ(Z) ≥ {f(ns)} → Z", z, dec))
    resultados["Z"] = z

    L = lead_time(req, pasos, dec) if req.L is not None else None
    if T is not None:
        stock = sigma * z * math.sqrt(L / T)
        pasos.append(paso_latex(f"Inventario de seguridad {'I.S. (β)' if req.consumos else 'B'}", f"{b} = σ·Z·√(L/T)",
                                f"({f(sigma)})({f(z)})√({f(L)}/{f(T)})", stock, dec,
                                rf"{b_tex} = \sigma Z \sqrt{{L/T}}", rf"{b_tex} = ({f(sigma)})({f(z)})\sqrt{{{f(L)}/{f(T)}}}"))
    else:
        stock = z * sigma
        pasos.append(paso("Inventario de seguridad B", "B = Z·σ", f"({f(z)})({f(sigma)})", stock, dec))
    resultados["IS"] = stock

    if L is not None:
        resultados["L"] = L
    if req.mu is not None:
        pr = req.mu + stock
        pasos.append(paso_latex("Punto de reorden", f"{r} = μ + {b}", f"{f(req.mu)} + {f(stock)}", pr, dec,
                                rf"{r_tex} = \mu + {b_tex}", rf"{r_tex} = {f(req.mu)} + {f(stock)}"))
    else:
        pr = D * L + stock
        pasos.append(paso_latex("Punto de reorden", f"{r} = D(L) + {b}", f"({f(D)})({f(L)}) + {f(stock)}", pr, dec,
                                rf"{r_tex} = D(L) + {b_tex}", rf"{r_tex} = ({f(D)})({f(L)}) + {f(stock)}"))
    resultados["PR"] = pr

    if req.C3 is not None:
        resultados["costo_IS"] = req.C3 * stock
        pasos.append(paso(f"Costo de mantener {b}", f"Cm·{b}", f"({f(req.C3)})({f(stock)})", resultados["costo_IS"], dec))

    if Q0 is not None:
        resultados["Ip"] = Q0 / 2 + stock
        resultados["Imax"] = Q0 + stock
        resultados["t"] = Q0 / D
        pasos.extend([
            paso("Inventario promedio", f"Ip = {q}/2 + {b}", f"{f(Q0)}/2 + {f(stock)}", resultados["Ip"], dec),
            paso("Inventario máximo", f"Imax = {q} + {b}", f"{f(Q0)} + {f(stock)}", resultados["Imax"], dec),
            paso("Tiempo entre pedidos", f"t = {q}/D", f"{f(Q0)}/{f(D)}", resultados["t"], dec),
        ])
    return redondear(con_dias({"modelo": "probabilistico", "unidad_tiempo": req.unidad_tiempo, "resultados": resultados,
                      "pasos": pasos, "tabla": tabla, "curva_costo": None, "advertencias": []}), dec)
