import math

from .comun import FACTOR_ANUAL, a_anual, c3_anual, curva_costo, fmt, paso, redondear, validar_positivos


def resolver(req):
    dec = req.decimales
    C2, C4, D = req.C2, req.C4, req.D
    pasos = []
    if req.unidad_tiempo:
        factor = FACTOR_ANUAL[req.unidad_tiempo]
        D, C4 = a_anual(D, req.unidad_tiempo), a_anual(C4, req.unidad_tiempo)
        pasos.extend([
            paso("Demanda anual", "D · factor anual", f"{fmt(req.D)}·{factor}", D, dec),
            paso("Costo de faltante anual", "C4 · factor anual", f"{fmt(req.C4)}·{factor}", C4, dec),
        ])
    C3 = c3_anual(req)
    if req.unidad_tiempo:
        pasos.insert(1, paso("Costo de almacenamiento anual", "C3 · factor anual", f"{fmt(req.C3)}·{FACTOR_ANUAL[req.unidad_tiempo]}", C3, dec))
    validar_positivos(C2=C2, C3=C3, C4=C4, D=D)
    q = math.sqrt(2 * C2 * D / C3 * (C3 + C4) / C4)
    s = q * C4 / (C3 + C4)
    faltante = q - s
    t, t1, t2 = q / D, s / D, faltante / D
    pasos.extend([
        paso("Lote económico con faltantes", "Q* = √[2·C2·D·(C3+C4)/(C3·C4)]", f"√[2·{fmt(C2)}·{fmt(D)}·({fmt(C3)}+{fmt(C4)})/({fmt(C3)}·{fmt(C4)})]", q, dec),
        paso("Inventario máximo", "S* = Q*·C4/(C3+C4)", f"{fmt(q)}·{fmt(C4)}/({fmt(C3)}+{fmt(C4)})", s, dec),
        paso("Faltante máximo", "F = Q* − S*", f"{fmt(q)} − {fmt(s)}", faltante, dec),
        paso("Tiempo del ciclo", "t = Q*/D", f"{fmt(q)}/{fmt(D)}", t, dec),
        paso("Tiempo con inventario", "t1 = S*/D", f"{fmt(s)}/{fmt(D)}", t1, dec),
        paso("Tiempo con faltante", "t2 = F/D", f"{fmt(faltante)}/{fmt(D)}", t2, dec),
    ])

    def costo(Q):
        stock = Q * C4 / (C3 + C4)
        return C2 * D / Q + C3 * stock**2 / (2 * Q) + C4 * (Q - stock)**2 / (2 * Q)

    cv = costo(q)
    pasos.append(paso("Costo variable", "Cv = C2·D/Q + C3·S²/(2Q) + C4·(Q−S)²/(2Q)", f"{fmt(C2)}·{fmt(D)}/{fmt(q)} + {fmt(C3)}·{fmt(s)}²/(2·{fmt(q)}) + {fmt(C4)}·{fmt(faltante)}²/(2·{fmt(q)})", cv, dec))
    advertencias = ["Las expresiones de Q*, S* y Cv difieren respecto al formulario de clase; se aplican las fórmulas corregidas."]
    return redondear({"modelo": "eoq_faltantes", "resultados": {"Q": q, "S": s, "IM": s, "faltante": faltante,
                      "t": t, "t1": t1, "t2": t2, "Cv": cv}, "pasos": pasos, "tabla": None,
                      "curva_costo": curva_costo(costo, q), "advertencias": advertencias}, dec)
