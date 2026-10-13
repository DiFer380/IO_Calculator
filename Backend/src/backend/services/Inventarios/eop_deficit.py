import math

from .comun import FACTOR_ANUAL, a_anual, c3_anual, curva_costo, fmt, paso, redondear, validar_positivos


def resolver(req):
    dec = req.decimales
    C1, C2, C4, D, P = req.C1, req.C2, req.C4, req.D, req.P
    pasos = []
    if req.unidad_tiempo:
        factor = FACTOR_ANUAL[req.unidad_tiempo]
        D, P, C4 = a_anual(D, req.unidad_tiempo), a_anual(P, req.unidad_tiempo), a_anual(C4, req.unidad_tiempo)
        pasos.extend([
            paso("Demanda anual", "D · factor anual", f"{fmt(req.D)}·{factor}", D, dec),
            paso("Tasa de producción anual", "P · factor anual", f"{fmt(req.P)}·{factor}", P, dec),
            paso("Costo de faltante anual", "C4 · factor anual", f"{fmt(req.C4)}·{factor}", C4, dec),
        ])
    C3 = c3_anual(req)
    if req.C3 is None:
        pasos.append(paso("Costo de almacenamiento", "C3 = i · C1", f"{fmt(req.i)}·{fmt(C1)}", C3, dec))
    elif req.unidad_tiempo:
        pasos.append(paso("Costo de almacenamiento anual", "C3 · factor anual", f"{fmt(req.C3)}·{FACTOR_ANUAL[req.unidad_tiempo]}", C3, dec))
    validar_positivos(C2=C2, C3=C3, C4=C4, D=D, P=P)
    if P <= D:
        raise ValueError("P debe ser mayor que D")

    f = 1 - D / P
    q = math.sqrt(2 * C2 * D / (C3 * f) * (C3 + C4) / C4)
    s = math.sqrt(2 * C2 * D / C4 * f * C3 / (C3 + C4))
    im = q * f - s
    t1, t, t2, t3, t4 = im / (P - D), q / D, im / D, s / D, s / (P - D)
    pasos.extend([
        paso("Fracción del ciclo con inventario", "f = 1 − D/P", f"1 − {fmt(D)}/{fmt(P)}", f, dec),
        paso("Lote económico de producción", "Q* = √[2·C2·D·(C3+C4)/(C3·C4·f)]", f"√[2·{fmt(C2)}·{fmt(D)}·({fmt(C3)}+{fmt(C4)})/({fmt(C3)}·{fmt(C4)}·{fmt(f)})]", q, dec),
        paso("Faltante máximo", "S* = √[2·C2·D·f·C3/(C4·(C3+C4))]", f"√[2·{fmt(C2)}·{fmt(D)}·{fmt(f)}·{fmt(C3)}/({fmt(C4)}·({fmt(C3)}+{fmt(C4)}))]", s, dec),
        paso("Inventario máximo", "IM = Q*·f − S*", f"{fmt(q)}·{fmt(f)} − {fmt(s)}", im, dec),
        paso("Tiempo produciendo con inventario", "t1 = IM/(P−D)", f"{fmt(im)}/({fmt(P)}−{fmt(D)})", t1, dec),
        paso("Tiempo total del ciclo", "t = Q*/D", f"{fmt(q)}/{fmt(D)}", t, dec),
        paso("Tiempo con inventario", "t2 = IM/D", f"{fmt(im)}/{fmt(D)}", t2, dec),
        paso("Tiempo de faltante", "t3 = S*/D", f"{fmt(s)}/{fmt(D)}", t3, dec),
        paso("Tiempo produciendo para reponer faltante", "t4 = S*/(P−D)", f"{fmt(s)}/({fmt(P)}−{fmt(D)})", t4, dec),
    ])

    def costo(Q):
        ratio = s / q
        maximo, deficit = Q * f - Q * ratio, Q * ratio
        return C1 * D + C2 * D / Q + (C3 * maximo**2 + C4 * deficit**2) / (2 * Q * f)

    ct, cv = costo(q), costo(q) - C1 * D
    pasos.extend([
        paso("Costo variable", "Cv = C2·D/Q + (C3·IM² + C4·S²)/(2·Q·f)", f"{fmt(C2)}·{fmt(D)}/{fmt(q)} + ({fmt(C3)}·{fmt(im)}² + {fmt(C4)}·{fmt(s)}²)/(2·{fmt(q)}·{fmt(f)})", cv, dec),
        paso("Costo total anual", "CT = C1·D + Cv", f"{fmt(C1)}·{fmt(D)} + {fmt(cv)}", ct, dec),
    ])
    adv = ["Las expresiones de Q*, S* y CT difieren respecto al formulario de clase; se aplican las fórmulas corregidas."]
    return redondear({"modelo": "eop_deficit", "resultados": {"Q": q, "S": s, "faltante_max": s, "IM": im, "t1": t1,
                      "t2": t2, "t3": t3, "t4": t4, "t": t, "Cv": cv, "CT": ct},
                      "pasos": pasos, "tabla": None, "curva_costo": curva_costo(costo, q), "advertencias": adv}, dec)
