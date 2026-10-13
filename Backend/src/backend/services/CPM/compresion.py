"""CPM con compresión (crashing).

Pasos del curso:
  1. Red normal (duraciones y costos normales).
  2. Pendiente de costo de cada actividad:
         pendiente = (costo límite − costo normal) / (duración normal − duración límite)
  3. Mientras no se llegue al plazo (o al límite de compresión) se acorta 1
     unidad la ruta crítica con el menor incremento de costo. Si hay varias
     rutas críticas, hay que acortarlas TODAS, así que también se prueban
     combinaciones de 2 y 3 actividades y se elige la más barata que de verdad
     reduzca la duración del proyecto.
  4. Costo total = directo + indirecto·duración + multa·máx(0, duración − plazo).

Las duraciones se trabajan enteras (días): comprimir en pasos de 1.
"""

from itertools import combinations

from backend.services.ProgLineal.comun import a_fraccion
from backend.services.CPM.red import Red, leer_actividades, num

MAX_CRITICAS_COMBINABLES = 12
MAX_TAMANO_CONJUNTO = 3


def _dato(a, campo, etiqueta):
    valor = a.get(campo)
    if valor is None or str(valor).strip() == "":
        raise ValueError(f"La actividad {a['id']} necesita {etiqueta}.")
    return a_fraccion(valor)


def _mejor_conjunto(red, dur, D, criticas, pend):
    candidatas = criticas[:MAX_CRITICAS_COMBINABLES]
    mejor = None
    for r in range(1, min(MAX_TAMANO_CONJUNTO, len(candidatas)) + 1):
        for combo in combinations(candidatas, r):
            nueva = dict(dur)
            for i in combo:
                nueva[i] -= 1
            if red.duracion(nueva) < D:
                clave = (sum(pend[i] for i in combo), r)
                if mejor is None or clave < mejor[0]:
                    mejor = (clave, combo)
    return list(mejor[1]) if mejor else None


def resolver(crudas: list, dec: int, costo_indirecto, plazo, multa) -> dict:
    acts = leer_actividades(crudas)
    red = Red(acts)

    dn, cn, dl, cl, pend = {}, {}, {}, {}, {}
    tabla = []
    for a in acts:
        i = a["id"]
        dn[i] = _dato(a, "duracion", "la duración normal")
        cn[i] = _dato(a, "costo_normal", "el costo normal")
        dl[i] = _dato(a, "duracion_limite", "la duración límite (crash)")
        cl[i] = _dato(a, "costo_limite", "el costo límite (crash)")
        if dn[i].denominator != 1 or dl[i].denominator != 1:
            raise ValueError("La compresión trabaja con duraciones enteras (días).")
        if dl[i] < 0 or dl[i] > dn[i]:
            raise ValueError(f"En {i} la duración límite debe estar entre 0 y la normal.")
        if cl[i] < cn[i]:
            raise ValueError(f"En {i} el costo límite no puede ser menor que el normal.")
        reduccion = dn[i] - dl[i]
        pend[i] = (cl[i] - cn[i]) / reduccion if reduccion > 0 else None
        tabla.append({
            "id": i, "predecesores": a["preds"],
            "duracion_normal": num(dn[i]), "costo_normal": num(cn[i], dec),
            "duracion_limite": num(dl[i]), "costo_limite": num(cl[i], dec),
            "reduccion_max": num(reduccion),
            "costo_adicional": num(cl[i] - cn[i], dec) if reduccion > 0 else None,
            "pendiente": num(pend[i], dec) if pend[i] is not None else None,
        })

    ci = a_fraccion(costo_indirecto) if costo_indirecto not in (None, "") else a_fraccion(0)
    mu_ = a_fraccion(multa) if multa not in (None, "") else a_fraccion(0)
    X = a_fraccion(plazo) if plazo not in (None, "") else None
    if X is not None and mu_ == 0 and ci == 0:
        pass  # plazo sin costos: igual se comprime hasta alcanzarlo

    dur = dict(dn)
    comp = {i: 0 for i in red.ids}
    estados, instantaneas = [], []

    def registrar(numero, accion):
        t = red.tiempos(dur)
        D = t["D"]
        directo = sum(cn.values()) + sum(
            (comp[i] * pend[i] for i in red.ids if pend[i] is not None), 0
        )
        indirecto = ci * D
        penal = mu_ * max(D - X, 0) if X is not None else 0
        estados.append({
            "numero": numero, "accion": accion, "duracion": num(D, dec),
            "rutas_criticas": [" → ".join(r) for r in red.rutas_criticas(t)],
            "comprimidas": {i: comp[i] for i in red.ids if comp[i]},
            "costo_directo": num(directo, dec), "costo_indirecto": num(indirecto, dec),
            "multa": num(penal, dec), "costo_total": num(directo + indirecto + penal, dec),
            "_total": directo + indirecto + penal,
        })
        instantaneas.append(dict(dur))

    registrar(0, "Red normal")
    while True:
        t = red.tiempos(dur)
        D = t["D"]
        if X is not None and D <= X:
            break
        criticas = [i for i in red.criticas(t) if dur[i] > dl[i]]
        elegida = _mejor_conjunto(red, dur, D, criticas, pend)
        if elegida is None:
            break
        for i in elegida:
            dur[i] -= 1
            comp[i] += 1
        costo_paso = sum(pend[i] for i in elegida)
        registrar(
            len(estados),
            "Comprimir " + " y ".join(f"{i} (−1)" for i in elegida)
            + f" · costo extra {num(costo_paso, dec)}",
        )

    D_final = red.duracion(dur)
    alcanzable = X is None or D_final <= X
    idx_opt = min(range(len(estados)), key=lambda k: (estados[k]["_total"], k))
    for e in estados:
        e.pop("_total")

    def red_de(k):
        return red.describir(instantaneas[k], dec)

    ultimo = len(estados) - 1
    if X is None:
        conclusion = (
            f"Sin plazo objetivo se comprimió hasta el límite: de {estados[0]['duracion']} a "
            f"{estados[ultimo]['duracion']} días. El costo total mínimo ({estados[idx_opt]['costo_total']}) "
            f"se logra con la red de {estados[idx_opt]['duracion']} días."
        )
    elif alcanzable:
        conclusion = (
            f"Se llegó al plazo de {num(X, dec)} días comprimiendo lo más barato primero. "
            f"Costo total {estados[0]['costo_total']} (normal) → {estados[ultimo]['costo_total']} (límite)."
        )
    else:
        conclusion = (
            f"El plazo de {num(X, dec)} días NO es alcanzable: aun comprimiendo todo lo posible "
            f"la red queda en {estados[ultimo]['duracion']} días."
        )

    return {
        "modo": "compresion",
        "tabla": tabla,
        "suma_costo_normal": num(sum(cn.values()), dec),
        "suma_costo_limite": num(sum(cl.values()), dec),
        "plazo": num(X, dec) if X is not None else None,
        "costo_indirecto": num(ci, dec),
        "multa": num(mu_, dec),
        "alcanzable": alcanzable,
        "estados": estados,
        "indice_optimo": idx_opt,
        "red_normal": red_de(0),
        "red_limite": red_de(ultimo),
        "red_optima": red_de(idx_opt),
        "conclusion": conclusion,
    }
