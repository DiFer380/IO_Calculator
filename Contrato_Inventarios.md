# Contrato de `/api/inventarios`

`POST /api/inventarios` recibe JSON con `modelo` como discriminador: `eoq`, `eoq_faltantes`, `eop`, `eop_deficit`, `eoq_descuentos`, `abc` o `probabilistico`. `decimales` es opcional y vale 4. El schema rechaza campos desconocidos (`extra="forbid"`). Los errores de validación HTTP 422 tienen forma `{ "detail": "mensaje" }`; ante varios errores, el handler de `RequestValidationError` los une con `"; "`.

## Requests

- `eoq`: `C1`, `C2`, `D` positivos y exactamente uno entre `C3` e `i`. `C3` es el costo de almacenamiento directo; `i` es una tasa anual y requiere `C1>0`, calculándose `C3=i·C1`. Admite `L>=0`, `unidad_tiempo` y `unidad_L` opcionales.
- `eoq_faltantes`: `C2`, `C3`, `C4`, `D` positivos; no acepta `i` ni `C1`. `unidad_tiempo` es opcional.
- `eop`: `C2`, `D`, `P` positivos con `P>D`, exactamente uno entre `C3` e `i`, y `C1` opcional con valor predeterminado 0. Si se usa `i`, `C1>0`. Admite `L>=0`, `unidad_tiempo` y `unidad_L` opcionales.
- `eop_deficit`: `C2`, `C4`, `D`, `P` positivos con `P>D`, exactamente uno entre `C3` e `i`, y `C1` opcional con valor predeterminado 0. Si se usa `i`, `C1>0`. `unidad_tiempo` es opcional.
- `eoq_descuentos`: `D`, `C2`, `i` positivos; `D` e `i` se expresan en base anual porque este modelo no recibe `unidad_tiempo`. `intervalos` es una lista de `{minimo, maximo, C1}`, con `maximo>minimo` y último `maximo=null`. El primer mínimo es 0 o 1.
- `abc`: `items` es una lista de `{nombre, demanda, costo_unitario}` con valor monetario total positivo; `umbral_a` y `umbral_b` son opcionales (75 y 95), con `umbral_a<umbral_b`. Cada zona termina en el artículo cuyo acumulado queda más cerca de su umbral, como en el ejemplo de clase.
- `probabilistico`: `D>0`, `sigma>=0`, `nivel_servicio` entre 0 y 1 exclusivo, y `L>=0` o `mu>=0` (demanda durante el tiempo de entrega; si se envía, `PR=mu+IS`). Opcionales: `Z` (si se omite, se toma como en la tabla normal: el primer valor con 2 decimales cuyo Φ alcanza `nivel_servicio`, p. ej. 80% → 0.85 y 95% → 1.65), `Q0`, `C2` y `C3` (si no hay `Q0`, calculan `Q=√(2·C2·D/C3)`; `C3` también da `costo_IS=C3·IS`), `T` (requiere `L`), `unidad_tiempo` y `unidad_L`.

`unidad_tiempo` acepta `dia`, `semana`, `quincena`, `mes` o `anio` e indica la unidad de D, P, C3 y C4. Los cálculos se hacen en esa unidad, así que los tiempos y costos del resultado salen en ella (la respuesta la devuelve en `unidad_tiempo`). La tasa `i` es anual: el C3 calculado como `i·C1` se divide entre el factor de la unidad. `unidad_L` convierte L a la unidad de D; si se omite, L ya está en esa unidad.

En el modelo probabilístico, `T` es el período de sigma y usa la misma unidad de entrada que L. Si se omite, `IS=Z·sigma`; si se envía, `IS=Z·sigma·√(L/T)`. Si `Q0` se omite, no se incluyen `Ip` ni `Imax` en resultados.

### Intervalos de descuento

Se aceptan intervalos que inician en 0 o 1. Para cada intervalo finito, el mínimo del siguiente puede ser igual al máximo anterior (`0–500`, `500–1000`) o una unidad mayor (`0–499`, `500–999`). El último intervalo es ilimitado (`maximo:null`). Esta regla tolerante queda pendiente de confirmación con la ingeniera para los formatos usados en clase.

## Response

HTTP 200 devuelve `{ "modelo": string, "unidad_tiempo": string|null, "resultados": object, "pasos": array, "tabla": array|null, "curva_costo": array|null, "advertencias": array }`. Cada paso tiene `{ "titulo", "formula", "sustitucion", "valor" }` y explica una operación con sustitución numérica.

Claves de `resultados`:

- `eoq`: `Q`, `N`, `t`, `CT`; añade `NR` si se envía `L`.
- `eoq_faltantes`: `Q`, `S`, `IM`, `faltante`, `t`, `t1`, `t2`, `Cv`, `Cv_clase`. Aquí `S` e `IM` representan el inventario máximo.
- `eop`: `Q`, `N`, `IM`, `t1`, `t2`, `t`, `Cv`, `CT`, `CT_clase`; añade `NR` si se envía `L`.
- `eop_deficit`: `Q`, `S`, `faltante_max`, `N`, `IM`, `t1`, `t2`, `t3`, `t4`, `t`, `Cv`, `CT`, `CT_clase`. Aquí `S` y `faltante_max` representan el faltante máximo; `IM` es inventario máximo.
- `eoq_descuentos`: `Q`, `CT`, `C1` del intervalo ganador. `tabla` tiene una fila por intervalo, con `minimo`, `maximo`, `C1`, `Q_prima`, `Q_ajustada`, `CT`.
- `abc`: `valor_total`, umbrales y `resumen_zonas`; `tabla` contiene los artículos ordenados con valor anual, porcentajes, acumulado y zona. `resumen_zonas` reporta por zona A/B/C el número y porcentaje de artículos, y el valor y porcentaje monetario.
- `probabilistico`: `Z`, `IS`, `PR`; `Q` si se calculó con `C2`/`C3`; `costo_IS` si hay `C3`; con lote (`Q0` o `Q`), también `Ip`, `Imax` y `t`.

`curva_costo` es una lista de puntos `{ "Q", "CT", "ordenar", "mantener" }` (más `"faltante"` en los modelos con faltante) en los modelos con costos determinísticos. Es `null` para `abc`, `eoq_descuentos` y `probabilistico`.

El formulario de clase tiene errores en Cv de EOQ con faltantes, CT de producción sin déficit y CT de producción con déficit. `Cv`/`CT` usan la fórmula correcta y `Cv_clase`/`CT_clase` reproducen la del formulario.

### Ejemplo de request EOQ

```json
{"modelo":"eoq","C1":10,"C2":50,"C3":2,"D":1000,"decimales":4}
```

### Ejemplo de response EOQ

`curva_costo` recortada a 3 de sus 41 puntos.

```json
{
  "modelo": "eoq",
  "unidad_tiempo": null,
  "resultados": {
    "Q": 223.6068,
    "N": 4.4721,
    "t": 0.2236,
    "CT": 10447.2136
  },
  "pasos": [
    {
      "titulo": "Lote económico",
      "formula": "Q* = √(2·C2·D / C3)",
      "sustitucion": "√(2·50·1000 / 2)",
      "valor": 223.6068
    },
    {
      "titulo": "Número de pedidos",
      "formula": "N = D / Q*",
      "sustitucion": "1000 / 223.6068",
      "valor": 4.4721
    },
    {
      "titulo": "Tiempo entre pedidos",
      "formula": "t = Q* / D",
      "sustitucion": "223.6068 / 1000",
      "valor": 0.2236
    },
    {
      "titulo": "Costo total",
      "formula": "CT = C1·D + C2·D/Q* + C3·Q*/2",
      "sustitucion": "10·1000 + 50·1000/223.6068 + 2·223.6068/2",
      "valor": 10447.2136
    }
  ],
  "tabla": null,
  "curva_costo": [
    {
      "Q": 111.8034,
      "CT": 10559.017,
      "ordenar": 447.2136,
      "mantener": 111.8034
    },
    {
      "Q": 223.6068,
      "CT": 10447.2136,
      "ordenar": 223.6068,
      "mantener": 223.6068
    },
    {
      "Q": 335.4102,
      "CT": 10484.4814,
      "ordenar": 149.0712,
      "mantener": 335.4102
    }
  ],
  "advertencias": []
}
```
