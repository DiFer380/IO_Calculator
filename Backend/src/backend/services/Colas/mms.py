from math import factorial


def calcular(datos, rho: float) -> dict:
    lamda, mu, s = datos.lamda, datos.mu, datos.servidores
    r = lamda / mu

    suma_finita = sum((r**n) / factorial(n) for n in range(s))
    termino_s = (r**s) / factorial(s) * (1 / (1 - rho))
    p0 = 1 / (suma_finita + termino_s)

    lq = (p0 * (r**s) * rho) / (factorial(s) * (1 - rho) ** 2)
    l = lq + r
    wq = lq / lamda
    w = wq + 1 / mu

    terminos_suma = " + ".join(f"({r:.4f})^{n}/{n}!" for n in range(s))

    pasos = [
        {
            "titulo": "Verificar estabilidad",
            "formula": "ρ = λ / (Sμ)",
            "sustitucion": f"ρ = {lamda} / ({s} × {mu})",
            "resultado": f"ρ = {rho:.4f} (estable)",
        },
        {
            "titulo": "Probabilidad de sistema vacío (P0)",
            "formula": "P0 = 1 / [ Σ (λ/μ)ⁿ/n!, n=0..S-1  +  (1/S!)(λ/μ)^S · 1/(1-ρ) ]",
            "sustitucion": (
                f"P0 = 1 / [ {terminos_suma} + (1/{s}!)({r:.4f})^{s} × 1/(1-{rho:.4f}) ]"
            ),
            "resultado": f"P0 = {p0:.4f}",
        },
        {
            "titulo": "Clientes en cola (Lq)",
            "formula": "Lq = P0 (λ/μ)^S ρ / (S! (1-ρ)²)",
            "sustitucion": (
                f"Lq = {p0:.4f} × ({r:.4f})^{s} × {rho:.4f} / ({s}! × (1-{rho:.4f})²)"
            ),
            "resultado": f"Lq = {lq:.4f}",
        },
        {
            "titulo": "Clientes en el sistema (L)",
            "formula": "L = Lq + λ/μ",
            "sustitucion": f"L = {lq:.4f} + {r:.4f}",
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
    ]

    return {
        "rho": rho,
        "l": l,
        "lq": lq,
        "w": w,
        "wq": wq,
        "p0": p0,
        "pasos": pasos,
    }
