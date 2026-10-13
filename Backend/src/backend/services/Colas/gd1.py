from backend.services.Colas.gen import calcular_general


def calcular(datos, rho: float) -> dict:
    """ (APROXIMACIÓN de Allen-Cunneen, sin fórmula cerrada exacta).

    Lq ≈ Lq(M/M/S) · (Ca² + Cs²) / 2. Ver gen.calcular_general.
    """
    return calcular_general(
        datos,
        rho,
        modelo="gd1",
        multiservidor=False,
        llegadas="general",
        servicio="determinista",
    )
