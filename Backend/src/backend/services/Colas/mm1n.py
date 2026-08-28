def calcular(datos, rho: float) -> dict:
    lamda, mu, k = datos.lamda, datos.mu, datos.capacidad

    if k is None or k < 1:
        raise ValueError("El modelo M/M/1/N requiere una capacidad N mayor o igual a 1.")

    caso_unitario = abs(rho - 1) < 1e-9

    if caso_unitario:
        p0 = 1 / (k + 1)
        pn = p0
        l = k / 2
    elif rho < 1:
        cola = 1 - rho ** (k + 1)
        p0 = (1 - rho) / cola
        pn = p0 * rho**k
        l = rho / (1 - rho) - ((k + 1) * rho ** (k + 1)) / cola
    else:
        q = 1 / rho
        cola = 1 - q ** (k + 1)
        p0 = (rho - 1) * q ** (k + 1) / cola
        pn = (1 - q) / cola
        l = rho / (1 - rho) + (k + 1) / cola

    lq = l - (1 - p0)
    lamda_efectiva = lamda * (1 - pn)
    w = l / lamda_efectiva
    wq = lq / lamda_efectiva

    pasos = [
        {
            "titulo": "Factor de utilización",
            "formula": "ρ = λ / μ",
            "sustitucion": f"ρ = {lamda} / {mu}",
            "resultado": f"ρ = {rho:.4f} (la capacidad N = {k} acota la cola, ρ ≥ 1 es válido)",
        },
    ]

    if caso_unitario:
        pasos += [
            {
                "titulo": "Probabilidad de sistema vacío (P0)",
                "formula": "Pn = 1 / (N + 1)   para todo n   (caso ρ = 1)",
                "sustitucion": f"P0 = 1 / ({k} + 1)",
                "resultado": f"P0 = {p0:.4f}",
            },
            {
                "titulo": "Probabilidad de rechazo (PN)",
                "formula": "PN = 1 / (N + 1)",
                "sustitucion": f"PN = 1 / ({k} + 1)",
                "resultado": f"PN = {pn:.4f}",
            },
            {
                "titulo": "Clientes en el sistema (L)",
                "formula": "L = N / 2   (caso ρ = 1)",
                "sustitucion": f"L = {k} / 2",
                "resultado": f"L = {l:.4f}",
            },
        ]
    else:
        pasos += [
            {
                "titulo": "Probabilidad de sistema vacío (P0)",
                "formula": "P0 = (1 - ρ) / (1 - ρ^(N+1))",
                "sustitucion": f"P0 = (1 - {rho:.4f}) / (1 - {rho:.4f}^{k + 1})",
                "resultado": f"P0 = {p0:.4f}",
            },
            {
                "titulo": "Probabilidad de rechazo (PN)",
                "formula": "PN = P0 · ρ^N",
                "sustitucion": f"PN = {p0:.4f} · {rho:.4f}^{k}",
                "resultado": f"PN = {pn:.4f}",
            },
            {
                "titulo": "Clientes en el sistema (L)",
                "formula": "L = ρ/(1 - ρ) - (N+1)ρ^(N+1) / (1 - ρ^(N+1))",
                "sustitucion": f"L = {rho:.4f}/(1 - {rho:.4f}) - ({k}+1)·{rho:.4f}^{k + 1} / (1 - {rho:.4f}^{k + 1})",
                "resultado": f"L = {l:.4f}",
            },
        ]

    pasos += [
        {
            "titulo": "Clientes en cola (Lq)",
            "formula": "Lq = L - (1 - P0)",
            "sustitucion": f"Lq = {l:.4f} - (1 - {p0:.4f})",
            "resultado": f"Lq = {lq:.4f}",
        },
        {
            "titulo": "Tasa de llegada efectiva (λ̄)",
            "formula": "λ̄ = λ(1 - PN)",
            "sustitucion": f"λ̄ = {lamda}(1 - {pn:.4f})",
            "resultado": f"λ̄ = {lamda_efectiva:.4f}",
        },
        {
            "titulo": "Tiempo en el sistema (W)",
            "formula": "W = L / λ̄",
            "sustitucion": f"W = {l:.4f} / {lamda_efectiva:.4f}",
            "resultado": f"W = {w:.4f}",
        },
        {
            "titulo": "Tiempo en cola (Wq)",
            "formula": "Wq = Lq / λ̄",
            "sustitucion": f"Wq = {lq:.4f} / {lamda_efectiva:.4f}",
            "resultado": f"Wq = {wq:.4f}",
        },
    ]

    return {
        "rho": rho,
        "l": l,
        "lq": lq,
        "w": w,
        "wq": wq,
        "p0": p0,
        "pn": pn,
        "pasos": pasos
    }
