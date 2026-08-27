def calcular_rho(lamda: float, mu: float, servidores: int = 1) -> float:
    return lamda / (mu * servidores)

def validar_estabilidad(rho: float) -> None:
    if rho >= 1:
        raise ValueError(f"El sistema es inestable: ρ = {rho:.4f} debe ser menor que 1.")