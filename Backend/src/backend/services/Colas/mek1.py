from backend.services.Colas.comun import calcular_costos

def calcular(datos, rho: float) -> dict:
    lamda, mu, k = datos.lamda, datos.mu, datos.orden_erlang
    decimales = datos.decimales

    p0 = 1 - rho
    lq = ((1 + k) / (2 * k)) * ((lamda ** 2) / (mu * (mu - lamda)))
    wq = ((1 + k) / (2 * k)) * (lamda / (mu * (mu - lamda)))
    w = wq + (1 / mu)
    l = lamda * w

    pasos = [
        {
            "titulo": "Factor de utilización",
            "formula": "ρ = λ / μ",
            "sustitucion": f"ρ = {lamda} / {mu}",
            "resultado": f"ρ = {rho:.{decimales}f} (estable)",
        },
        {
            "titulo": "Probabilidad de sistema vacío (P0)",
            "formula": "P0 = 1 - ρ",
            "sustitucion": f"P0 = 1 - {rho:.{decimales}f}",
            "resultado": f"P0 = {p0:.{decimales}f}",
        },
        {
            "titulo": "Clientes en cola (Lq)",
            "formula": "Lq = (1+k)/(2k) · λ² / (μ(μ-λ))",
            "sustitucion": f"Lq = (1+{k})/(2·{k}) · {lamda}² / ({mu}({mu}-{lamda}))",
            "resultado": f"Lq = {lq:.{decimales}f}",
        },
        {
            "titulo": "Tiempo en cola (Wq)",
            "formula": "Wq = (1+k)/(2k) · λ / (μ(μ-λ))",
            "sustitucion": f"Wq = (1+{k})/(2·{k}) · {lamda} / ({mu}({mu}-{lamda}))",
            "resultado": f"Wq = {wq:.{decimales}f}",
        },
        {
            "titulo": "Tiempo en el sistema (W)",
            "formula": "W = Wq + 1/μ",
            "sustitucion": f"W = {wq:.{decimales}f} + 1/{mu}",
            "resultado": f"W = {w:.{decimales}f}",
        },
        {
            "titulo": "Clientes en el sistema (L)",
            "formula": "L = λ · W",
            "sustitucion": f"L = {lamda} · {w:.{decimales}f}",
            "resultado": f"L = {l:.{decimales}f}",
        },
    ]

    costos, pasos_costos = calcular_costos(
        datos, l=l, lq=lq, wq=wq, lambda_efectiva=lamda, servidores=1
    )
    pasos += pasos_costos

    return {
        "modelo": "mek1",
        "parametros": {
            "lambda": lamda,
            "mu": mu,
            "servidores": None,
            "capacidad_sistema": None,
            "tamano_poblacion": None,
            "orden_erlang": k,
            "varianza_servicio": None,
        },
        "metricas": {
            "rho": round(rho, decimales),
            "P0": round(p0, decimales),
            "L": round(l, decimales),
            "Lq": round(lq, decimales),
            "W": round(w, decimales),
            "Wq": round(wq, decimales),
            "lambda_efectiva": None,
            "probabilidad_sistema_lleno": None,
            "probabilidad_espera": None,
            "utilizacion_porcentual": round(rho * 100, decimales),
        },
        "distribucion_probabilidades": [{"n": 0, "valor": round(p0, decimales)}],
        "pasos": pasos,
        "costos": costos,
    }