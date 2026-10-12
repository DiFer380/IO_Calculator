from backend.services.Colas.comun import calcular_costos


def calcular(datos, rho: float) -> dict:
    """M/Ek/s según la fórmula del curso (Pollaczek-Khintchine con σ² = 1/(kμ²)).

    OJO: M/Ek/s con S > 1 no tiene fórmula cerrada exacta; esta es la que
    traen las diapositivas (mEks.pdf), con ρ = λ/(Sμ). Para S = 1 coincide
    con M/Ek/1.
    """
    lamda, mu, s, k = datos.lamda, datos.mu, datos.servidores, datos.orden_erlang
    decimales = datos.decimales

    lq = ((lamda**2) / (k * mu**2) + rho**2) / (2 * (1 - rho))
    wq = lq / lamda
    w = wq + 1 / mu
    l = lamda * w

    pasos = [
        {
            "titulo": "Factor de utilización",
            "formula": "ρ = λ / (Sμ)",
            "sustitucion": f"ρ = {lamda} / ({s} × {mu})",
            "resultado": f"ρ = {rho:.{decimales}f} (estable)",
        },
        {
            "titulo": "Clientes en cola (Lq) — σ² = 1/(kμ²)",
            "formula": "Lq = (λ²/(kμ²) + ρ²) / (2(1 - ρ))",
            "sustitucion": (
                f"Lq = ({lamda}²/({k}·{mu}²) + {rho:.{decimales}f}²) / "
                f"(2(1 - {rho:.{decimales}f}))"
            ),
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
        "modelo": "meks",
        "parametros": {
            "lambda": lamda,
            "mu": mu,
            "servidores": s,
            "capacidad_sistema": None,
            "tamano_poblacion": None,
            "orden_erlang": k,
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
