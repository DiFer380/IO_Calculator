import math

from .comun import (
    con_dias, costo_mantener, curva_costo, fmt, lead_time, paso, paso_c3, redondear, validar_positivos,
)


def resolver(req):
    dec = req.decimales
    C1, C2, D, P = req.C1, req.C2, req.D, req.P
    pasos, advertencias = [], []
    C3 = costo_mantener(req)
    if req.C3 is None:
        pasos.append(paso_c3(req, C3, dec))
    validar_positivos(C2=C2, C3=C3, D=D, P=P)
    if P <= D:
        raise ValueError("P debe ser mayor que D")

    f = 1 - D / P
    q = math.sqrt(2 * C2 * D / (C3 * f))
    n = D / q
    t1, t = q / P, q / D
    t2 = t - t1
    im = t1 * (P - D)
    pasos.extend([
        paso("Lote económico de producción", "Q* = √[2·C2·D / (C3·(1 − D/P))]", f"√[2·{fmt(C2)}·{fmt(D)} / ({fmt(C3)}·(1 − {fmt(D)}/{fmt(P)}))]", q, dec),
        paso("Número de corridas", "N = D/Q*", f"{fmt(D)}/{fmt(q)}", n, dec),
        paso("Tiempo del ciclo", "t = Q*/D", f"{fmt(q)}/{fmt(D)}", t, dec),
        paso("Tiempo de manufactura", "t1 = Q*/P", f"{fmt(q)}/{fmt(P)}", t1, dec),
        paso("Tiempo de consumo", "t2 = Q*/D − t1", f"{fmt(t)} − {fmt(t1)}", t2, dec),
        paso("Inventario máximo", "IM = t1·(P − D)", f"{fmt(t1)}·({fmt(P)} − {fmt(D)})", im, dec),
    ])

    def costos(Q):
        ordenar, mantener = C2 * D / Q, C3 * Q * f / 2
        return {"CT": C1 * D + ordenar + mantener, "ordenar": ordenar, "mantener": mantener}

    # Clase: el costo de preparar se escribe C2·Q/D. Correcta: corridas al año D/Q por C2.
    cv = C2 * q / D + C3 * q / 2 * f
    ct, c = C1 * D + cv, costos(q)
    r = {"Q": q, "N": n, "IM": im, "t1": t1, "t2": t2, "t": t, "Cv": cv, "CT": ct,
         "Cv_correcta": c["ordenar"] + c["mantener"], "CT_correcta": c["CT"]}
    pasos.extend([
        {**paso("Costo total (fórmula de clase)", "CT = C1·D + C2·Q*/D + (C3·Q*/2)·(1 − D/P)", f"{fmt(C1)}·{fmt(D)} + {fmt(C2)}·{fmt(q)}/{fmt(D)} + ({fmt(C3)}·{fmt(q)}/2)·{fmt(f)}", ct, dec), "version": "clase"},
        {**paso("Costo total (fórmula correcta)", "CT = C1·D + C2·D/Q* + (C3·Q*/2)·(1 − D/P)", f"{fmt(C1)}·{fmt(D)} + {fmt(C2)}·{fmt(D)}/{fmt(q)} + ({fmt(C3)}·{fmt(q)}/2)·{fmt(f)}", c["CT"], dec), "version": "correcta"},
    ])

    if req.L is not None:
        L = lead_time(req, pasos, dec)
        if L >= t:
            ciclos = math.floor(L / t)
            nr = D * (L - ciclos * t)
            advertencias.append("L ≥ t; NR calculado con el residuo del tiempo de entrega en ciclos completos.")
            pasos.append(paso("Punto de reorden con residuo", "NR = D·(L − k·t)", f"{fmt(D)}·({fmt(L)} − {ciclos}·{fmt(t)})", nr, dec))
        else:
            nr = D * L
            pasos.append(paso("Punto de reorden", "NR = L·D", f"{fmt(L)}·{fmt(D)}", nr, dec))
        r["L"], r["NR"] = L, nr

    return redondear(con_dias({"modelo": "eop", "unidad_tiempo": req.unidad_tiempo, "resultados": r, "pasos": pasos,
                      "tabla": None, "curva_costo": curva_costo(costos, q), "advertencias": advertencias}), dec)
