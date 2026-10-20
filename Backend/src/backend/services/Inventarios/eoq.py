import math
from .comun import (con_dias, curva_costo, paso, validar_positivos, redondear,
                    fmt, costo_mantener, paso_c3, lead_time)


def resolver(req):
    dec = req.decimales
    C1, C2, D = req.C1, req.C2, req.D
    pasos, adv = [], []

    C3 = costo_mantener(req)
    if req.C3 is None:
        pasos.append(paso_c3(req, C3, dec))
    validar_positivos(C2=C2, C3=C3, D=D)

    q = math.sqrt(2 * C2 * D / C3)
    pasos.append(paso("Lote económico", "Q* = √(2·C2·D / C3)",
                      f"√(2·{fmt(C2)}·{fmt(D)} / {fmt(C3)})", q, dec))
    n = D / q
    pasos.append(paso("Número de pedidos", "N = D / Q*", f"{fmt(D)} / {fmt(q)}", n, dec))
    t = q / D
    pasos.append(paso("Tiempo entre pedidos", "t = Q* / D", f"{fmt(q)} / {fmt(D)}", t, dec))

    def costos(Q):
        ordenar, mantener = C2 * D / Q, C3 * Q / 2
        return {"CT": C1 * D + ordenar + mantener, "ordenar": ordenar, "mantener": mantener}

    r = {"Q": q, "N": n, "t": t}

    if req.L is not None:
        L = lead_time(req, pasos, dec)
        if L >= t:
            k = math.floor(L / t)
            nr = D * (L - k * t)
            adv.append("L ≥ t; NR calculado con el residuo del tiempo de entrega en ciclos completos.")
            pasos.append(paso("Punto de reorden (con residuo)", "NR = D·(L − k·t)",
                              f"{fmt(D)}·({fmt(L)} − {k}·{fmt(t)})", nr, dec))
        else:
            nr = D * L
            pasos.append(paso("Punto de reorden", "NR = L·D", f"{fmt(L)}·{fmt(D)}", nr, dec))
        r["L"], r["NR"] = L, nr

    r["CT"] = costos(q)["CT"]
    pasos.append(paso("Costo total", "CT = C1·D + C2·D/Q* + C3·Q*/2",
                      f"{fmt(C1)}·{fmt(D)} + {fmt(C2)}·{fmt(D)}/{fmt(q)} + {fmt(C3)}·{fmt(q)}/2",
                      r["CT"], dec))

    return redondear(con_dias({"modelo": "eoq", "unidad_tiempo": req.unidad_tiempo, "resultados": r, "pasos": pasos,
                      "tabla": None, "curva_costo": curva_costo(costos, q), "advertencias": adv}), dec)
