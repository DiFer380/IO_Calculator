from .comun import fmt, paso, redondear


def resolver(req):
    total = sum(item.demanda * item.costo_unitario for item in req.items)
    if total <= 0:
        raise ValueError("El valor total del inventario debe ser mayor que 0")

    ordenados = sorted(req.items, key=lambda item: item.demanda * item.costo_unitario, reverse=True)
    acumulados, acumulado = [], 0.0
    for item in ordenados:
        acumulado += item.demanda * item.costo_unitario * 100 / total
        acumulados.append(acumulado)
    corte = lambda umbral, desde: min(range(desde, len(acumulados)), key=lambda k: abs(acumulados[k] - umbral))
    fin_a = corte(req.umbral_a, 0)
    fin_b = corte(req.umbral_b, fin_a) if fin_a + 1 < len(acumulados) else fin_a

    cantidades_zona = {zona: 0 for zona in "ABC"}
    valores_zona = {zona: 0.0 for zona in "ABC"}
    tabla = []
    for k, item in enumerate(ordenados):
        valor = item.demanda * item.costo_unitario
        zona = "A" if k <= fin_a else "B" if k <= fin_b else "C"
        cantidades_zona[zona] += 1
        valores_zona[zona] += valor
        tabla.append({"nombre": item.nombre, "demanda": item.demanda, "costo_unitario": item.costo_unitario,
                      "valor_anual": valor, "porcentaje": valor * 100 / total, "acumulado": acumulados[k], "zona": zona})

    n_items = len(ordenados)
    resumen_zonas = {
        zona: {"items": cantidades_zona[zona], "porcentaje_items": cantidades_zona[zona] * 100 / n_items,
               "valor": valores_zona[zona], "porcentaje_valor": valores_zona[zona] * 100 / total}
        for zona in "ABC"
    }
    dec = req.decimales
    valores = "; ".join(f"{item.nombre}: {fmt(item.demanda)}·{fmt(item.costo_unitario)}={fmt(item.demanda * item.costo_unitario)}"
                         for item in req.items)
    orden = " → ".join(f"{fila['nombre']} ({fmt(fila['valor_anual'])})" for fila in tabla)
    porcentajes = "; ".join(f"{fila['nombre']}: {fmt(fila['porcentaje'])}% / acum. {fmt(fila['acumulado'])}%"
                             for fila in tabla)
    zonas = "; ".join(f"{fila['nombre']}: zona {fila['zona']} (acum. {fmt(fila['acumulado'])}%)"
                       for fila in tabla)
    pasos = [
        paso("Valor anual por ítem", "Vi = demanda × costo unitario", valores, total, dec),
        paso("Orden descendente por valor anual", "ordenar Vi de mayor a menor", orden, total, dec),
        paso("Porcentaje y porcentaje acumulado", "%Vi = Vi/valor total × 100", porcentajes, 100, dec),
        paso("Asignación de zonas ABC", "cada zona cierra en el acumulado más cercano a su umbral",
             f"umbral_a={fmt(req.umbral_a)}%; umbral_b={fmt(req.umbral_b)}%; {zonas}", total, dec),
    ]
    return redondear({"modelo": "abc", "resultados": {"valor_total": total, "umbral_a": req.umbral_a,
                      "umbral_b": req.umbral_b, "resumen_zonas": resumen_zonas},
                      "pasos": pasos,
                      "tabla": tabla, "curva_costo": None, "advertencias": []}, dec)
