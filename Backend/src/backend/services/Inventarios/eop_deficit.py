import math

from .comun import con_dias, costo_mantener, curva_costo, fmt, paso, paso_c3, redondear, validar_positivos


def resolver(req):
    dec = req.decimales
    C1, C2, C4, D, P = req.C1, req.C2, req.C4, req.D, req.P
    pasos = []
    C3 = costo_mantener(req)
    if req.C3 is None:
        pasos.append(paso_c3(req, C3, dec))
    validar_positivos(C2=C2, C3=C3, C4=C4, D=D, P=P)
    if P <= D:
        raise ValueError("P debe ser mayor que D")

    f = 1 - D / P
    q = math.sqrt(2 * C2 * D / (C3 * f) * (C3 + C4) / C4)
    s = math.sqrt(2 * C2 * D / C4 * f * C3 / (C3 + C4))
    n = D / q
    im = q * f - s
    t1, t, t2, t3, t4 = im / (P - D), q / D, im / D, s / D, s / (P - D)
    pasos.extend([
        paso("Lote económico de producción", "Q* = √[2·C2·D / (C3·(1 − D/P))]·√[(C3+C4)/C4]", f"√[2·{fmt(C2)}·{fmt(D)} / ({fmt(C3)}·(1 − {fmt(D)}/{fmt(P)}))]·√[({fmt(C3)}+{fmt(C4)})/{fmt(C4)}]", q, dec),
        paso("Faltante máximo", "S* = √(2·C2·D/C4)·√(1 − D/P)·√(C3/(C3+C4))", f"√(2·{fmt(C2)}·{fmt(D)}/{fmt(C4)})·√(1 − {fmt(D)}/{fmt(P)})·√({fmt(C3)}/({fmt(C3)}+{fmt(C4)}))", s, dec),
        paso("Número de corridas", "N = D/Q*", f"{fmt(D)}/{fmt(q)}", n, dec),
        paso("Inventario máximo", "IM = Q*·(1 − D/P) − S*", f"{fmt(q)}·(1 − {fmt(D)}/{fmt(P)}) − {fmt(s)}", im, dec),
        paso("Tiempo total del ciclo", "t = Q*/D", f"{fmt(q)}/{fmt(D)}", t, dec),
        paso("Tiempo produciendo con inventario", "t1 = IM/(P − D)", f"{fmt(im)}/({fmt(P)} − {fmt(D)})", t1, dec),
        paso("Tiempo consumiendo inventario", "t2 = IM/D", f"{fmt(im)}/{fmt(D)}", t2, dec),
        paso("Tiempo de faltante", "t3 = S*/D", f"{fmt(s)}/{fmt(D)}", t3, dec),
        paso("Tiempo produciendo para reponer faltante", "t4 = S*/(P − D)", f"{fmt(s)}/({fmt(P)} − {fmt(D)})", t4, dec),
    ])

    ratio = s / q

    def costos(Q):
        maximo, deficit = Q * f - Q * ratio, Q * ratio
        ordenar = C2 * D / Q
        mantener, falta = C3 * maximo**2 / (2 * Q * f), C4 * deficit**2 / (2 * Q * f)
        return {"CT": C1 * D + ordenar + mantener + falta, "ordenar": ordenar, "mantener": mantener, "faltante": falta}

    # Clase: compra C1·Q y factor 1/(P·D) + 1/D. Correcta: compra C1·D y costos por ciclo entre t = Q/D.
    k = 1 / (P * D) + 1 / D
    cv = C2 * D / q + C3 / 2 * im**2 * k + C4 * s**2 / 2 * k
    ct, c = C1 * q + cv, costos(q)
    cv_correcta = c["ordenar"] + c["mantener"] + c["faltante"]
    pasos.extend([
        {**paso("Costo total (fórmula de clase)", "CT = C1·Q + C2·D/Q + (C3/2)·IM²·(1/(P·D) + 1/D) + (C4·S²/2)·(1/(P·D) + 1/D)", f"{fmt(C1)}·{fmt(q)} + {fmt(C2)}·{fmt(D)}/{fmt(q)} + ({fmt(C3)}/2)·{fmt(im)}²·{fmt(k, 8)} + ({fmt(C4)}·{fmt(s)}²/2)·{fmt(k, 8)}", ct, dec), "version": "clase"},
        {**paso("Costo variable (fórmula correcta)", "Cv = C2·D/Q + (C3·IM² + C4·S²)/(2·Q·(1 − D/P))", f"{fmt(C2)}·{fmt(D)}/{fmt(q)} + ({fmt(C3)}·{fmt(im)}² + {fmt(C4)}·{fmt(s)}²)/(2·{fmt(q)}·{fmt(f)})", cv_correcta, dec), "version": "correcta"},
        {**paso("Costo total (fórmula correcta)", "CT = C1·D + Cv", f"{fmt(C1)}·{fmt(D)} + {fmt(cv_correcta)}", c["CT"], dec), "version": "correcta"},
    ])
    return redondear(con_dias({"modelo": "eop_deficit", "unidad_tiempo": req.unidad_tiempo,
                      "resultados": {"Q": q, "S": s, "faltante_max": s, "N": n, "IM": im, "t1": t1,
                                     "t2": t2, "t3": t3, "t4": t4, "t": t, "Cv": cv, "CT": ct,
                                     "Cv_correcta": cv_correcta, "CT_correcta": c["CT"]},
                      "pasos": pasos, "tabla": None, "curva_costo": curva_costo(costos, q), "advertencias": []}), dec)
