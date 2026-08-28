def calcular(datos, rho: float) -> dict:
    lamda, mu, sigma = datos.lamda, datos.mu, datos.sigma

    if sigma is None or sigma < 0:
        raise ValueError("El modelo M/G/1 requiere la desviación estándar σ del tiempo de servicio (σ ≥ 0).")

    lq = (lamda**2 * sigma**2 + rho**2) / (2 * (1 - rho))
    l = lq + rho
    wq = lq / lamda
    w = wq + 1 / mu
    p0 = 1 - rho

    pasos = [
        {
            "titulo": "Verificar estabilidad",
            "formula": "ρ = λ / μ",
            "sustitucion": f"ρ = {lamda} / {mu}",
            "resultado": f"ρ = {rho:.4f} (estable)",
        },
        {
            "titulo": "Clientes en cola (Lq) — fórmula de Pollaczek-Khintchine",
            "formula": "Lq = (λ²σ² + ρ²) / (2(1 - ρ))",
            "sustitucion": f"Lq = ({lamda}² · {sigma}² + {rho:.4f}²) / (2(1 - {rho:.4f}))",
            "resultado": f"Lq = {lq:.4f}",
        },
        {
            "titulo": "Clientes en el sistema (L)",
            "formula": "L = Lq + ρ",
            "sustitucion": f"L = {lq:.4f} + {rho:.4f}",
            "resultado": f"L = {l:.4f}",
        },
        {
            "titulo": "Tiempo en cola (Wq)",
            "formula": "Wq = Lq / λ",
            "sustitucion": f"Wq = {lq:.4f} / {lamda}",
            "resultado": f"Wq = {wq:.4f}",
        },
        {
            "titulo": "Tiempo en el sistema (W)",
            "formula": "W = Wq + 1/μ",
            "sustitucion": f"W = {wq:.4f} + 1/{mu}",
            "resultado": f"W = {w:.4f}",
        },
        {
            "titulo": "Probabilidad de sistema vacío (P0)",
            "formula": "P0 = 1 - ρ",
            "sustitucion": f"P0 = 1 - {rho:.4f}",
            "resultado": f"P0 = {p0:.4f}",
        },
    ]

    return {
        "rho": rho,
        "l": l,
        "lq": lq,
        "w": w,
        "wq": wq,
        "p0": p0,
        "pasos": pasos
    }
