from backend.services.Colas.comun import calcular_costos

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

    costos, pasos_costos = calcular_costos(
        datos, l=l, lq=lq, wq=wq, lambda_efectiva=lamda, servidores=1
    )
    pasos += pasos_costos

    return {
            "modelo": "md1",
            "parametros": {
                "lambda": lamda,
                "mu": mu,
                "servidores": None,
                "capacidad_sistema": None,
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
                "lambda_efectiva": None,
                "probabilidad_sistema_lleno": None,
                "probabilidad_espera": None,
                "utilizacion_porcentual": round(rho * 100, decimales),
            },
            "distribucion_probabilidades": [],
            "pasos": pasos,
            "costos": costos,
        }
