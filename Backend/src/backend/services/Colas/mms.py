from backend.services.Colas.comun import calcular_costos

from math import factorial


def calcular(datos, rho: float) -> dict:
    lamda, mu, s = datos.lamda, datos.mu, datos.servidores
    r = lamda / mu
    decimales = datos.decimales
    num_probabilidades = getattr(datos, "num_probabilidades", None) or 10

    suma_finita = sum((r**n) / factorial(n) for n in range(s))
    termino_s = (r**s) / factorial(s) * (1 / (1 - rho))
    p0 = 1 / (suma_finita + termino_s)

    pn = [
        {
            "n": n,
            "valor": round(
                p0 * (lamda / mu) ** n / factorial(n)
                if n <= s
                else p0 * (lamda / mu) ** n / (factorial(s) * s ** (n - s)),
                decimales,
            ),
        }
        for n in range(num_probabilidades)
    ]

    lq = (p0 * (r**s) * rho) / (factorial(s) * (1 - rho) ** 2)
    l = lq + r
    wq = lq / lamda
    w = wq + 1 / mu

    pw = (((lamda/mu)**s) / (factorial(s) * (1- rho))) * p0

    terminos_suma = " + ".join(f"({r:.{decimales}f})^{n}/{n}!" for n in range(s))

    pasos = [
        {
            "titulo": "Verificar estabilidad",
            "formula": "ρ = λ / (Sμ)",
            "sustitucion": f"ρ = {lamda} / ({s} × {mu})",
            "resultado": f"ρ = {rho:.{decimales}f} (estable)",
        },
        {
            "titulo": "Probabilidad de sistema vacío (P0)",
            "formula": "P0 = 1 / [ Σ (λ/μ)ⁿ/n!, n=0..S-1  +  (1/S!)(λ/μ)^S · 1/(1-ρ) ]",
            "sustitucion": (
                f"P0 = 1 / [ {terminos_suma} + (1/{s}!)({r:.{decimales}f})^{s} × 1/(1-{rho:.{decimales}f}) ]"
            ),
            "resultado": f"P0 = {p0:.{decimales}f}",
        },
        {
            "titulo": "Clientes en cola (Lq)",
            "formula": "Lq = P0 (λ/μ)^S ρ / (S! (1-ρ)²)",
            "sustitucion": (
                f"Lq = {p0:.{decimales}f} × ({r:.{decimales}f})^{s} × {rho:.{decimales}f} / ({s}! × (1-{rho:.{decimales}f})²)"
            ),
            "resultado": f"Lq = {lq:.{decimales}f}",
        },
        {
            "titulo": "Clientes en el sistema (L)",
            "formula": "L = Lq + λ/μ",
            "sustitucion": f"L = {lq:.{decimales}f} + {r:.{decimales}f}",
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
            "titulo": "Probabilidad de espera para un cliente que llega",
            "formula": "Pw = (λ/μ)^S / (S!·(1-ρ)) · P0",
            "sustitucion": f"Pw = ({lamda}/{mu})^{s} / ({s}!·(1-{rho})) · {p0}",
            "resultado": f"Pw = {pw:.{decimales}f}",
        },
    ]

    costos, pasos_costos = calcular_costos(
        datos, l=l, lq=lq, wq=wq, lambda_efectiva=lamda, servidores=s
    )
    pasos += pasos_costos

    return {
        "modelo": "mms",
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
            "P0": round(p0, decimales),
            "L": round(l, decimales),
            "Lq": round(lq, decimales),
            "W": round(w, decimales),
            "Wq": round(wq, decimales),
            "lambda_efectiva": None,
            "probabilidad_sistema_lleno": None,
            "probabilidad_espera": round(pw, decimales),
            "utilizacion_porcentual": round(rho * 100, decimales),
        },
        "distribucion_probabilidades": pn,
        "pasos": pasos,
        "costos": costos,
    }
