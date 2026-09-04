from backend.services.Colas.comun import calcular_costos

def calcular(datos, rho: float) -> dict:
    lamda, mu = datos.lamda, datos.mu
    decimales = datos.decimales
    num_probabilidades = getattr(datos, "num_probabilidades", None) or 10

    p0 = 1 - rho
    l = lamda / (mu - lamda)
    lq = (lamda**2) / (mu * (mu - lamda))
    w = 1 / (mu - lamda)
    wq = rho / (mu - lamda)

    pn = [
        {"n": n, "valor": round((1-rho) * rho**n, decimales)}
        for n in range(num_probabilidades)
    ]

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
        {
            "titulo": "Distribución de probabilidades",
            "formula": "Pn = (1 - ρ) · ρⁿ",
            "sustitucion": f"Pn = (1 - {rho:.{decimales}f}) · {rho:.{decimales}f}ⁿ",
            "resultado": f"Calculado para n = 0 hasta {num_probabilidades - 1}",
        },
    ]

    costos, pasos_costos = calcular_costos(
        datos, l=l, lq=lq, wq=wq, lambda_efectiva=lamda, servidores=1
    )
    pasos += pasos_costos

    return {
        "modelo": "mm1",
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
        "distribucion_probabilidades": pn,
        "pasos": pasos,
        "costos": costos,
    }