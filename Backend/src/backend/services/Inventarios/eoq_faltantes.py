import math

from .comun import con_dias, curva_costo, fmt, paso, redondear, validar_positivos


def resolver(req):
    dec = req.decimales
    C1, C2, C3, C4, D = req.C1, req.C2, req.C3, req.C4, req.D
    validar_positivos(C2=C2, C3=C3, C4=C4, D=D)
    q = math.sqrt(2 * C2 * D / C3 * (C3 + C4) / C4)
    s = q * C4 / (C3 + C4)
    faltante = q - s
    t, t1, t2 = q / D, s / D, faltante / D
    pasos = [
        paso("Lote económico con faltantes", "Q* = √(2·C2·D/C3)·√((C3+C4)/C4)", f"√(2·{fmt(C2)}·{fmt(D)}/{fmt(C3)})·√(({fmt(C3)}+{fmt(C4)})/{fmt(C4)})", q, dec),
        paso("Inventario máximo", "S* = √(2·D·C2/C3)·√(C4/(C3+C4))", f"√(2·{fmt(D)}·{fmt(C2)}/{fmt(C3)})·√({fmt(C4)}/({fmt(C3)}+{fmt(C4)}))", s, dec),
        paso("Faltante máximo", "F = Q* − S*", f"{fmt(q)} − {fmt(s)}", faltante, dec),
        paso("Número de pedidos", "N = D/Q*", f"{fmt(D)}/{fmt(q)}", D / q, dec),
        paso("Tiempo del ciclo", "t* = Q*/D", f"{fmt(q)}/{fmt(D)}", t, dec),
        paso("Tiempo con inventario (C2)", "t1 = t* − t2*", f"{fmt(t)} − {fmt(t2)}", t1, dec),
        paso("Tiempo de agotamiento", "t2* = (Q* − S*)/D", f"{fmt(faltante)}/{fmt(D)}", t2, dec),
    ]

    def costos(Q):
        stock = Q * C4 / (C3 + C4)
        ordenar, mantener, falta = C2 * D / Q, C3 * stock**2 / (2 * Q), C4 * (Q - stock)**2 / (2 * Q)
        return {"CT": ordenar + mantener + falta, "ordenar": ordenar, "mantener": mantener, "faltante": falta}

    cv = costos(q)["CT"]
    cv_clase = C2 * D / q + C3 * faltante**2 / (2 * q) + C4 * s**2 / (2 * q)
    pasos.extend([
        paso("Costo variable", "Cv = C2·D/Q + C3·S²/(2Q) + C4·(Q−S)²/(2Q)", f"{fmt(C2)}·{fmt(D)}/{fmt(q)} + {fmt(C3)}·{fmt(s)}²/(2·{fmt(q)}) + {fmt(C4)}·{fmt(faltante)}²/(2·{fmt(q)})", cv, dec),
        paso("Costo variable según formulario de clase", "Cv = C2·D/Q + C3·(Q−S)²/(2Q) + C4·S²/(2Q)", f"{fmt(C2)}·{fmt(D)}/{fmt(q)} + {fmt(C3)}·{fmt(faltante)}²/(2·{fmt(q)}) + {fmt(C4)}·{fmt(s)}²/(2·{fmt(q)})", cv_clase, dec),
    ])
    pasos.append(paso("Costo total", "CT = C1·D + Cv", f"{fmt(C1)}·{fmt(D)} + {fmt(cv)}", C1 * D + cv, dec))
    advertencias = ["El formulario de clase aplica C3 al faltante y C4 al inventario en Cv. Cv usa la fórmula correcta; el Cv de clase reproduce el formulario."]
    return redondear(con_dias({"modelo": "eoq_faltantes", "unidad_tiempo": req.unidad_tiempo,
                      "resultados": {"Q": q, "S": s, "IM": s, "faltante": faltante, "N": D / q,
                                     "t": t, "t1": t1, "t2": t2, "Cv": cv, "Cv_clase": cv_clase, "CT": C1 * D + cv},
                      "pasos": pasos, "tabla": None,
                      "curva_costo": curva_costo(costos, q), "advertencias": advertencias}), dec)
