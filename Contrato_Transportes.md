# Contrato de `/api/transporte`

`POST /api/transporte` resuelve un problema de transporte de minimización. Si oferta y demanda difieren, se agrega al final un destino u origen ficticio, con costo cero. El tamaño máximo de entrada es 10 × 10; se permiten costos negativos. Los índices de filas y columnas de la respuesta son 0-based.

## Request

```json
{
  "oferta": [50, 70, 60],
  "demanda": [65, 50, 65],
  "costos": [[10, 5, 20], [12, 7, 9], [5, 7, 5]],
  "metodo_inicial": "vogel",
  "metodo_optimizacion": "multiplicadores",
  "etiquetas_origenes": ["Granero 1", "Granero 2", "Granero 3"],
  "etiquetas_destinos": ["Molino 1", "Molino 2", "Molino 3"],
  "decimales": 2
}
```

| Campo | Regla |
|---|---|
| `oferta` | Vector de 1 a 10 valores finitos, cada uno ≥ 0. |
| `demanda` | Vector de 1 a 10 valores finitos, cada uno ≥ 0. |
| `costos` | Matriz rectangular m × n de valores finitos. |
| `metodo_inicial` | Obligatorio: `esquina_noroeste`, `costo_minimo` o `vogel`. |
| `metodo_optimizacion` | `multiplicadores`, `banquillo` o `null`; por defecto `multiplicadores`. `null` devuelve solo la solución inicial. |
| `etiquetas_origenes`, `etiquetas_destinos` | Opcionales; por defecto `Origen i` y `Destino j`. |
| `decimales` | Entero de 0 a 8; por defecto 2. |

Oferta y demanda deben tener suma positiva. Los errores de validación responden 422 con `{ "detail": "mensaje" }`; una suma total nula responde 400 con ese formato.

## Response

La respuesta 200 tiene la siguiente estructura. Las listas de pasos, iteraciones, bases y envíos contienen los datos completos calculados.

```json
{
  "etiquetas": {"origenes": ["Granero 1"], "destinos": ["Molino 1"]},
  "balanceo": {
    "balanceado": true,
    "ficticio": null,
    "oferta": [50], "demanda": [50], "costos": [[10]]
  },
  "inicial": {
    "metodo": "vogel", "pasos": [], "asignacion": [[50]],
    "basicas": [[0, 0]], "celdas_degeneradas": [], "costo_total": 500
  },
  "optimizacion": {
    "metodo": "multiplicadores", "iteraciones": [], "optima": true,
    "soluciones_multiples": false, "celdas_alternativas": []
  },
  "solucion_final": {
    "asignacion": [[50]], "basicas": [[0, 0]], "costo_total": 500,
    "envios": [{"origen": 0, "destino": 0, "cantidad": 50,
                "costo_unitario": 10, "subtotal": 500}]
  },
  "comparacion": {"costo_inicial": 500, "costo_final": 500, "mejora": 0},
  "advertencias": []
}
```

`etiquetas` incluye el ficticio si se agregó, con etiqueta `Ficticio`. `balanceo` informa oferta, demanda y costos ya balanceados y describe el ficticio como `{ "tipo": "origen"|"destino", "indice": n, "cantidad": x }` o `null`.

Cada paso de la solución inicial incluye `n`, `celda`, `cantidad`, `oferta_restante`, `demanda_restante`, `elimina` y `descripcion`. Costo Mínimo agrega `costo` y `empate`; Vogel agrega penalizaciones de filas y columnas, `penalizacion_maxima`, `linea`, `empate` y `cierre`.

Cada iteración incluye `n`, `asignacion`, `basicas`, `costo_total` y `es_optima`. Una iteración no óptima también incluye `celda_entrante`, `ciclo`, `theta`, `celda_saliente` y `costo_siguiente`. multiplicadores incluye `u`, `v` y `costos_reducidos`; Stepping Stone incluye evaluaciones de todas las celdas no básicas, cada una con ciclo e índice. La última iteración es óptima.

Se informa en `advertencias` si se agregó un origen o destino ficticio, si se agregaron celdas básicas degeneradas de valor cero, si hubo pivotes con `theta = 0` o si existen óptimos alternativos. Los casos que excedan el tope de iteraciones responden 500 con `{ "detail": "mensaje" }`.

## Reglas deterministas

- Costo Mínimo: menor costo; empate por mayor volumen asignable y luego primera celda en orden fila-mayor.
- Vogel: penalización como diferencia de los dos menores costos activos (o el único costo); empates por mayor volumen asignable, luego fila antes que columna y luego índice menor. Al quedar una sola fila o columna activa, se cierra por menor costo sin calcular penalizaciones.
- La base se completa hasta `m+n−1` con celdas de valor cero, eligiendo en orden fila-mayor solo las que unan componentes distintas del grafo bipartito.
- multiplicadores y Stepping Stone eligen el costo reducido/índice más negativo, con empate por orden fila-mayor. Ambos deben producir la misma secuencia.
- La aritmética es exacta con fracciones; se redondea únicamente al serializar.
- Maximización, rutas prohibidas, capacidades por ruta, asignación, transbordo y exportación quedan fuera de v1.
