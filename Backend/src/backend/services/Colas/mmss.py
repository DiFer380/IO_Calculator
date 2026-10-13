from backend.services.Colas.comun import calcular_costos

from math import factorial


def calcular(datos, rho: float) -> dict:
    """M/M/S/S: pérdida de Erlang (S servidores, capacidad = S, sin cola)."""
    lamda, mu, s = datos.lamda, datos.mu, datos.servidores
    decimales = datos.decimales
    num_probabilidades = getattr(datos, "num_probabilidades", None)

    a = lamda / mu

    suma = sum(a ** j / factorial(j) for j in range(0, s + 1))
    pn_raw = {n: (a ** n / factorial(n)) / suma for n in range(0, s + 1)}
    p0 = pn_raw[0]
    b = pn_raw[s]

    lambda_efectiva = lamda * (1 - b)
    l = a * (1 - b)
    lq = 0.0
    w = 1 / mu
    wq = 0.0
    utilizacion = l / s * 100

    tope = s + 1 if not num_probabilidades else min(num_probabilidades, s + 1)
    pn = [{"n": n, "valor": round(pn_raw[n], decimales)} for n in range(tope)]

    pasos = [
        {
            "titulo": "Intensidad de tráfico y factor de utilización",
            "formula": "A = λ / μ ;  ρ = λ / (S·μ)",
            "sustitucion": f"A = {lamda} / {mu} ;  ρ = {lamda} / ({s}·{mu})",
            "resultado": f"A = {a:.{decimales}f} ;  ρ = {rho:.{decimales}f}",
        },
        {
            "titulo": "Probabilidad de sistema vacío (P0)",
            "formula": "P0 = 1 / Σ_{j=0}^{S} (λ/μ)^j / j!",
            "sustitucion": f"P0 = 1 / Σ_{{j=0}}^{{{s}}} ({lamda}/{mu})^j / j!",
            "resultado": f"P0 = {p0:.{decimales}f}",
        },
        {
            "titulo": "Probabilidad de bloqueo (Erlang B)",
            "formula": "B = P_S = [(λ/μ)^S / S!] / Σ_{j=0}^{S} (λ/μ)^j / j!",
            "sustitucion": f"B = [({lamda}/{mu})^{s} / {s}!] / {suma:.{decimales}f}",
            "resultado": f"B = P_{s} = {b:.{decimales}f}",
        },
        {
            "titulo": "Tasa de llegada efectiva",
            "formula": "λ̄ = λ·(1 - B)",
            "sustitucion": f"λ̄ = {lamda}·(1 - {b:.{decimales}f})",
            "resultado": f"λ̄ = {lambda_efectiva:.{decimales}f}",
        },
        {
            "titulo": "Clientes en el sistema (L)",
            "formula": "L = (λ/μ)·(1 - B) = λ̄ / μ",
            "sustitucion": f"L = ({lamda}/{mu})·(1 - {b:.{decimales}f})",
            "resultado": f"L = {l:.{decimales}f}",
        },
        {
            "titulo": "Clientes en cola (Lq)",
            "formula": "Lq = 0 (no hay cola)",
            "sustitucion": "Lq = 0",
            "resultado": f"Lq = {lq:.{decimales}f}",
        },
        {
            "titulo": "Tiempo en el sistema (W)",
            "formula": "W = 1 / μ",
            "sustitucion": f"W = 1 / {mu}",
            "resultado": f"W = {w:.{decimales}f}",
        },
        {
            "titulo": "Tiempo en cola (Wq)",
            "formula": "Wq = 0 (no hay cola)",
            "sustitucion": "Wq = 0",
            "resultado": f"Wq = {wq:.{decimales}f}",
        },
    ]

    costos, pasos_costos = calcular_costos(
        datos, l=l, lq=lq, wq=wq, lambda_efectiva=lambda_efectiva, servidores=s, simbolo_lambda="λ̄",
        lamda=lamda, probabilidad_perdida=b,
    )
    pasos += pasos_costos

    return {
        "modelo": "mmss",
        "parametros": {
            "lambda": lamda,
            "mu": mu,
            "servidores": s,
            "capacidad_sistema": s,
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
            "probabilidad_sistema_lleno": round(b, decimales),
            "probabilidad_espera": None,
            "utilizacion_porcentual": round(utilizacion, decimales),
        },
        "distribucion_probabilidades": pn,
        "pasos": pasos,
        "costos": costos,
    }
