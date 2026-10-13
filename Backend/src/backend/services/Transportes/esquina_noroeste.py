from fractions import Fraction


def resolver(oferta, demanda):
    o, d = list(oferta), list(demanda)
    m, n = len(o), len(d)
    asignacion = [[Fraction(0) for _ in range(n)] for _ in range(m)]
    basicas, pasos = set(), []
    i = j = 0
    while i < m and j < n:
        cantidad = min(o[i], d[j])
        asignacion[i][j] = cantidad
        basicas.add((i, j))
        o[i] -= cantidad
        d[j] -= cantidad
        agota_o, agota_d = o[i] == 0, d[j] == 0
        elimina = "ambas" if agota_o and agota_d else "fila" if agota_o else "columna"
        pasos.append({
            "n": len(pasos) + 1, "celda": [i, j], "cantidad": cantidad,
            "oferta_restante": o.copy(), "demanda_restante": d.copy(),
            "elimina": elimina,
            "descripcion": f"Asignar {cantidad} en la celda ({i + 1}, {j + 1})",
        })
        if agota_o and agota_d:
            if j < n - 1:
                j += 1
            else:
                i += 1
        elif agota_o:
            i += 1
        else:
            j += 1
    return {"asignacion": asignacion, "basicas": sorted(basicas), "pasos": pasos}
