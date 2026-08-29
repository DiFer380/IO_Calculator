def calcular(datos, rho: float) -> dict:
    lamda, mu = datos.lamda, datos.mu

    lq = rho**2 / (2 * (1 - rho))
    l = lq + rho
    wq = lq / lamda
    w = wq + 1 / mu
    p0 = 1 - rho

    decimales = datos.decimales

    pasos = [
        {
            "titulo": "Verificar estabilidad",
            "formula": "ρ = λ / μ",
            "sustitucion": f"ρ = {lamda} / {mu}",
            "resultado": f"ρ = {rho:.{decimales}f} (estable)",
        },
        {
            "titulo": "Clientes en cola (Lq) — servicio determinístico (σ = 0)",
            "formula": "Lq = ρ² / (2(1 - ρ))",
            "sustitucion": f"Lq = {rho:.{decimales}f}² / (2(1 - {rho:.{decimales}f}))",
            "resultado": f"Lq = {lq:.{decimales}f}",
        },
        {
            "titulo": "Clientes en el sistema (L)",
            "formula": "L = Lq + ρ",
            "sustitucion": f"L = {lq:.{decimales}f} + {rho:.{decimales}f}",
            "resultado": f"L = {l:.{decimales}f}",
        },
        {
            "titulo": "Tiempo en cola (Wq)",
            "formula": "Wq = Lq / λ",
            "sustitucion": f"Wq = {lq:.{decimales}f} / {lamda}",
            "resultado": f"Wq = {wq:.{decimales}f}",
        },
        {
            "titulo": "Tiempo en el sistema (W)",
            "formula": "W = Wq + 1/μ",
            "sustitucion": f"W = {wq:.{decimales}f} + 1/{mu}",
            "resultado": f"W = {w:.{decimales}f}",
        },
        {
            "titulo": "Probabilidad de sistema vacío (P0)",
            "formula": "P0 = 1 - ρ",
            "sustitucion": f"P0 = 1 - {rho:.{decimales}f}",
            "resultado": f"P0 = {p0:.{decimales}f}",
        },
    ]

    return {
        "rho": round(rho, decimales),
        "l": round(l, decimales),
        "lq": round(lq, decimales),
        "w": round(w, decimales),
        "wq": round(wq, decimales),
        "p0": round(p0, decimales),
        "pasos": pasos
    }
