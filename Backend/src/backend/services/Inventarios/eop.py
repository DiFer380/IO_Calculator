import math

from .comun import (
    FACTOR_ANUAL, a_anual, c3_anual, curva_costo, fmt, lead_time_anios,
    paso, redondear, validar_positivos,
)


def resolver(req):
    dec = req.decimales
    C1, C2, D, P = req.C1, req.C2, req.D, req.P
    pasos, advertencias = [], []
    if req.unidad_tiempo:
        factor = FACTOR_ANUAL[req.unidad_tiempo]
        D, P = a_anual(D, req.unidad_tiempo), a_anual(P, req.unidad_tiempo)
        pasos.extend([
            paso("Demanda anual", "D · factor anual", f"{fmt(req.D)}·{factor}", D, dec),
            paso("Tasa de producción anual", "P · factor anual", f"{fmt(req.P)}·{factor}", P, dec),
        ])
    C3 = c3_anual(req)
    if req.C3 is None:
        pasos.append(paso("Costo de almacenamiento", "C3 = i · C1", f"{fmt(req.i)}·{fmt(C1)}", C3, dec))
    elif req.unidad_tiempo:
        pasos.append(paso("Costo de almacenamiento anual", "C3 · factor anual", f"{fmt(req.C3)}·{FACTOR_ANUAL[req.unidad_tiempo]}", C3, dec))
    validar_positivos(C2=C2, C3=C3, D=D, P=P)
    if P <= D:
        raise ValueError("P debe ser mayor que D")

    f = 1 - D / P
    q = math.sqrt(2 * C2 * D / (C3 * f))
    im = q * f
    t1, t = q / P, q / D
    t2 = t - t1
    pasos.extend([
        paso("Fracción del ciclo con inventario", "f = 1 − D/P", f"1 − {fmt(D)}/{fmt(P)}", f, dec),
        paso("Lote económico de producción", "Q* = √[2·C2·D / (C3·f)]", f"√[2·{fmt(C2)}·{fmt(D)} / ({fmt(C3)}·{fmt(f)})]", q, dec),
        paso("Inventario máximo", "IM = Q*·f", f"{fmt(q)}·{fmt(f)}", im, dec),
        paso("Tiempo de producción", "t1 = Q*/P", f"{fmt(q)}/{fmt(P)}", t1, dec),
        paso("Tiempo del ciclo", "t = Q*/D", f"{fmt(q)}/{fmt(D)}", t, dec),
        paso("Tiempo sin producción", "t2 = t − t1", f"{fmt(t)} − {fmt(t1)}", t2, dec),
    ])

    def costo(Q):
        return C1 * D + C2 * D / Q + C3 * Q * f / 2

    r = {"Q": q, "IM": im, "t1": t1, "t2": t2, "t": t,
         "Cv": C2 * D / q + C3 * q * f / 2, "CT": costo(q)}
    pasos.append(paso("Costo variable", "Cv = C2·D/Q* + C3·Q*·f/2", f"{fmt(C2)}·{fmt(D)}/{fmt(q)} + {fmt(C3)}·{fmt(q)}·{fmt(f)}/2", r["Cv"], dec))
    pasos.append(paso("Costo total anual", "CT = C1·D + Cv", f"{fmt(C1)}·{fmt(D)} + {fmt(r['Cv'])}", r["CT"], dec))

    if req.L is not None:
        L = lead_time_anios(req)
        if req.unidad_L or req.unidad_tiempo:
            unidad_l = req.unidad_L or req.unidad_tiempo
            pasos.append(paso("Tiempo de entrega en años", "L / factor anual", f"{fmt(req.L)}/{FACTOR_ANUAL[unidad_l]}", L, dec))
        if L >= t:
            ciclos = math.floor(L / t)
            nr = D * (L - ciclos * t)
            advertencias.append("L ≥ t; NR calculado con el residuo del tiempo de entrega en ciclos completos.")
            pasos.append(paso("Punto de reorden con residuo", "NR = D·(L − k·t)", f"{fmt(D)}·({fmt(L)} − {ciclos}·{fmt(t)})", nr, dec))
        else:
            nr = D * L
            pasos.append(paso("Punto de reorden", "NR = D·L", f"{fmt(D)}·{fmt(L)}", nr, dec))
        r["NR"] = nr

    return redondear({"modelo": "eop", "resultados": r, "pasos": pasos, "tabla": None,
                      "curva_costo": curva_costo(costo, q), "advertencias": advertencias}, dec)
