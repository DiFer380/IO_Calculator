import math

from .comun import fmt as fmt_base, paso, paso_latex, redondear


def casos(filas):
    return r"\begin{cases} " + r" \\ ".join(f"{v} & {c}" for v, c in filas) + r" \end{cases}"


def paso_ajuste(k, q_prima, minimo, maximo, q_ajustada, dec):
    """Q'' como función por partes de Q', con las condiciones sustituidas y el caso que aplica marcado."""
    fmt = lambda x: fmt_base(x, dec)
    qp, mn = fmt(q_prima), fmt(minimo)
    mx = None if maximo is None else fmt(maximo)
    abajo, arriba = q_prima < minimo, maximo is not None and q_prima > maximo
    # Mismo formato que la presentación de clase; el último intervalo no tiene límite superior.
    rango = rf"[{mn}, \infty)" if mx is None else f"[{mn}, {mx}]"
    marca = lambda si: r"\;\checkmark" if si else ""
    general = [(r"\text{Límite inferior}", rf"\text{{Sí }} Q'_{{{k}}} \le \text{{límite inferior}}"),
               (f"Q'_{{{k}}}", rf"\text{{Sí }} Q'_{{{k}}} \text{{ está en el intervalo}}")]
    sustituida = [(mn, rf"\text{{Sí }} {qp} \le {mn}" + marca(abajo)),
                  (qp, rf"\text{{Sí }} {qp} \in {rango}" + marca(not (abajo or arriba)))]
    if mx is not None:
        general.append((r"\text{Límite superior}", rf"\text{{Sí }} Q'_{{{k}}} \ge \text{{límite superior}}"))
        sustituida.append((mx, rf"\text{{Sí }} {qp} \ge {mx}" + marca(arriba)))
    if abajo:
        detalle = (f"Q' = {qp} es menor que el mínimo del intervalo ({mn}). Para obtener este precio hay que pedir "
                   f"al menos {mn} unidades, y como CT crece al alejarse de Q', el mejor lote factible es el mínimo: Q'' = {mn}.")
    elif arriba:
        detalle = (f"Q' = {qp} supera el máximo del intervalo ({mx}). Con este precio no se pueden pedir más de {mx} "
                   f"unidades, y como CT crece al alejarse de Q', el mejor lote factible es el máximo: Q'' = {mx}.")
    else:
        detalle = f"Q' = {qp} cae dentro del intervalo [{mn}, {'∞' if mx is None else mx}], así que es factible tal cual: Q'' = Q' = {qp}."
    return paso_latex("Lote ajustado al intervalo", "Q'' = ajustar Q' al intervalo",
                      f"ajustar {qp} al intervalo [{mn}, {'∞' if mx is None else mx}]", q_ajustada, dec,
                      f"Q''_{{{k}}} = " + casos(general), f"Q''_{{{k}}} = " + casos(sustituida), k - 1, detalle)


def resolver(req):
    dec = req.decimales
    fmt = lambda x: fmt_base(x, dec)
    D, C2 = req.D, req.C2
    intervalos = sorted(req.intervalos, key=lambda x: x.minimo)
    tabla, pasos = [], []
    for k, intervalo in enumerate(intervalos, 1):
        C1, g = intervalo.C1, k - 1
        if req.C3 is not None:
            C3 = req.C3
        else:
            C3 = req.i * C1
            pasos.append(paso_latex("Costo de mantener con el precio del intervalo", "C3 = i·C1",
                                    f"{fmt(req.i)}·{fmt(C1)}", C3, dec,
                                    rf"C_{{3,{k}}} = i \cdot C_{{1,{k}}}", rf"C_{{3,{k}}} = {fmt(req.i)} \cdot {fmt(C1)}", g))
        q_prima = math.sqrt(2 * D * C2 / C3)
        q_ajustada = max(intervalo.minimo, q_prima)
        if intervalo.maximo is not None:
            q_ajustada = min(q_ajustada, intervalo.maximo)
        ct = C1 * D + C2 * D / q_ajustada + C3 * q_ajustada / 2
        tabla.append({"minimo": intervalo.minimo, "maximo": intervalo.maximo, "C1": C1, "C3": C3,
                      "Q_prima": q_prima, "Q_ajustada": q_ajustada, "CT": ct})
        qa = fmt(q_ajustada)
        pasos.extend([
            paso_latex("Lote óptimo sin restricción", "Q' = √[2·D·C2/C3]",
                       f"√[2·{fmt(D)}·{fmt(C2)}/{fmt(C3)}]", q_prima, dec,
                       rf"Q'_{{{k}}} = \sqrt{{\dfrac{{2 D C_2}}{{C_{{3,{k}}}}}}}",
                       rf"Q'_{{{k}}} = \sqrt{{\dfrac{{2({fmt(D)})({fmt(C2)})}}{{{fmt(C3)}}}}}", g),
            paso_ajuste(k, q_prima, intervalo.minimo, intervalo.maximo, q_ajustada, dec),
            paso_latex("Costo total con el lote ajustado", "CT = C1·D + C2·D/Q'' + C3·Q''/2",
                       f"{fmt(C1)}·{fmt(D)} + {fmt(C2)}·{fmt(D)}/{qa} + {fmt(C3)}·{qa}/2", ct, dec,
                       rf"CT_{{{k}}} = C_{{1,{k}}} D + \dfrac{{C_2 D}}{{Q''_{{{k}}}}} + \dfrac{{C_{{3,{k}}} Q''_{{{k}}}}}{{2}}",
                       rf"CT_{{{k}}} = ({fmt(C1)})({fmt(D)}) + \dfrac{{({fmt(C2)})({fmt(D)})}}{{{qa}}} + \dfrac{{({fmt(C3)})({qa})}}{{2}}", g),
        ])
    optimo = min(range(len(tabla)), key=lambda j: tabla[j]["CT"])
    pasos.append(paso("Intervalo de costo mínimo", "arg min CT por intervalo",
                      f"mínimo entre CT = {', '.join(fmt(fila['CT']) for fila in tabla)}",
                      tabla[optimo]["CT"], dec))
    fila = tabla[optimo]
    return redondear({"modelo": "eoq_descuentos", "resultados": {"Q": fila["Q_ajustada"], "CT": fila["CT"], "C1": fila["C1"]},
                      "optimo": optimo, "pasos": pasos, "tabla": tabla, "curva_costo": None, "advertencias": []}, dec)
