from backend.services.Colas.comun import calcular_costos

def calcular(datos, rho: float) -> dict:
    lamda, mu, k = datos.lamda, datos.mu, datos.capacidad_sistema

    if k is None or k < 1:
        raise ValueError("El modelo M/M/1/K requiere una capacidad N mayor o igual a 1.")

    caso_unitario = abs(rho - 1) < 1e-9

    decimales = datos.decimales
    num_probabilidades = getattr(datos, "num_probabilidades", None)

    if caso_unitario:
        p0 = 1 / (k + 1)
        pk = p0
        l = k / 2
        pn_raw = {n: p0 for n in range(k + 1)}
    elif rho < 1:
        cola = 1 - rho ** (k + 1)
        p0 = (1 - rho) / cola
        pk = p0 * (rho ** k)
        l = rho / (1 - rho) - ((k + 1) * rho ** (k + 1)) / cola
        pn_raw = {n: p0 * (rho ** n) for n in range(k + 1)}
    else:
        q = 1 / rho
        cola = 1 - q ** (k + 1)
        p0 = (rho - 1) * q ** (k + 1) / cola
        pk = (1 - q) / cola
        l = rho / (1 - rho) + (k + 1) / cola
        pn_raw = {n: p0 * (rho ** n) for n in range(k + 1)}

    lq = l - (1 - p0)
    lamda_efectiva = lamda * (1 - pk)
    w = l / lamda_efectiva
    wq = lq / lamda_efectiva

    tope = k + 1 if not num_probabilidades else min(num_probabilidades, k + 1)
    pn = [{"n": n, "valor": round(pn_raw[n], decimales)} for n in range(tope)]

    pasos = [
        {
            "titulo": "Factor de utilización",
            "formula": "ρ = λ / μ",
            "sustitucion": f"ρ = {lamda} / {mu}",
            "resultado": f"ρ = {rho:.{decimales}f} (la capacidad K = {k} acota la cola, ρ ≥ 1 es válido)",
        },
    ]

    if caso_unitario:
        pasos += [
            {
                "titulo": "Probabilidad de sistema vacío (P0)",
                "formula": "Pn = 1 / (K + 1)   para todo n   (caso ρ = 1)",
                "sustitucion": f"P0 = 1 / ({k} + 1)",
                "resultado": f"P0 = {p0:.{decimales}f}",
            },
            {
                "titulo": "Probabilidad de rechazo (PK)",
                "formula": "PK = 1 / (K + 1)",
                "sustitucion": f"PK = 1 / ({k} + 1)",
                "resultado": f"PK = {pk:.{decimales}f}",
            },
            {
                "titulo": "Clientes en el sistema (L)",
                "formula": "L = K / 2   (caso ρ = 1)",
                "sustitucion": f"L = {k} / 2",
                "resultado": f"L = {l:.{decimales}f}",
            },
        ]
    else:
        pasos += [
            {
                "titulo": "Probabilidad de sistema vacío (P0)",
                "formula": "P0 = (1 - ρ) / (1 - ρ^(K+1))",
                "sustitucion": f"P0 = (1 - {rho:.{decimales}f}) / (1 - {rho:.{decimales}f}^{k + 1})",
                "resultado": f"P0 = {p0:.{decimales}f}",
            },
            {
                "titulo": "Probabilidad de rechazo (PK)",
                "formula": "PK = P0 · ρ^K",
                "sustitucion": f"PK = {p0:.{decimales}f} · {rho:.{decimales}f}^{k}",
                "resultado": f"PK = {pk:.{decimales}f}",
            },
            {
                "titulo": "Clientes en el sistema (L)",
                "formula": "L = ρ/(1 - ρ) - (K+1)ρ^(K+1) / (1 - ρ^(K+1))",
                "sustitucion": f"L = {rho:.{decimales}f}/(1 - {rho:.{decimales}f}) - ({k}+1)·{rho:.{decimales}f}^{k + 1} / (1 - {rho:.{decimales}f}^{k + 1})",
                "resultado": f"L = {l:.{decimales}f}",
            },
        ]

    pasos += [
        {
            "titulo": "Clientes en cola (Lq)",
            "formula": "Lq = L - (1 - P0)",
            "sustitucion": f"Lq = {l:.{decimales}f} - (1 - {p0:.{decimales}f})",
            "resultado": f"Lq = {lq:.{decimales}f}",
        },
        {
            "titulo": "Tasa de llegada efectiva (λ̄)",
            "formula": "λ̄ = λ(1 - PK)",
            "sustitucion": f"λ̄ = {lamda}(1 - {pk:.{decimales}f})",
            "resultado": f"λ̄ = {lamda_efectiva:.{decimales}f}",
        },
        {
            "titulo": "Tiempo en el sistema (W)",
            "formula": "W = L / λ̄",
            "sustitucion": f"W = {l:.{decimales}f} / {lamda_efectiva:.{decimales}f}",
            "resultado": f"W = {w:.{decimales}f}",
        },
        {
            "titulo": "Tiempo en cola (Wq)",
            "formula": "Wq = Lq / λ̄",
            "sustitucion": f"Wq = {lq:.{decimales}f} / {lamda_efectiva:.{decimales}f}",
            "resultado": f"Wq = {wq:.{decimales}f}",
        },
    ]

    costos, pasos_costos = calcular_costos(
        datos, l=l, lq=lq, wq=wq, lambda_efectiva=lamda_efectiva, servidores=1, simbolo_lambda="λ̄",
        lamda=lamda, probabilidad_perdida=pk,
    )
    pasos += pasos_costos

    return {
        "modelo": "mm1k",
        "parametros": {
            "lambda": lamda,
            "mu": mu,
            "servidores": None,
            "capacidad_sistema": k,
            "tamano_poblacion": None,
            "orden_erlang": None,
            "varianza_servicio": None,
        },
        "metricas": {
            "rho": round(rho, decimales),
            "P0": round(p0, decimales),
            "L": round(l, decimales),
            "Lq": round(lq, decimales),
            "W": round(w, decimales),
            "Wq": round(wq, decimales),
            "lambda_efectiva": round(lamda_efectiva, decimales),
            "probabilidad_sistema_lleno": round(pk, decimales),
            "probabilidad_espera": None,
            "utilizacion_porcentual": round(rho * 100, decimales),
        },
        "distribucion_probabilidades": pn,
        "pasos": pasos,
        "costos": costos,
    }
