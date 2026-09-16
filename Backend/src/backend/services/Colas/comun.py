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
    lamda: float | None = None,
    probabilidad_perdida: float | None = None,
):
    """Costos del modelo de colas. Opcional: solo se calcula si el usuario
    envió Cs (costo del servidor) y Cq (costo de espera/paro).

    Devuelve (costos, pasos); (None, []) cuando no se pidieron costos.

    Si `datos.tipo_costos == "detallado"` delega en `calcular_costos_detallado`,
    que separa espera en cola, capacidad, pérdidas y otros costos en vez del
    desglose por servidores ocupados/ociosos.
    """
    if getattr(datos, "tipo_costos", "sistema") == "detallado":
        return calcular_costos_detallado(
            datos,
            lq=lq,
            servidores=servidores,
            lamda=lamda if lamda is not None else lambda_efectiva,
            probabilidad_perdida=probabilidad_perdida,
            simbolo_lambda=simbolo_lambda,
        )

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


def calcular_costos_detallado(
    datos,
    *,
    lq: float,
    servidores: int = 1,
    lamda: float | None = None,
    probabilidad_perdida: float | None = None,
    simbolo_lambda: str = "λ",
):
    """Costo detallado con pérdidas: separa espera en cola, capacidad de
    servicio, clientes perdidos y otros costos del sistema, cada uno con su
    propia unidad (Cw en Q/cliente·hora, Cs en Q/servidor·hora, Cp en
    Q/cliente perdido, Co en Q/hora). Solo se calcula si el usuario envió
    Cs (costo del servidor) y Cw (costo de espera en cola).

    Cp solo aplica en modelos con capacidad finita, donde `probabilidad_perdida`
    (PK, la probabilidad de que el sistema esté lleno) llega distinta de None.

    Devuelve (costos, pasos); (None, []) cuando no se pidieron costos.
    """
    cs = getattr(datos, "costo_servidor", None)
    cw = getattr(datos, "costo_espera", None)

    if cs is None and cw is None:
        return None, []

    if cs is None or cw is None:
        raise ValueError(
            "Para calcular costos se requieren ambos: el costo del servidor (Cs) "
            "y el costo de espera en cola (Cw). Usa 0 en el que no aplique."
        )

    decimales = datos.decimales
    cp = getattr(datos, "costo_perdida", None)
    co = getattr(datos, "costo_otros", None) or 0.0

    if cp:
        if lamda is None or probabilidad_perdida is None:
            raise ValueError(
                "El costo por cliente perdido (Cp) solo aplica a modelos con "
                "capacidad finita, donde existe una probabilidad de rechazo (PK)."
            )
        lambda_perdida = lamda * probabilidad_perdida
    else:
        cp = 0.0
        lambda_perdida = 0.0

    c_espera = cw * lq
    c_capacidad = cs * servidores
    c_perdida = cp * lambda_perdida
    c_total = c_espera + c_capacidad + c_perdida + co

    pasos = [
        {
            "titulo": "Costo de espera en cola (Cq)",
            "formula": "Cq = Cw · Lq",
            "sustitucion": f"Cq = {cw} · {lq:.{decimales}f}",
            "resultado": f"Cq = {c_espera:.{decimales}f}",
        },
        {
            "titulo": "Costo de capacidad (Ccap)",
            "formula": "Ccap = Cs · S",
            "sustitucion": f"Ccap = {cs} · {servidores}",
            "resultado": f"Ccap = {c_capacidad:.{decimales}f}",
        },
        {
            "titulo": "Costo por clientes perdidos (Cpérdida)",
            "formula": f"Cpérdida = Cp · {simbolo_lambda}perdida = Cp · {simbolo_lambda} · PK",
            "sustitucion": f"Cpérdida = {cp} · {lambda_perdida:.{decimales}f}",
            "resultado": f"Cpérdida = {c_perdida:.{decimales}f}",
        },
        {
            "titulo": "Costo total (CT)",
            "formula": "CT = Cq + Ccap + Cpérdida + Co",
            "sustitucion": (
                f"CT = {c_espera:.{decimales}f} + {c_capacidad:.{decimales}f} + "
                f"{c_perdida:.{decimales}f} + {co:.{decimales}f}"
            ),
            "resultado": f"CT = {c_total:.{decimales}f}",
        },
    ]

    costos = {
        "costo_servidor": cs,
        "costo_espera": cw,
        "costo_perdida": round(cp, decimales),
        "costo_otros": round(co, decimales),
        "costo_espera_cola": round(c_espera, decimales),
        "costo_capacidad": round(c_capacidad, decimales),
        "lambda_perdida": round(lambda_perdida, decimales),
        "costo_total_perdida": round(c_perdida, decimales),
        "costo_total": round(c_total, decimales),
    }

    return costos, pasos
