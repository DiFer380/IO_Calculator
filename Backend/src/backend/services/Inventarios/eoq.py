import math
from .comun import (FACTOR_ANUAL, curva_costo, paso, validar_positivos, redondear,
                    a_anual, fmt, c3_anual, lead_time_anios)


def resolver(req):
    dec = req.decimales
    C1, C2, D = req.C1, req.C2, req.D
    pasos, adv = [], []

    if req.unidad_tiempo:
        D = a_anual(req.D, req.unidad_tiempo)
        pasos.append(paso("Demanda anual", "D · factor anual",
                          f"{fmt(req.D)}·{FACTOR_ANUAL[req.unidad_tiempo]}", D, dec))
    C3 = c3_anual(req)
    if req.C3 is None:
        pasos.append(paso("Costo de almacenamiento", "C3 = i · C1",
                          f"{fmt(req.i)}·{fmt(C1)}", C3, dec))
    elif req.unidad_tiempo:
        pasos.append(paso("Costo de almacenamiento anual", "C3 · factor anual",
                          f"{fmt(req.C3)}·{FACTOR_ANUAL[req.unidad_tiempo]}", C3, dec))
    validar_positivos(C1=C1, C2=C2, C3=C3, D=D)

    q = math.sqrt(2 * C2 * D / C3)
    pasos.append(paso("Lote económico", "Q* = √(2·C2·D / C3)",
                      f"√(2·{fmt(C2)}·{fmt(D)} / {fmt(C3)})", q, dec))
    n = D / q
    pasos.append(paso("Número de pedidos", "N = D / Q*", f"{fmt(D)} / {fmt(q)}", n, dec))
    t = q / D
    pasos.append(paso("Tiempo entre pedidos", "t = Q* / D", f"{fmt(q)} / {fmt(D)}", t, dec))

    ct = lambda Q: C1 * D + C2 * D / Q + C3 * Q / 2
    r = {"Q": q, "N": n, "t": t}

    if req.L is not None:
        L = lead_time_anios(req)
        if L >= t:
            k = math.floor(L / t)
            nr = D * (L - k * t)
            adv.append("L ≥ t; NR calculado con el residuo del tiempo de entrega en ciclos completos.")
            pasos.append(paso("Punto de reorden (con residuo)", "NR = D·(L − k·t)",
                              f"{fmt(D)}·({fmt(L)} − {k}·{fmt(t)})", nr, dec))
        else:
            nr = D * L
            pasos.append(paso("Punto de reorden", "NR = D·L", f"{fmt(D)}·{fmt(L)}", nr, dec))
        r["NR"] = nr

    r["CT"] = ct(q)
    pasos.append(paso("Costo total anual", "CT = C1·D + C2·D/Q* + C3·Q*/2",
                      f"{fmt(C1)}·{fmt(D)} + {fmt(C2)}·{fmt(D)}/{fmt(q)} + {fmt(C3)}·{fmt(q)}/2",
                      r["CT"], dec))

    return redondear({"modelo": "eoq", "resultados": r, "pasos": pasos, "tabla": None,
                      "curva_costo": curva_costo(ct, q), "advertencias": adv}, dec)
