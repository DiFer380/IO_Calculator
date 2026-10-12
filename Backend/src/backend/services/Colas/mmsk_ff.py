from backend.services.Colas.comun import calcular_costos

from math import factorial


def calcular(datos, rho: float) -> dict:  # N = tamaño de población
    lamda, mu, s, n_poblacion = datos.lamda, datos.mu, datos.servidores, datos.tamano_poblacion
    decimales = datos.decimales

    def combinatoria(n):
        return factorial(n_poblacion) / (factorial(n_poblacion - n) * factorial(n))

    def combinatoria_multiservidor(n):
        return factorial(n_poblacion) / (factorial(n_poblacion - n) * factorial(s) * s ** (n - s))

    suma_1 = sum(combinatoria(n) * (lamda / mu) ** n for n in range(0, s))
    suma_2 = sum(combinatoria_multiservidor(n) * (lamda / mu) ** n for n in range(s, n_poblacion + 1))
    p0 = 1 / (suma_1 + suma_2)

    pn_raw = {}
    for n in range(0, n_poblacion + 1):
        if n < s:
            pn_raw[n] = combinatoria(n) * (lamda / mu) ** n * p0
        else:
            pn_raw[n] = combinatoria_multiservidor(n) * (lamda / mu) ** n * p0

    lq = sum((n - s) * pn_raw[n] for n in range(s, n_poblacion + 1))

    suma_n_pn = sum(n * pn_raw[n] for n in range(0, s))
    suma_pn = sum(pn_raw[n] for n in range(0, s))
    l = suma_n_pn + lq + s * (1 - suma_pn)

    lambda_efectiva = lamda * (n_poblacion - l)
    w = l / lambda_efectiva
    wq = lq / lambda_efectiva
    num_probabilidades = getattr(datos, "num_probabilidades", None)
    tope = n_poblacion + 1 if not num_probabilidades else min(num_probabilidades, n_poblacion + 1)
    pn = [{"n": n, "valor": round(pn_raw[n], decimales)} for n in range(0, tope)]

    pasos = [
        {
            "titulo": "Probabilidad de sistema vacío (P0)",
            "formula": "P0 = 1 / [ Σ_{n=0}^{S-1} N!/((N-n)!n!)·(λ/μ)ⁿ + Σ_{n=S}^{N} N!/((N-n)!S!S^(n-S))·(λ/μ)ⁿ ]",
            "sustitucion": (
                f"P0 = 1 / [ Σ_{{n=0}}^{{{s-1}}} {n_poblacion}! / (({n_poblacion}-n)!·n!) · ({lamda}/{mu})^n + Σ_{{n={s}}}^{{{n_poblacion}}} {n_poblacion}! / (({n_poblacion}-n)!·{s}!·{s}^(n-{s})) · ({lamda}/{mu})^n ]"
            ),
            "resultado": f"P0 = {p0:.{decimales}f}",
        },
        {
            "titulo": "Clientes en cola (Lq)",
            "formula": "Lq = Σ_{n=S}^{N} (n-S)·Pn",
            "sustitucion": (
                f"Lq = Σ_{{n={s}}}^{{{n_poblacion}}} (n-{s})·P_n"
            ),
            "resultado": f"Lq = {lq:.{decimales}f}",
        },
        {
            "titulo": "Clientes en el sistema (L)",
            "formula": "L = Σ n·Pn (n<S) + Lq + S·(1 - Σ Pn (n<S))",
            "sustitucion": f"L = {suma_n_pn:.{decimales}f} + {lq:.{decimales}f} + {s}·(1 - {suma_pn:.{decimales}f})",
            "resultado": f"L = {l:.{decimales}f}",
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
        datos, l=l, lq=lq, wq=wq, lambda_efectiva=lambda_efectiva, servidores=s, simbolo_lambda="λ̄"
    )
    pasos += pasos_costos

    return {
        "modelo": "mmsk_ff",
        "parametros": {
            "lambda": lamda,
            "mu": mu,
            "servidores": s,
            "capacidad_sistema": None,
            "tamano_poblacion": n_poblacion,
            "orden_erlang": None,
            "varianza_servicio": None,
        },
        "metricas": {
            "rho": round(lamda / (s * mu), decimales),  # informativo, no factor de estabilidad aquí
            "P0": round(p0, decimales),
            "L": round(l, decimales),
            "Lq": round(lq, decimales),
            "W": round(w, decimales),
            "Wq": round(wq, decimales),
            "lambda_efectiva": round(lambda_efectiva, decimales),
            "probabilidad_sistema_lleno": round(pn_raw[n_poblacion], decimales),
            "probabilidad_espera": None,
            "utilizacion_porcentual": None,
        },
        "distribucion_probabilidades": pn,
        "pasos": pasos,
        "costos": costos,
    }