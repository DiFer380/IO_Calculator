def calcular(datos, rho: float) -> dict:
    lamda, mu = datos.lamda, datos.mu
    l = lamda / (mu - lamda)
    lq = (lamda**2) / (mu * (mu - lamda))
    w = 1 / (mu - lamda)
    wq = rho / (mu - lamda)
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
            "titulo": "Clientes en el sistema (L)",
            "formula": "L = λ / (μ - λ)",
            "sustitucion": f"L = {lamda} / ({mu} - {lamda})",
            "resultado": f"L = {l:.{decimales}f}",
        },
        {
            "titulo": "Clientes en cola (Lq)",
            "formula": "Lq = λ² / (μ(μ - λ))",
            "sustitucion": f"Lq = {lamda}² / ({mu}({mu} - {lamda}))",
            "resultado": f"Lq = {lq:.{decimales}f}",
        },
        {
            "titulo": "Tiempo en el sistema (W)",
            "formula": "W = 1 / (μ - λ)",
            "sustitucion": f"W = 1 / ({mu} - {lamda})",
            "resultado": f"W = {w:.{decimales}f}",
        },
        {
            "titulo": "Tiempo en cola (Wq)",
            "formula": "Wq = ρ / (μ - λ)",
            "sustitucion": f"Wq = {rho:.{decimales}f} / ({mu} - {lamda})",
            "resultado": f"Wq = {wq:.{decimales}f}",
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