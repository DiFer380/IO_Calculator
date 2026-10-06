import math
from statistics import NormalDist

from .comun import FACTOR_ANUAL, a_anual, fmt, lead_time_anios, paso, redondear


def resolver(req):
    dec = req.decimales
    D, L, sigma = req.D, req.L, req.sigma
    pasos = []
    if req.unidad_tiempo:
        D = a_anual(D, req.unidad_tiempo)
        pasos.append(paso("Demanda anual", "D · factor anual", f"{fmt(req.D)}·{FACTOR_ANUAL[req.unidad_tiempo]}", D, dec))
    unidad_l = req.unidad_L or req.unidad_tiempo
    if unidad_l:
        L_anios = lead_time_anios(req)
        pasos.append(paso("Tiempo de entrega en años", "L / factor anual", f"{fmt(L)}/{FACTOR_ANUAL[unidad_l]}", L_anios, dec))
    else:
        L_anios = L
    z = NormalDist().inv_cdf(req.nivel_servicio)
    pasos.append(paso("Valor Z", "Φ⁻¹(nivel de servicio)", fmt(req.nivel_servicio), z, dec))
    if req.T is not None:
        escala = math.sqrt(L / req.T)
        stock = z * sigma * escala
        formula_sigma = "IS = Z·σ·√(L/T)"
        sustitucion_sigma = f"{fmt(z)}·{fmt(sigma)}·√({fmt(L)}/{fmt(req.T)})"
    else:
        stock = z * sigma
        formula_sigma = "IS = Z·σ"
        sustitucion_sigma = f"{fmt(z)}·{fmt(sigma)}"
    pasos.append(paso("Inventario de seguridad", formula_sigma, sustitucion_sigma, stock, dec))
    pr = D * L_anios + stock
    pasos.append(paso("Demanda durante el tiempo de entrega", "D_anual·L_anios", f"{fmt(D)}·{fmt(L_anios)}", D * L_anios, dec))
    pasos.append(paso("Punto de reorden", "PR = D·L + IS", f"{fmt(D)}·{fmt(L_anios)} + {fmt(stock)}", pr, dec))

    resultados = {"Z": z, "IS": stock, "PR": pr}
    if req.Q0 is not None:
        inventario_promedio = req.Q0 / 2 + stock
        inventario_maximo = req.Q0 + stock
        resultados["Ip"] = inventario_promedio
        resultados["Imax"] = inventario_maximo
        pasos.extend([
            paso("Inventario promedio", "Ip = Q0/2 + IS", f"{fmt(req.Q0)}/2 + {fmt(stock)}", inventario_promedio, dec),
            paso("Inventario máximo", "Imax = Q0 + IS", f"{fmt(req.Q0)} + {fmt(stock)}", inventario_maximo, dec),
        ])
    return redondear({"modelo": "probabilistico", "resultados": resultados, "pasos": pasos,
                      "tabla": None, "curva_costo": None, "advertencias": []}, dec)
