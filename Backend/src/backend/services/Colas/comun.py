def calcular_rho(lamda: float, mu: float, servidores: int = 1) -> float:
    return lamda / (mu * servidores)

def validar_estabilidad(rho: float) -> None:
    if rho >= 1:
        raise ValueError(f"El sistema es inestable: ρ = {rho:.4f} debe ser menor que 1.")


def calcular_costos(
    datos,
    *,
    l: float,
    lq: float,
    wq: float,
    lambda_efectiva: float,
    servidores: int = 1,
    simbolo_lambda: str = "λ",
):
    """Costos del modelo de colas. Opcional: solo se calcula si el usuario
    envió Cs (costo del servidor) y Cq (costo de espera/paro).

    Devuelve (costos, pasos); (None, []) cuando no se pidieron costos.
    """
    cs = getattr(datos, "costo_servidor", None)
    cq = getattr(datos, "costo_espera", None)

    if cs is None and cq is None:
        return None, []

    if cs is None or cq is None:
        raise ValueError(
            "Para calcular costos se requieren ambos: el costo del servidor (Cs) "
            "y el costo de espera (Cq). Usa 0 en el que no aplique."
        )

    decimales = datos.decimales

    ct = cs + cq
    ocupados = l - lq                    # servidores ocupados en promedio
    ociosos = servidores - l + lq        # servidores ociosos en promedio
    cts = ct * ocupados
    cts_ocioso = cs * ociosos
    ctq = lambda_efectiva * cq * wq
    ctt = cts + cts_ocioso + ctq

    pasos = [
        {
            "titulo": "Costo unitario total (Ct)",
            "formula": "Ct = Cs + Cq",
            "sustitucion": f"Ct = {cs} + {cq}",
            "resultado": f"Ct = {ct:.{decimales}f}",
        },
        {
            "titulo": "Costo total de servicio (CTS)",
            "formula": "CTS = Ct · (Ls - Lq)",
            "sustitucion": f"CTS = {ct:.{decimales}f} · ({l:.{decimales}f} - {lq:.{decimales}f})",
            "resultado": f"CTS = {cts:.{decimales}f}",
        },
        {
            "titulo": "Costo total de servidores ociosos (CTS̄)",
            "formula": "CTS̄ = Cs · (S - Ls + Lq)",
            "sustitucion": (
                f"CTS̄ = {cs} · ({servidores} - {l:.{decimales}f} + {lq:.{decimales}f})"
            ),
            "resultado": f"CTS̄ = {cts_ocioso:.{decimales}f}",
        },
        {
            "titulo": "Costo total de espera en cola (CTQ)",
            "formula": f"CTQ = {simbolo_lambda} · Cq · Wq",
            "sustitucion": (
                f"CTQ = {lambda_efectiva:.{decimales}f} · {cq} · {wq:.{decimales}f}"
            ),
            "resultado": f"CTQ = {ctq:.{decimales}f}",
        },
        {
            "titulo": "Costo total (CTT)",
            "formula": "CTT = CTS + CTS̄ + CTQ",
            "sustitucion": (
                f"CTT = {cts:.{decimales}f} + {cts_ocioso:.{decimales}f} + {ctq:.{decimales}f}"
            ),
            "resultado": f"CTT = {ctt:.{decimales}f}",
        },
    ]

    costos = {
        "costo_servidor": cs,
        "costo_espera": cq,
        "costo_unitario_total": round(ct, decimales),
        "servidores_ocupados": round(ocupados, decimales),
        "servidores_ociosos": round(ociosos, decimales),
        "costo_total_servicio": round(cts, decimales),
        "costo_total_ociosos": round(cts_ocioso, decimales),
        "costo_total_espera": round(ctq, decimales),
        "costo_total": round(ctt, decimales),
    }

    return costos, pasos
