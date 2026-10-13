"""Núcleo de CPM: la red en formato "actividad en el nodo" (como en el curso).

Cada círculo es una actividad; Inicio y Fin son nodos de duración 0. Cada nodo
lleva los cuatro tiempos del material:

    IC  inicio más cercano   = máx(TC de los predecesores)        (0 si no tiene)
    TC  término más cercano  = IC + duración
    TL  término más lejano   = mín(IL de los sucesores)           (duración total si no tiene)
    IL  inicio más lejano    = TL − duración
    H   holgura              = IL − IC = TL − TC

Ruta crítica = actividades con H = 0. Se usa `Fraction` para que 4.17 o 1/3 no
acumulen error de punto flotante.
"""

import re
from fractions import Fraction

INICIO = "Inicio"
FIN = "Fin"
MAX_RUTAS = 100


def num(valor, dec=4):
    """Fraction → int si es entero, float redondeado si no (para el JSON)."""
    f = Fraction(valor)
    return int(f) if f.denominator == 1 else round(float(f), dec)


def txt(valor, dec=4) -> str:
    return str(num(valor, dec))


def parsear_predecesores(valor) -> list:
    """'B, C' | 'B C' | ['B','C'] | '-' | '' → ['B', 'C'] / []."""
    if valor is None:
        return []
    partes = valor if isinstance(valor, list) else re.split(r"[,\s;]+", str(valor))
    vistos = []
    for p in partes:
        p = str(p).strip()
        if p and p not in ("-", "—", "–") and p not in vistos:
            vistos.append(p)
    return vistos


def leer_actividades(crudas: list) -> list:
    acts = []
    for c in crudas:
        nombre = str(c.get("id", "")).strip()
        acts.append({**c, "id": nombre, "preds": parsear_predecesores(c.get("predecesores"))})
    return acts


class Red:
    def __init__(self, acts: list):
        if not acts:
            raise ValueError("Agrega al menos una actividad.")
        self.ids = []
        for a in acts:
            nombre = a["id"]
            if not nombre:
                raise ValueError("Toda actividad necesita un nombre.")
            if nombre in (INICIO, FIN):
                raise ValueError(f"«{nombre}» está reservado para los nodos de la red.")
            if nombre in self.ids:
                raise ValueError(f"La actividad {nombre} está repetida.")
            self.ids.append(nombre)

        self.preds = {}
        for a in acts:
            for p in a["preds"]:
                if p == a["id"]:
                    raise ValueError(f"La actividad {p} no puede ser su propio predecesor.")
                if p not in self.ids:
                    raise ValueError(
                        f"La actividad {a['id']} depende de {p}, que no existe en la tabla."
                    )
            self.preds[a["id"]] = list(a["preds"])
        self.sucs = {i: [] for i in self.ids}
        for i, ps in self.preds.items():
            for p in ps:
                self.sucs[p].append(i)
        self.orden = self._topologico()

    def _topologico(self) -> list:
        grado = {i: len(self.preds[i]) for i in self.ids}
        cola = [i for i in self.ids if grado[i] == 0]
        orden = []
        while cola:
            i = cola.pop(0)
            orden.append(i)
            for s in self.sucs[i]:
                grado[s] -= 1
                if grado[s] == 0:
                    cola.append(s)
        if len(orden) != len(self.ids):
            pendientes = ", ".join(i for i in self.ids if i not in orden)
            raise ValueError(
                f"Hay un ciclo en las precedencias (involucra: {pendientes}). "
                "Una actividad no puede depender, directa o indirectamente, de sí misma."
            )
        return orden

    # ------------------------------------------------------------------
    def tiempos(self, dur: dict) -> dict:
        es, ef = {}, {}
        for i in self.orden:
            es[i] = max((ef[p] for p in self.preds[i]), default=Fraction(0))
            ef[i] = es[i] + dur[i]
        total = max(ef.values())
        ls, lf = {}, {}
        for i in reversed(self.orden):
            lf[i] = min((ls[s] for s in self.sucs[i]), default=total)
            ls[i] = lf[i] - dur[i]
        return {"es": es, "ef": ef, "ls": ls, "lf": lf, "D": total}

    def duracion(self, dur: dict) -> Fraction:
        ef = {}
        for i in self.orden:
            ef[i] = max((ef[p] for p in self.preds[i]), default=Fraction(0)) + dur[i]
        return max(ef.values())

    def criticas(self, t: dict) -> list:
        return [i for i in self.ids if t["ls"][i] == t["es"][i]]

    def rutas_criticas(self, t: dict) -> list:
        crit = set(self.criticas(t))
        inicios = [
            i for i in self.ids
            if i in crit and not any(p in crit and t["ef"][p] == t["es"][i] for p in self.preds[i])
        ]
        rutas = []

        def avanzar(camino):
            if len(rutas) >= MAX_RUTAS:
                return
            i = camino[-1]
            sig = [s for s in self.sucs[i] if s in crit and t["es"][s] == t["ef"][i]]
            if not sig:
                rutas.append(list(camino))
                return
            for s in sig:
                avanzar(camino + [s])

        for i in inicios:
            avanzar([i])
        return rutas

    # ------------------------------------------------------------------
    def describir(self, dur: dict, dec: int = 4, con_pasos: bool = False) -> dict:
        t = self.tiempos(dur)
        D = t["D"]
        crit = set(self.criticas(t))

        nivel = {}
        for i in self.orden:
            nivel[i] = 1 + max((nivel[p] for p in self.preds[i]), default=0)
        nivel_fin = max(nivel.values()) + 1

        # Orden dentro de cada columna: baricentro de los predecesores, para
        # que la red salga con pocos cruces.
        niveles = {}
        for i in self.ids:
            niveles.setdefault(nivel[i], []).append(i)
        pos = {INICIO: 0}
        orden_en = {}
        for n in sorted(niveles):
            def clave(i):
                ps = self.preds[i] or [INICIO]
                return (sum(pos[p] for p in ps) / len(ps), self.ids.index(i))
            for k, i in enumerate(sorted(niveles[n], key=clave)):
                pos[i] = k
                orden_en[i] = (k, len(niveles[n]))

        def nodo(i, d, ic, tc, il, tl, critico, niv, k, de):
            return {
                "id": i, "duracion": num(d, dec), "ic": num(ic, dec), "tc": num(tc, dec),
                "il": num(il, dec), "tl": num(tl, dec), "holgura": num(il - ic, dec),
                "critica": critico, "nivel": niv, "orden": k, "en_nivel": de,
            }

        nodos = [nodo(INICIO, 0, 0, 0, 0, 0, True, 0, 0, 1)]
        for i in self.ids:
            k, de = orden_en[i]
            nodos.append(nodo(
                i, dur[i], t["es"][i], t["ef"][i], t["ls"][i], t["lf"][i],
                i in crit, nivel[i], k, de,
            ))
        nodos.append(nodo(FIN, 0, D, D, D, D, True, nivel_fin, 0, 1))

        aristas = []
        for i in self.ids:
            for p in self.preds[i]:
                aristas.append({
                    "de": p, "a": i,
                    "critica": p in crit and i in crit and t["ef"][p] == t["es"][i],
                })
            if not self.preds[i]:
                aristas.append({"de": INICIO, "a": i, "critica": i in crit and t["es"][i] == 0})
            if not self.sucs[i]:
                aristas.append({"de": i, "a": FIN, "critica": i in crit and t["ef"][i] == D})

        rutas = self.rutas_criticas(t)
        respuesta = {
            "duracion": num(D, dec),
            "nodos": nodos,
            "aristas": aristas,
            "rutas_criticas": [" → ".join(r) for r in rutas],
            "rutas_criticas_lista": rutas,
            "actividades_criticas": [i for i in self.ids if i in crit],
            "actividades_con_holgura": [i for i in self.ids if i not in crit],
        }
        if con_pasos:
            respuesta["pasos_adelante"], respuesta["pasos_atras"] = self._pasos(dur, t, dec)
        return respuesta

    def _pasos(self, dur, t, dec):
        adelante, atras = [], []
        for i in self.orden:
            ps = self.preds[i]
            if ps:
                formula = f"IC({i}) = máx({', '.join(f'TC({p})' for p in ps)})"
                vals = ", ".join(txt(t["ef"][p], dec) for p in ps)
                sust = f"IC({i}) = máx({vals}) = {txt(t['es'][i], dec)}"
            else:
                formula = f"IC({i}) = 0"
                sust = None
            adelante.append({
                "titulo": f"Actividad {i}", "formula": formula, "sustitucion": sust,
                "resultado": f"TC({i}) = IC({i}) + d({i}) = {txt(t['es'][i], dec)} + "
                             f"{txt(dur[i], dec)} = {txt(t['ef'][i], dec)}",
            })
        for i in reversed(self.orden):
            ss = self.sucs[i]
            if ss:
                formula = f"TL({i}) = mín({', '.join(f'IL({s})' for s in ss)})"
                vals = ", ".join(txt(t["ls"][s], dec) for s in ss)
                sust = f"TL({i}) = mín({vals}) = {txt(t['lf'][i], dec)}"
            else:
                formula = f"TL({i}) = duración del proyecto"
                sust = f"TL({i}) = {txt(t['D'], dec)}"
            atras.append({
                "titulo": f"Actividad {i}", "formula": formula, "sustitucion": sust,
                "resultado": f"IL({i}) = TL({i}) − d({i}) = {txt(t['lf'][i], dec)} − "
                             f"{txt(dur[i], dec)} = {txt(t['ls'][i], dec)}",
            })
        return adelante, atras
