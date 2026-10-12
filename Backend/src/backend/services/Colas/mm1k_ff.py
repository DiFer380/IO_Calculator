from backend.services.Colas.comun import calcular_costos

from math import factorial


def calcular(datos, rho: float) -> dict:  # N = tamaño de población
    lamda, mu, n_poblacion = datos.lamda, datos.mu, datos.tamano_poblacion
    decimales = datos.decimales

    suma_p0 = sum(
        (factorial(n_poblacion) / factorial(n_poblacion - n)) * (lamda / mu) ** n
        for n in range(0, n_poblacion + 1)
    )

    p0 = 1 / suma_p0

    pn_raw = {
        n: (factorial(n_poblacion) / factorial(n_poblacion - n)) * (lamda / mu) ** n * p0
        for n in range(0, n_poblacion + 1)
    }

    l = n_poblacion - (mu / lamda) * (1 - p0)
    lq = n_poblacion - ((lamda + mu) / lamda) * (1 - p0)

    lambda_efectiva = lamda * (n_poblacion - l)
    w = l / lambda_efectiva
    wq = lq / lambda_efectiva
    num_probabilidades = getattr(datos, "num_probabilidades", None)
    tope = n_poblacion + 1 if not num_probabilidades else min(num_probabilidades, n_poblacion + 1)
    pn = [{"n": n, "valor": round(pn_raw[n], decimales)} for n in range(0, tope)]

    pasos = [
        {
            "titulo": "Probabilidad de sistema vacío (P0)",
            "formula": "P0 = 1 / Σ_{n=0}^{N} [ N!/(N-n)! · (λ/μ)ⁿ ]",
            "sustitucion": (
                f"P0 = 1 / [ Σ_{{n=0}}^{{{n_poblacion}}} ( {n_poblacion}! / ({n_poblacion}-n)! ) · ({lamda}/{mu})^n ]"
            ),
            "resultado": f"P0 = {p0:.{decimales}f}",
        },
        {
            "titulo": "Clientes en el sistema (L)",
            "formula": "L = N - (μ/λ)·(1 - P0)",
            "sustitucion": f"L = {n_poblacion} - ({mu}/{lamda})·(1 - {p0:.{decimales}f})",
            "resultado": f"L = {l:.{decimales}f}",
        },
        {
            "titulo": "Clientes en cola (Lq)",
            "formula": "Lq = N - ((λ+μ)/λ)·(1 - P0)",
            "sustitucion": f"Lq = {n_poblacion} - (({lamda}+{mu})/{lamda})·(1 - {p0:.{decimales}f})",
            "resultado": f"Lq = {lq:.{decimales}f}",
        },
        {
            "titulo": "Tasa de llegada efectiva",
            "formula": "λ̄ = λ·(N - L)",
            "sustitucion": f"λ̄ = {lamda}·({n_poblacion} - {l:.{decimales}f})",
            "resultado": f"λ̄ = {lambda_efectiva:.{decimales}f}",
        },
        {
            "titulo": "Tiempo en el sistema (W)",
            "formula": "W = L / λ̄",
            "sustitucion": f"W = {l:.{decimales}f} / {lambda_efectiva:.{decimales}f}",
            "resultado": f"W = {w:.{decimales}f}",
        },
        {
            "titulo": "Tiempo en cola (Wq)",
            "formula": "Wq = Lq / λ̄",
            "sustitucion": f"Wq = {lq:.{decimales}f} / {lambda_efectiva:.{decimales}f}",
            "resultado": f"Wq = {wq:.{decimales}f}",
        },
    ]

    costos, pasos_costos = calcular_costos(
        datos, l=l, lq=lq, wq=wq, lambda_efectiva=lambda_efectiva, servidores=1, simbolo_lambda="λ̄"
    )
    pasos += pasos_costos

    return {
        "modelo": "mm1k_ff",
        "parametros": {
            "lambda": lamda,
            "mu": mu,
            "servidores": None,
            "capacidad_sistema": None,
            "tamano_poblacion": n_poblacion,
            "orden_erlang": None,
            "varianza_servicio": None,
        },
        "metricas": {
            "rho": round(lamda / mu, decimales),  # informativo, no es un factor de estabilidad aquí
            "P0": round(p0, decimales),
            "L": round(l, decimales),
            "Lq": round(lq, decimales),
            "W": round(w, decimales),
            "Wq": round(wq, decimales),
            "lambda_efectiva": round(lambda_efectiva, decimales),
            "probabilidad_sistema_lleno": round(pn_raw[n_poblacion], decimales),
            "probabilidad_espera": None,
            "utilizacion_porcentual": None,  # no aplica: no hay un ρ<1 que represente "utilización" aquí
        },
        "distribucion_probabilidades": pn,
        "pasos": pasos,
        "costos": costos,
    }