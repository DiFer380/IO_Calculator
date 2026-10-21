import math

from .comun import con_dias, costo_mantener, curva_costo, fmt, paso, paso_c3, paso_latex, redondear, validar_positivos


def resolver(req):
    dec = req.decimales
    C1, C2, C4, D = req.C1, req.C2, req.C4, req.D
    C3 = costo_mantener(req)
    validar_positivos(C2=C2, C3=C3, C4=C4, D=D)
    q = math.sqrt(2 * C2 * D / C3 * (C3 + C4) / C4)
    s = q * C4 / (C3 + C4)
    faltante = q - s
    t, t1, t2 = q / D, s / D, faltante / D
    pasos = [] if req.C3 is not None else [paso_c3(req, C3, dec)]
    pasos += [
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

    # Clase: C3 con (Q − S)² y C4 con S². Correcta: C3 con el inventario S² y C4 con el faltante (Q − S)².
    cv = C2 * D / q + C3 * faltante**2 / (2 * q) + C4 * s**2 / (2 * q)
    cv_correcta = costos(q)["CT"]
    sust = lambda a, b: rf"C_v = \dfrac{{({fmt(C2)})({fmt(D)})}}{{{fmt(q)}}} + {fmt(C3)} \dfrac{{{a}}}{{2({fmt(q)})}} + {fmt(C4)} \dfrac{{{b}}}{{2({fmt(q)})}}"
    pasos.extend([
        {**paso_latex("Costo variable (fórmula de clase)", "Cv = C2·D/Q + C3·(Q−S)²/(2Q) + C4·S²/(2Q)",
                      f"{fmt(C2)}·{fmt(D)}/{fmt(q)} + {fmt(C3)}·({fmt(q)} − {fmt(s)})²/(2·{fmt(q)}) + {fmt(C4)}·{fmt(s)}²/(2·{fmt(q)})", cv, dec,
                      r"C_v = \dfrac{C_2 D}{Q} + C_3 \dfrac{(Q - S)^2}{2Q} + C_4 \dfrac{S^2}{2Q}",
                      sust(f"({fmt(q)} - {fmt(s)})^2", f"{fmt(s)}^2")), "version": "clase"},
        {**paso("Costo total (fórmula de clase)", "CT = C1·D + Cv", f"{fmt(C1)}·{fmt(D)} + {fmt(cv)}", C1 * D + cv, dec), "version": "clase"},
        {**paso_latex("Costo variable (fórmula correcta)", "Cv = C2·D/Q + C3·S²/(2Q) + C4·(Q−S)²/(2Q)",
                      f"{fmt(C2)}·{fmt(D)}/{fmt(q)} + {fmt(C3)}·{fmt(s)}²/(2·{fmt(q)}) + {fmt(C4)}·({fmt(q)} − {fmt(s)})²/(2·{fmt(q)})", cv_correcta, dec,
                      r"C_v = \dfrac{C_2 D}{Q} + C_3 \dfrac{S^2}{2Q} + C_4 \dfrac{(Q - S)^2}{2Q}",
                      sust(f"{fmt(s)}^2", f"({fmt(q)} - {fmt(s)})^2")), "version": "correcta"},
        {**paso("Costo total (fórmula correcta)", "CT = C1·D + Cv", f"{fmt(C1)}·{fmt(D)} + {fmt(cv_correcta)}", C1 * D + cv_correcta, dec), "version": "correcta"},
    ])
    return redondear(con_dias({"modelo": "eoq_faltantes", "unidad_tiempo": req.unidad_tiempo,
                      "resultados": {"Q": q, "S": s, "IM": s, "faltante": faltante, "N": D / q,
                                     "t": t, "t1": t1, "t2": t2, "Cv": cv, "CT": C1 * D + cv,
                                     "Cv_correcta": cv_correcta, "CT_correcta": C1 * D + cv_correcta},
                      "pasos": pasos, "tabla": None,
                      "curva_costo": curva_costo(costos, q), "advertencias": []}), dec)
