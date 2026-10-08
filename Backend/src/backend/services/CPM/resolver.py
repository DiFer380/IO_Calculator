"""Punto de entrada del módulo CPM/PERT."""

from backend.services.CPM import compresion, pert
from backend.services.CPM.red import Red, leer_actividades, num
from backend.services.ProgLineal.comun import a_fraccion


def _cpm(crudas, dec):
    acts = leer_actividades(crudas)
    red = Red(acts)
    dur = {}
    for a in acts:
        valor = a.get("duracion")
        if valor is None or str(valor).strip() == "":
            raise ValueError(f"La actividad {a['id']} necesita una duración.")
        dur[a["id"]] = a_fraccion(valor)
        if dur[a["id"]] < 0:
            raise ValueError(f"La duración de {a['id']} no puede ser negativa.")
    descripcion = red.describir(dur, dec, con_pasos=True)
    return {"modo": "cpm", "red": descripcion}


def resolver(datos) -> dict:
    crudas = [a.model_dump() for a in datos.actividades]
    dec = datos.decimales
    if datos.modo == "cpm":
        return _cpm(crudas, dec)
    if datos.modo == "compresion":
        return compresion.resolver(crudas, dec, datos.costo_indirecto, datos.plazo, datos.multa)
    return pert.resolver(crudas, dec, datos.plazo)
