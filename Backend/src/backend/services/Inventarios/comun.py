from dataclasses import dataclass, asdict
import math

@dataclass
class Paso:
    titulo: str
    formula: str
    sustitucion: str
    valor: float

def paso(titulo, formula, sustitucion, valor, dec):
    return asdict(Paso(titulo, formula, sustitucion, round(valor, dec)))

FACTOR_ANUAL = {"dia": 365, "semana": 52, "mes": 12, "anio": 1}

def a_anual(valor, unidad):
    return valor * FACTOR_ANUAL[unidad]

def a_anios(valor, unidad):
    return valor / FACTOR_ANUAL[unidad]

def redondear(valor, decimales=4):
    if isinstance(valor, float):
        return round(valor, decimales)
    if isinstance(valor, dict):
        return {k: redondear(v, decimales) for k, v in valor.items()}
    if isinstance(valor, list):
        return [redondear(v, decimales) for v in valor]
    return valor

def validar_positivos(**campos):
    for nombre, valor in campos.items():
        if valor is None or not math.isfinite(valor) or valor <= 0:
            raise ValueError(f"{nombre} debe ser mayor que 0")

def curva_costo(fn_ct, q_opt, n=40):
    inicio, fin = q_opt * 0.5, q_opt * 1.5
    paso_q = (fin - inicio) / max(n - 1, 1)
    qs = [inicio + i * paso_q for i in range(n)]
    if not any(math.isclose(q, q_opt, rel_tol=1e-12) for q in qs):
        qs.append(q_opt)
    return [{"Q": q, "CT": fn_ct(q)} for q in sorted(qs)]

def fmt(x, dec=4):
    """Número para mostrar en 'sustitucion': sin ceros sobrantes."""
    return f"{x:.{dec}f}".rstrip("0").rstrip(".")

def c3_anual(req):
    """C3 en $/unidad-año. Si viene de i·C1, i ya es anual: no se convierte."""
    if req.C3 is None:
        return req.costo_almacenamiento
    return a_anual(req.C3, req.unidad_tiempo) if req.unidad_tiempo else req.C3

def lead_time_anios(req):
    """L en años: usa unidad_L y, si no hay, unidad_tiempo."""
    unidad = getattr(req, "unidad_L", None) or getattr(req, "unidad_tiempo", None)
    return a_anios(req.L, unidad) if unidad else req.L
