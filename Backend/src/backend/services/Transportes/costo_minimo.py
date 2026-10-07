from fractions import Fraction


def resolver(oferta, demanda, costos):
    o, d = list(oferta), list(demanda)
    m, n = len(o), len(d)
    c = costos
    asignacion = [[Fraction(0) for _ in range(n)] for _ in range(m)]
    basicas, pasos = set(), []
    while any(x > 0 for x in o) and any(x > 0 for x in d):
        candidatas = [(c[i][j], -min(o[i], d[j]), i, j)
                      for i in range(m) for j in range(n) if o[i] > 0 and d[j] > 0]
        if not candidatas:
            break
        mejor = min(x[0] for x in candidatas)
        empatadas = [x for x in candidatas if x[0] == mejor]
        _, _, i, j = min(empatadas, key=lambda x: (x[1], x[2], x[3]))
        asignadas = min(o[i], d[j])
        asignacion[i][j] = asignadas
        basicas.add((i, j))
        o[i] -= asignadas
        d[j] -= asignadas
        agota_o, agota_d = o[i] == 0, d[j] == 0
        pasos.append({
            "n": len(pasos) + 1, "celda": [i, j], "cantidad": asignadas,
            "oferta_restante": o.copy(), "demanda_restante": d.copy(),
            "elimina": "ambas" if agota_o and agota_d else "fila" if agota_o else "columna",
            "descripcion": f"Asignar {asignadas} en la celda de costo mínimo ({i + 1}, {j + 1})",
            "costo": c[i][j],
            "empate": [[x[2], x[3]] for x in empatadas] if len(empatadas) > 1 else None,
        })
    return {"asignacion": asignacion, "basicas": sorted(basicas), "pasos": pasos}
