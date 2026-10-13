from math import factorial

from backend.services.Colas.comun import calcular_costos


def calcular_general(
    datos,
    rho: float,
    *,
    modelo: str,
    multiservidor: bool,
    llegadas: str,  # "poisson" (Ca²=1) | "general" (usa sigma_llegadas)
    servicio: str,  # "general" (usa sigma) | "determinista" (Cs²=0)
) -> dict:
    """Núcleo compartido de M/G/s, G/G/1, G/G/s, G/D/1 y G/D/s.

    APROXIMACIÓN de Allen-Cunneen (estos modelos no tienen fórmula cerrada
    exacta):  Lq ≈ Lq(M/M/s) · (Ca² + Cs²) / 2, con Ca² = (λ·σ_a)² y
    Cs² = (μ·σ)². Para s = 1 equivale a Kingman / Pollaczek-Khintchine
    ajustada. Lq(M/M/s) se calcula con Erlang C. No se obtiene P0 ni Pn.
    """
    lamda, mu = datos.lamda, datos.mu
    s = (datos.servidores or 1) if multiservidor else 1
    decimales = datos.decimales
    d = decimales

    sigma = getattr(datos, "sigma", None)
    sigma_a = getattr(datos, "sigma_llegadas", None)

    if sigma is None and getattr(datos, "varianza_servicio", None) is not None:
        import math
        sigma = math.sqrt(datos.varianza_servicio)

    if llegadas == "general" and sigma_a is None:
        raise ValueError(
            "Se requiere la desviación estándar del tiempo entre llegadas (σ_a)."
        )
    if servicio == "general" and sigma is None:
        raise ValueError(
            "Se requiere la desviación estándar del tiempo de servicio (σ)."
        )
    if (llegadas == "general" and sigma_a < 0) or (servicio == "general" and sigma < 0):
        raise ValueError("Las desviaciones estándar no pueden ser negativas.")

    ca2 = 1.0 if llegadas == "poisson" else (lamda * sigma_a) ** 2
    cs2 = 0.0 if servicio == "determinista" else (mu * sigma) ** 2

    pasos = [
        {
            "titulo": "Factor de utilización",
            "formula": "ρ = λ / (Sμ)",
            "sustitucion": f"ρ = {lamda} / ({s} × {mu})",
            "resultado": f"ρ = {rho:.{d}f} (estable)",
        }
    ]

    if llegadas == "poisson":
        pasos.append({
            "titulo": "Variabilidad de las llegadas (Ca²) — llegadas Poisson",
            "formula": "Ca² = 1",
            "sustitucion": "Llegadas exponenciales (σ_a = 1/λ)",
            "resultado": f"Ca² = {ca2:.{d}f}",
        })
    else:
        pasos.append({
            "titulo": "Variabilidad de las llegadas (Ca²)",
            "formula": "Ca² = (λ · σ_a)²",
            "sustitucion": f"Ca² = ({lamda} × {sigma_a})²",
            "resultado": f"Ca² = {ca2:.{d}f}",
        })

    if servicio == "determinista":
        pasos.append({
            "titulo": "Variabilidad del servicio (Cs²) — servicio determinístico",
            "formula": "Cs² = 0",
            "sustitucion": "σ = 0",
            "resultado": f"Cs² = {cs2:.{d}f}",
        })
    else:
        pasos.append({
            "titulo": "Variabilidad del servicio (Cs²)",
            "formula": "Cs² = (μ · σ)²",
            "sustitucion": f"Cs² = ({mu} × {sigma})²",
            "resultado": f"Cs² = {cs2:.{d}f}",
        })

    if s > 1:
        a = lamda / mu
        suma = sum(a**n / factorial(n) for n in range(s))
        cola = a**s / (factorial(s) * (1 - rho))
        pw = cola / (suma + cola)
        lq_mms = pw * rho / (1 - rho)
        pasos.append({
            "titulo": "Probabilidad de espera M/M/S (Erlang C, paso intermedio)",
            "formula": "Pw = [a^S / (S!(1-ρ))] / [Σ(n=0..S-1) a^n/n! + a^S / (S!(1-ρ))],  a = λ/μ",
            "sustitucion": (
                f"a = {lamda}/{mu} = {a:.{d}f};  "
                f"Pw = {cola:.{d}f} / ({suma:.{d}f} + {cola:.{d}f})"
            ),
            "resultado": f"Pw = {pw:.{d}f}",
        })
        pasos.append({
            "titulo": "Clientes en cola de un M/M/S equivalente (Lq base)",
            "formula": "Lq(base) = Pw · ρ / (1 - ρ)",
            "sustitucion": f"Lq(base) = {pw:.{d}f} × {rho:.{d}f} / (1 - {rho:.{d}f})",
            "resultado": f"Lq(base) = {lq_mms:.{d}f}",
        })
    else:
        lq_mms = rho**2 / (1 - rho)
        pasos.append({
            "titulo": "Clientes en cola de un M/M/1 equivalente (Lq base)",
            "formula": "Lq(base) = ρ² / (1 - ρ)",
            "sustitucion": f"Lq(base) = {rho:.{d}f}² / (1 - {rho:.{d}f})",
            "resultado": f"Lq(base) = {lq_mms:.{d}f}",
        })

    factor = (ca2 + cs2) / 2
    lq = lq_mms * factor
    wq = lq / lamda
    w = wq + 1 / mu
    l = lamda * w

    pasos += [
        {
            "titulo": "Factor de variabilidad",
            "formula": "(Ca² + Cs²) / 2",
            "sustitucion": f"({ca2:.{d}f} + {cs2:.{d}f}) / 2",
            "resultado": f"Factor = {factor:.{d}f}",
        },
        {
            "titulo": "Clientes en cola (Lq) — aproximación de Allen-Cunneen",
            "formula": "Lq ≈ Lq(base) · (Ca² + Cs²) / 2",
            "sustitucion": f"Lq ≈ {lq_mms:.{d}f} × {factor:.{d}f}",
            "resultado": f"Lq = {lq:.{d}f}",
        },
        {
            "titulo": "Tiempo en cola (Wq)",
            "formula": "Wq = Lq / λ",
            "sustitucion": f"Wq = {lq:.{d}f} / {lamda}",
            "resultado": f"Wq = {wq:.{d}f}",
        },
        {
            "titulo": "Tiempo en el sistema (W)",
            "formula": "W = Wq + 1/μ",
            "sustitucion": f"W = {wq:.{d}f} + 1/{mu}",
            "resultado": f"W = {w:.{d}f}",
        },
        {
            "titulo": "Clientes en el sistema (L)",
            "formula": "L = λ · W",
            "sustitucion": f"L = {lamda} × {w:.{d}f}",
            "resultado": f"L = {l:.{d}f}",
        },
    ]

    costos, pasos_costos = calcular_costos(
        datos, l=l, lq=lq, wq=wq, lambda_efectiva=lamda, servidores=s
    )
    pasos += pasos_costos

    return {
        "modelo": modelo,
        "parametros": {
            "lambda": lamda,
            "mu": mu,
            "servidores": s if multiservidor else None,
            "capacidad_sistema": None,
            "tamano_poblacion": None,
            "orden_erlang": None,
            "varianza_servicio": None if servicio == "determinista" else (round(sigma**2, d) if sigma is not None else None),
        },
        "metricas": {
            "rho": round(rho, d),
            "P0": None,
            "L": round(l, d),
            "Lq": round(lq, d),
            "W": round(w, d),
            "Wq": round(wq, d),
            "lambda_efectiva": None,
            "probabilidad_sistema_lleno": None,
            "probabilidad_espera": None,
            "utilizacion_porcentual": round(rho * 100, d),
        },
        "distribucion_probabilidades": [],
        "pasos": pasos,
        "costos": costos,
    }
