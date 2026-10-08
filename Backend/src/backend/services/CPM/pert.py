"""PERT: duraciones esperadas a partir de tres estimaciones.

    μ  = (to + 4·tm + tp) / 6        σ² = ((tp − to) / 6)²        σ = √σ²

Con las μ como duraciones se corre el CPM normal. Las varianzas de las
actividades de la ruta crítica se suman (actividades independientes) y, si se da
un plazo X, Z = (X − M) / σ_ruta y P(T ≤ X) = Φ(Z).
"""

from fractions import Fraction
from math import erf, sqrt

from backend.services.ProgLineal.comun import a_fraccion
from backend.services.CPM.red import Red, leer_actividades, num


def _requerido(a, campo, etiqueta):
    valor = a.get(campo)
    if valor is None or str(valor).strip() == "":
        raise ValueError(f"La actividad {a['id']} necesita el tiempo {etiqueta}.")
    return a_fraccion(valor)


def _phi(z: float) -> float:
    return 0.5 * (1 + erf(z / sqrt(2)))


def resolver(crudas: list, dec: int, plazo) -> dict:
    acts = leer_actividades(crudas)
    red = Red(acts)

    mu, var, filas = {}, {}, []
    for a in acts:
        to = _requerido(a, "optimista", "optimista (to)")
        tm = _requerido(a, "probable", "más probable (tm)")
        tp = _requerido(a, "pesimista", "pesimista (tp)")
        if not (to <= tm <= tp):
            raise ValueError(f"En {a['id']} debe cumplirse to ≤ tm ≤ tp.")
        mu[a["id"]] = (to + 4 * tm + tp) / 6
        var[a["id"]] = ((tp - to) / 6) ** 2
        filas.append({
            "id": a["id"], "predecesores": a["preds"],
            "to": num(to, dec), "tm": num(tm, dec), "tp": num(tp, dec),
            "media": num(mu[a["id"]], dec), "varianza": num(var[a["id"]], dec),
            "desviacion": round(sqrt(float(var[a["id"]])), dec),
        })

    descripcion = red.describir(mu, dec, con_pasos=True)
    t = red.tiempos(mu)
    M = t["D"]

    # Si hay rutas críticas empatadas se toma la de mayor varianza (la más incierta)
    rutas = red.rutas_criticas(t)
    por_ruta = [
        {"ruta": " → ".join(r), "varianza": sum((var[i] for i in r), Fraction(0)), "actividades": r}
        for r in rutas
    ]
    elegida = max(por_ruta, key=lambda r: r["varianza"])
    var_total = elegida["varianza"]
    sigma = sqrt(float(var_total))

    resultado = {
        "modo": "pert",
        "tabla": filas,
        "red": descripcion,
        "duracion_esperada": num(M, dec),
        "ruta_critica": elegida["ruta"],
        "rutas": [{"ruta": r["ruta"], "varianza": num(r["varianza"], dec)} for r in por_ruta],
        "varianza_total": num(var_total, dec),
        "desviacion_total": round(sigma, dec),
        "probabilidad": None,
    }

    if plazo is not None and str(plazo).strip() != "":
        X = a_fraccion(plazo)
        if sigma == 0:
            z = None
            p = 1.0 if M <= X else 0.0
        else:
            z = (float(X) - float(M)) / sigma
            p = _phi(z)
        resultado["probabilidad"] = {
            "plazo": num(X, dec),
            "z": None if z is None else round(z, dec),
            "p_cumplir": round(p, dec),
            "p_no_cumplir": round(1 - p, dec),
            "pasos": [
                {"titulo": "Varianza de la ruta crítica",
                 "formula": "σ² = Σ σ²(actividades críticas)",
                 "sustitucion": "σ² = " + " + ".join(
                     str(num(var[i], dec)) for i in elegida["actividades"]),
                 "resultado": f"σ² = {num(var_total, dec)}"},
                {"titulo": "Desviación estándar de la ruta",
                 "formula": "σ = √σ²",
                 "sustitucion": f"σ = √{num(var_total, dec)}",
                 "resultado": f"σ = {round(sigma, dec)}"},
                {"titulo": "Índice Z",
                 "formula": "Z = (X − M) / σ",
                 "sustitucion": f"Z = ({num(X, dec)} − {num(M, dec)}) / {round(sigma, dec)}",
                 "resultado": f"Z = {'—' if z is None else round(z, dec)}"},
                {"titulo": "Probabilidad de terminar a tiempo",
                 "formula": "P(T ≤ X) = Φ(Z)",
                 "sustitucion": f"P(T ≤ {num(X, dec)}) = Φ({'—' if z is None else round(z, dec)})",
                 "resultado": f"P = {round(p, dec)}"},
            ],
        }
    return resultado
