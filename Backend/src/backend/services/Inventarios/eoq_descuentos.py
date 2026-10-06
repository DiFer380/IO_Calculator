import math

from .comun import fmt, paso, redondear


def resolver(req):
    dec = req.decimales
    intervalos = sorted(req.intervalos, key=lambda x: x.minimo)
    tabla, pasos = [], []
    for intervalo in intervalos:
        q_prima = math.sqrt(2 * req.D * req.C2 / (req.i * intervalo.C1))
        q_ajustada = max(intervalo.minimo, q_prima)
        if intervalo.maximo is not None:
            q_ajustada = min(q_ajustada, intervalo.maximo)
        costo_almacenamiento = req.i * intervalo.C1
        ct = intervalo.C1 * req.D + req.C2 * req.D / q_ajustada + costo_almacenamiento * q_ajustada / 2
        fila = {"minimo": intervalo.minimo, "maximo": intervalo.maximo, "C1": intervalo.C1,
                "Q_prima": q_prima, "Q_ajustada": q_ajustada, "CT": ct}
        tabla.append(fila)
        limite = "∞" if intervalo.maximo is None else fmt(intervalo.maximo)
        pasos.extend([
            paso(f"Q_prima del intervalo [{fmt(intervalo.minimo)}, {limite}]",
                 "Q' = √[2·D·C2/(i·C1)]",
                 f"√[2·{fmt(req.D)}·{fmt(req.C2)}/({fmt(req.i)}·{fmt(intervalo.C1)})]",
                     q_prima, dec),
            paso(f"Q_ajustada del intervalo [{fmt(intervalo.minimo)}, {limite}]",
                 "Q'' = ajustar Q' al intervalo",
                 f"ajustar {fmt(q_prima)} al intervalo [{fmt(intervalo.minimo)}, {limite}]",
                 q_ajustada, dec),
            paso(f"CT del intervalo [{fmt(intervalo.minimo)}, {limite}]",
                 "CT = C1·D + C2·D/Q + i·C1·Q/2",
                 f"{fmt(intervalo.C1)}·{fmt(req.D)} + {fmt(req.C2)}·{fmt(req.D)}/{fmt(q_ajustada)} + {fmt(req.i)}·{fmt(intervalo.C1)}·{fmt(q_ajustada)}/2",
                 ct, dec),
        ])
    optimo = min(tabla, key=lambda fila: fila["CT"])
    pasos.append(paso("Intervalo de costo mínimo", "arg min CT por intervalo",
                      f"mínimo entre CT = {', '.join(fmt(fila['CT']) for fila in tabla)}",
                      optimo["CT"], dec))
    return redondear({"modelo": "eoq_descuentos", "resultados": {"Q": optimo["Q_ajustada"], "CT": optimo["CT"], "C1": optimo["C1"]},
                      "pasos": pasos, "tabla": tabla, "curva_costo": None, "advertencias": []}, dec)
