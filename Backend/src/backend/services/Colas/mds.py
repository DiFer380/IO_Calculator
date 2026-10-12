from backend.services.Colas.comun import calcular_costos


def calcular(datos, rho: float) -> dict:
    """M/D/s según la fórmula del curso (Pollaczek-Khintchine con σ² = 0).

    OJO: Lq = λ² / (2μ(μ-λ)) no depende de S. Es la fórmula de las
    diapositivas (mds.pdf), no una solución exacta de M/D/s con S > 1,
    que no tiene fórmula cerrada. Aquí rho = λ/μ.
    """
    lamda, mu, s = datos.lamda, datos.mu, datos.servidores
    decimales = datos.decimales

    lq = lamda**2 / (2 * mu * (mu - lamda))
    wq = lq / lamda
    w = wq + 1 / mu
    l = lamda * w

    pasos = [
        {
            "titulo": "Verificar estabilidad",
            "formula": "ρ = λ / μ",
            "sustitucion": f"ρ = {lamda} / {mu}",
            "resultado": f"ρ = {rho:.{decimales}f} (estable)",
        },
        {
            "titulo": "Clientes en cola (Lq) — servicio determinístico (σ² = 0)",
            "formula": "Lq = λ² / (2μ(μ - λ))",
            "sustitucion": f"Lq = {lamda}² / (2 × {mu} × ({mu} - {lamda}))",
            "resultado": f"Lq = {lq:.{decimales}f}",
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
            "titulo": "Clientes en el sistema (L)",
            "formula": "L = λ · W",
            "sustitucion": f"L = {lamda} × {w:.{decimales}f}",
            "resultado": f"L = {l:.{decimales}f}",
        },
    ]

    costos, pasos_costos = calcular_costos(
        datos, l=l, lq=lq, wq=wq, lambda_efectiva=lamda, servidores=s
    )
    pasos += pasos_costos

    return {
        "modelo": "mds",
        "parametros": {
            "lambda": lamda,
            "mu": mu,
            "servidores": s,
            "capacidad_sistema": None,
            "tamano_poblacion": None,
            "orden_erlang": None,
            "varianza_servicio": None,
        },
        "metricas": {
            "rho": round(rho, decimales),
            "P0": None,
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
