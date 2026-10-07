from fractions import Fraction


def resolver(oferta, demanda, costos):
    o, d = list(oferta), list(demanda)
    c = costos
    m, n = len(o), len(d)
    asignacion = [[Fraction(0) for _ in range(n)] for _ in range(m)]
    basicas, pasos = set(), []

    def celda_menor(celdas):
        minimo = min(c[i][j] for i, j in celdas)
        iguales = [(i, j) for i, j in celdas if c[i][j] == minimo]
        return min(iguales, key=lambda ij: (-min(o[ij[0]], d[ij[1]]), ij[0], ij[1]))

    while any(x > 0 for x in o) and any(x > 0 for x in d):
        filas = [i for i in range(m) if o[i] > 0]
        columnas = [j for j in range(n) if d[j] > 0]
        activas = [(i, j) for i in filas for j in columnas]
        penal_f, penal_c = {}, {}
        cierre = len(filas) == 1 or len(columnas) == 1
        linea = None
        empatadas = []

        if cierre:
            menor_costo = min(c[i][j] for i, j in activas)
            i, j = min((celda for celda in activas if c[celda[0]][celda[1]] == menor_costo),
                       key=lambda celda: (celda[0], celda[1]))
            penalizacion = None
        else:
            lineas = []
            for i0 in filas:
                celdas = [(i0, j) for j in columnas]
                orden = sorted(c[i][j] for i, j in celdas)
                penal = orden[1] - orden[0] if len(orden) > 1 else orden[0]
                penal_f[i0] = penal
                ci, cj = celda_menor(celdas)
                volumen = min(o[ci], d[cj])
                lineas.append((penal, volumen, 0, i0, (ci, cj)))
            for j0 in columnas:
                celdas = [(i, j0) for i in filas]
                orden = sorted(c[i][j] for i, j in celdas)
                penal = orden[1] - orden[0] if len(orden) > 1 else orden[0]
                penal_c[j0] = penal
                ci, cj = celda_menor(celdas)
                volumen = min(o[ci], d[cj])
                lineas.append((penal, volumen, 1, j0, (ci, cj)))
            max_penal = max(x[0] for x in lineas)
            candidatas = [x for x in lineas if x[0] == max_penal]
            max_volumen = max(x[1] for x in candidatas)
            empatadas = [x for x in candidatas if x[1] == max_volumen]
            elegida = min(empatadas, key=lambda x: (x[2], x[3]))
            penalizacion, _, tipo, indice, (i, j) = elegida
            linea = {"tipo": "fila" if tipo == 0 else "columna", "indice": indice}
            empate_datos = [[x[2], x[3]] for x in empatadas] if len(empatadas) > 1 else None

        cantidad = min(o[i], d[j])
        asignacion[i][j] = cantidad
        basicas.add((i, j))
        o[i] -= cantidad
        d[j] -= cantidad
        agota_o, agota_d = o[i] == 0, d[j] == 0
        pasos.append({
            "n": len(pasos) + 1, "celda": [i, j], "cantidad": cantidad,
            "oferta_restante": o.copy(), "demanda_restante": d.copy(),
            "elimina": "ambas" if agota_o and agota_d else "fila" if agota_o else "columna",
            "descripcion": f"Asignar {cantidad} en ({i + 1}, {j + 1}) por Vogel",
            "penalizaciones_filas": penal_f, "penalizaciones_columnas": penal_c,
            "penalizacion_maxima": penalizacion, "linea": linea,
            "empate": empate_datos if not cierre else None, "cierre": cierre,
        })
    return {"asignacion": asignacion, "basicas": sorted(basicas), "pasos": pasos}
