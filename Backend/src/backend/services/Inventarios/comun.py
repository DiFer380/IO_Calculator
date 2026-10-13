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

FACTOR_ANUAL = {"dia": 365, "semana": 52, "quincena": 24, "mes": 12, "anio": 1}

def convertir(valor, de, a):
    if not de or not a:
        return valor
    return valor * FACTOR_ANUAL[a] / FACTOR_ANUAL[de]

def redondear(valor, decimales=4):
    if isinstance(valor, float):
        if valor and abs(valor) < 10 ** -decimales:
            return float(f"{valor:.3g}")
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

def curva_costo(fn_costos, q_opt, n=40):
    inicio, fin = q_opt * 0.5, q_opt * 1.5
    paso_q = (fin - inicio) / max(n - 1, 1)
    qs = [inicio + i * paso_q for i in range(n)]
    if not any(math.isclose(q, q_opt, rel_tol=1e-12) for q in qs):
        qs.append(q_opt)
    return [{"Q": q, **fn_costos(q)} for q in sorted(qs)]

def fmt(x, dec=4):
    return f"{x:.{dec}f}".rstrip("0").rstrip(".")

def costo_mantener(req):
    if req.C3 is not None:
        return req.C3
    return req.i * req.C1 / FACTOR_ANUAL[req.unidad_tiempo or "anio"]

def paso_c3(req, C3, dec):
    unidad = req.unidad_tiempo or "anio"
    if unidad == "anio":
        return paso("Costo de mantener", "C3 = i·C1", f"{fmt(req.i)}·{fmt(req.C1)}", C3, dec)
    return paso("Costo de mantener por " + unidad, "C3 = i·C1 / factor", f"{fmt(req.i)}·{fmt(req.C1)}/{FACTOR_ANUAL[unidad]}", C3, dec)

def lead_time(req):
    return convertir(req.L, getattr(req, "unidad_L", None), getattr(req, "unidad_tiempo", None) or "anio")
