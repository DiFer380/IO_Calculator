from backend.services.Colas.comun import calcular_costos

from math import factorial


def calcular(datos, rho: float) -> dict:
    lamda, mu, s, k = datos.lamda, datos.mu, datos.servidores, datos.capacidad_sistema
    decimales = datos.decimales
    num_probabilidades = getattr(datos, "num_probabilidades", None)


    caso_unitario = abs(rho - 1) < 1e-9

    suma_1 = sum((lamda / mu) ** n / factorial(n) for n in range(0, s + 1))
    if caso_unitario:
        suma_2 = float(k - s)
    else:
        suma_2 = sum((lamda / (mu * s)) ** (n - s) for n in range(s + 1, k + 1))
    p0 = 1 / (suma_1 + ((lamda / mu) ** s / factorial(s)) * suma_2)

    pn_raw = {}
    for n in range(0, k + 1):
        if n <= s:
            pn_raw[n] = ((lamda / mu) ** n / factorial(n)) * p0
        else:
            pn_raw[n] = ((lamda / mu) ** n / (factorial(s) * s ** (n - s))) * p0

    if caso_unitario:
        m = k - s
        lq = (p0 * (lamda / mu) ** s / factorial(s)) * (m * (m + 1) / 2)
    else:
        lq = (
            (p0 * (lamda / mu) ** s * rho)
            / (factorial(s) * (1 - rho) ** 2)
            * (1 - rho ** (k - s) - (k - s) * rho ** (k - s) * (1 - rho))
        )

    suma_n_pn = sum(n * pn_raw[n] for n in range(0, s))
    suma_pn = sum(pn_raw[n] for n in range(0, s))
    l = suma_n_pn + lq + s * (1 - suma_pn)

    lambda_efectiva = lamda * (1 - pn_raw[k])
    w = l / lambda_efectiva
    wq = lq / lambda_efectiva

    tope = k + 1 if not num_probabilidades else min(num_probabilidades, k + 1)
    pn = [{"n": n, "valor": round(pn_raw[n], decimales)} for n in range(tope)]

    pasos = [
        {
            "titulo": "Factor de utilización",
            "formula": "ρ = λ / (S·μ)",
            "sustitucion": f"ρ = {lamda} / ({s}·{mu})",
            "resultado": f"ρ = {rho:.{decimales}f}",
        },
        {
            "titulo": "Probabilidad de sistema vacío (P0)",
            "formula": "P0 = 1 / [ Σ_{n=0}^{S} (λ/μ)ⁿ/n! + (λ/μ)^S/S! · Σ_{n=S+1}^{K} (λ/(μS))^(n-S) ]",
            "sustitucion": (
                f"P0 = 1 / [ Σ_{{n=0}}^{{{s}}} ({lamda}/{mu})^n / n! + ({lamda}/{mu})^{s} / {s}! · Σ_{{n={s}+1}}^{{{k}}} ({lamda}/({mu}·{s}))^(n-{s}) ]"
            ),
            "resultado": f"P0 = {p0:.{decimales}f}",
        },
    ]

    if caso_unitario:
        pasos.append(
            {
                "titulo": "Clientes en cola (Lq) — caso ρ = 1",
                "formula": "Lq = [P0·(λ/μ)^S / S!] · [(K-S)(K-S+1)/2]",
                "sustitucion": (
                    f"Lq = [{p0:.{decimales}f} · ({lamda}/{mu})^{s} / {s}!] · [({k}-{s})({k}-{s}+1)/2]"
                ),
                "resultado": f"Lq = {lq:.{decimales}f}",
            }
        )
    else:
        pasos.append(
            {
                "titulo": "Clientes en cola (Lq)",
                "formula": "Lq = [P0·(λ/μ)^S·ρ] / [S!·(1-ρ)²] · [1 - ρ^(K-S) - (K-S)ρ^(K-S)(1-ρ)]",
                "sustitucion": (
                    f"Lq = {p0:.{decimales}f} · ({lamda}/{mu})^{s} · {rho:.{decimales}f} / ({s}!·(1-{rho:.{decimales}f})²) · [1 - {rho:.{decimales}f}^{k-s} - ({k-s})·{rho:.{decimales}f}^{k-s}·(1-{rho:.{decimales}f})]"
                ),
                "resultado": f"Lq = {lq:.{decimales}f}",
            }
        )

    pasos.extend([
        {
            "titulo": "Clientes en el sistema (L)",
            "formula": "L = Σ n·Pn (n<S) + Lq + S·(1 - Σ Pn (n<S))",
            "sustitucion": f"L = {suma_n_pn:.{decimales}f} + {lq:.{decimales}f} + {s}·(1 - {suma_pn:.{decimales}f})",
            "resultado": f"L = {l:.{decimales}f}",
        },
        {
            "titulo": "Tasa de llegada efectiva",
            "formula": "λ̄ = λ·(1 - P_K)",
            "sustitucion": f"λ̄ = {lamda}·(1 - {pn_raw[k]:.{decimales}f})",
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
    ])

    costos, pasos_costos = calcular_costos(
        datos, l=l, lq=lq, wq=wq, lambda_efectiva=lambda_efectiva, servidores=s, simbolo_lambda="λ̄",
        lamda=lamda, probabilidad_perdida=pn_raw[k],
    )
    pasos += pasos_costos

    return {
        "modelo": "mmsk",
        "parametros": {
            "lambda": lamda,
            "mu": mu,
            "servidores": s,
            "capacidad_sistema": k,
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
            "lambda_efectiva": round(lambda_efectiva, decimales),
            "probabilidad_sistema_lleno": round(pn_raw[k], decimales),
            "probabilidad_espera": None,
            "utilizacion_porcentual": round(rho * 100, decimales),
        },
        "distribucion_probabilidades": pn,
        "pasos": pasos,
        "costos": costos,
    }