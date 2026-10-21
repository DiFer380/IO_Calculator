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

def paso_latex(titulo, formula, sustitucion, valor, dec, formula_latex, sustitucion_latex, grupo=None, detalle=None):
    p = paso(titulo, formula, sustitucion, valor, dec)
    p.update(formula_latex=formula_latex, sustitucion_latex=sustitucion_latex)
    if grupo is not None:
        p["grupo"] = grupo
    if detalle:
        p["detalle"] = detalle
    return p

def fmt(x, dec=4):
    s = f"{x:.{dec}f}"
    return s.rstrip("0").rstrip(".") if "." in s else s

def costo_mantener(req):
    if req.C3 is not None:
        return req.C3
    return req.i * req.C1 / FACTOR_ANUAL[req.unidad_tiempo or "anio"]

def paso_c3(req, C3, dec):
    unidad = req.unidad_tiempo or "anio"
    if unidad == "anio":
        return paso("Costo de mantener", "C3 = i·C1", f"{fmt(req.i)}·{fmt(req.C1)}", C3, dec)
    return paso("Costo de mantener por " + unidad, "C3 = i·C1 / factor", f"{fmt(req.i)}·{fmt(req.C1)}/{FACTOR_ANUAL[unidad]}", C3, dec)

NOMBRE_UNIDAD = {"dia": "días", "semana": "semanas", "quincena": "quincenas", "mes": "meses", "anio": "años"}
SINGULAR = {"dia": "día", "semana": "semana", "quincena": "quincena", "mes": "mes", "anio": "año"}
# Con días se hace la regla de tres de clase (15 días = 1 quincena), no 365/24.
DIAS = {"dia": 1, "semana": 7, "quincena": 15, "mes": 30, "anio": 365}

def unidades(n, u):
    return f"{fmt(n)} {SINGULAR[u] if n == 1 else NOMBRE_UNIDAD[u]}"

TIEMPOS = ("t", "t1", "t2", "t3", "t4", "L")

def con_dias(salida):
    """Equivalencia de cierre de los tiempos en días, con los días de clase (0.76 meses = 22.93 días)."""
    factor = DIAS.get(salida.get("unidad_tiempo"))
    if factor and factor > 1:
        salida["dias"] = {k: v * factor for k, v in salida["resultados"].items() if k in TIEMPOS}
    return salida

def lead_time(req, pasos, dec):
    de, a = getattr(req, "unidad_L", None), getattr(req, "unidad_tiempo", None) or "anio"
    if not de or de == a:
        return req.L
    # razón = cuántas unidades "de" caben en una unidad "a"
    razon = DIAS[a] / DIAS[de] if "dia" in (de, a) else FACTOR_ANUAL[de] / FACTOR_ANUAL[a]
    x, y = (razon, 1) if razon >= 1 else (1, 1 / razon)
    L = req.L * y / x
    pasos.append(paso(f"Tiempo de entrega por regla de tres: si {unidades(x, de)} = {unidades(y, a)}, "
                      f"{unidades(req.L, de)} = L", f"L = L₀·{fmt(y)}/{fmt(x)}", f"{fmt(req.L)}·{fmt(y)}/{fmt(x)}", L, dec))
    return L
