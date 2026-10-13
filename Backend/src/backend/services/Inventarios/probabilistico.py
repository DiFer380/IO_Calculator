import math
from statistics import NormalDist

from .comun import fmt, lead_time, paso, redondear


def resolver(req):
    dec = req.decimales
    D, sigma = req.D, req.sigma
    pasos, resultados = [], {}

    Q0 = req.Q0
    if Q0 is None and req.C2 is not None and req.C3 is not None:
        Q0 = math.sqrt(2 * req.C2 * D / req.C3)
        pasos.append(paso("Cantidad óptima de pedido", "Q = √(2·Co·D/Cm)", f"√(2·{fmt(req.C2)}·{fmt(D)}/{fmt(req.C3)})", Q0, dec))
        resultados["Q"] = Q0

    if req.Z is not None:
        z = req.Z
        pasos.append(paso("Valor Z (de tabla)", "Z ingresado", fmt(z), z, dec))
    else:
        z = NormalDist().inv_cdf(req.nivel_servicio)
        pasos.append(paso("Valor Z", "Φ⁻¹(nivel de servicio)", fmt(req.nivel_servicio), z, dec))
    resultados["Z"] = z

    if req.T is not None:
        stock = z * sigma * math.sqrt(req.L / req.T)
        pasos.append(paso("Inventario de seguridad", "IS = σ·Z·√(L/T)", f"{fmt(sigma)}·{fmt(z)}·√({fmt(req.L)}/{fmt(req.T)})", stock, dec))
    else:
        stock = z * sigma
        pasos.append(paso("Inventario de seguridad", "IS = Z·σ", f"{fmt(z)}·{fmt(sigma)}", stock, dec))
    resultados["IS"] = stock

    if req.mu is not None:
        demanda_l = req.mu
        pr = demanda_l + stock
        pasos.append(paso("Punto de reorden", "PR = μ + Z·σ", f"{fmt(demanda_l)} + {fmt(stock)}", pr, dec))
    else:
        L = lead_time(req)
        pr = D * L + stock
        pasos.append(paso("Punto de reorden", "PR = D·L + IS", f"{fmt(D)}·{fmt(L)} + {fmt(stock)}", pr, dec))
    resultados["PR"] = pr

    if req.C3 is not None:
        resultados["costo_IS"] = req.C3 * stock
        pasos.append(paso("Costo de mantener el inventario de seguridad", "Cm·IS", f"{fmt(req.C3)}·{fmt(stock)}", resultados["costo_IS"], dec))

    if Q0 is not None:
        resultados["Ip"] = Q0 / 2 + stock
        resultados["Imax"] = Q0 + stock
        resultados["t"] = Q0 / D
        pasos.extend([
            paso("Inventario promedio", "Ip = Qo/2 + IS", f"{fmt(Q0)}/2 + {fmt(stock)}", resultados["Ip"], dec),
            paso("Inventario máximo", "Imax = Qo + IS", f"{fmt(Q0)} + {fmt(stock)}", resultados["Imax"], dec),
            paso("Tiempo entre pedidos", "t = Qo/D", f"{fmt(Q0)}/{fmt(D)}", resultados["t"], dec),
        ])
    return redondear({"modelo": "probabilistico", "unidad_tiempo": req.unidad_tiempo, "resultados": resultados,
                      "pasos": pasos, "tabla": None, "curva_costo": None, "advertencias": []}, dec)
