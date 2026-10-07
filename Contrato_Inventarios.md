# Contrato de `/api/inventarios`

`POST /api/inventarios` recibe JSON con `modelo` como discriminador: `eoq`, `eoq_faltantes`, `eop`, `eop_deficit`, `eoq_descuentos`, `abc` o `probabilistico`. `decimales` es opcional y vale 4. El schema rechaza campos desconocidos (`extra="forbid"`). Los errores de validación HTTP 422 tienen forma `{ "detail": "mensaje" }`; ante varios errores, el handler de `RequestValidationError` los une con `"; "`.

## Requests

- `eoq`: `C1`, `C2`, `D` positivos y exactamente uno entre `C3` e `i`. `C3` es el costo de almacenamiento directo; `i` es una tasa anual y requiere `C1>0`, calculándose `C3=i·C1`. Admite `L>=0`, `unidad_tiempo` y `unidad_L` opcionales.
- `eoq_faltantes`: `C2`, `C3`, `C4`, `D` positivos; no acepta `i` ni `C1`. `unidad_tiempo` es opcional.
- `eop`: `C2`, `D`, `P` positivos con `P>D`, exactamente uno entre `C3` e `i`, y `C1` opcional con valor predeterminado 0. Si se usa `i`, `C1>0`. Admite `L>=0`, `unidad_tiempo` y `unidad_L` opcionales.
- `eop_deficit`: `C2`, `C4`, `D`, `P` positivos con `P>D`, exactamente uno entre `C3` e `i`, y `C1` opcional con valor predeterminado 0. Si se usa `i`, `C1>0`. `unidad_tiempo` es opcional.
- `eoq_descuentos`: `D`, `C2`, `i` positivos; `D` e `i` se expresan en base anual porque este modelo no recibe `unidad_tiempo`. `intervalos` es una lista de `{minimo, maximo, C1}`, con `maximo>minimo` y último `maximo=null`. El primer mínimo es 0 o 1.
- `abc`: `items` es una lista de `{nombre, demanda, costo_unitario}` con valor monetario total positivo; `umbral_a` y `umbral_b` son opcionales (80 y 95), con `umbral_a<umbral_b`.
- `probabilistico`: `D>0`, `L>=0`, `sigma>=0`, `nivel_servicio` entre 0 y 1 exclusivo; `Q0`, `T`, `unidad_tiempo` y `unidad_L` son opcionales.

`unidad_tiempo` acepta `dia`, `semana`, `mes` o `anio`. Al indicarla, D y P se convierten a tasas anuales y los costos por unidad de tiempo dados explícitamente (C3/C4) se convierten a tasas anuales. La tasa `i` del mixin es anual; el C3 calculado como `i·C1` ya es anual y no se convierte. `unidad_L` convierte L a años; si no se proporciona, se usa `unidad_tiempo`. Si se omiten ambas, L ya está en años. Indica `unidad_L` cuando L venga en una unidad distinta a la de D.

En el modelo probabilístico, `T` es el período de sigma y usa la misma unidad de entrada que L. Si se omite, `IS=Z·sigma`; si se envía, `IS=Z·sigma·√(L/T)`. Si `Q0` se omite, no se incluyen `Ip` ni `Imax` en resultados.

### Intervalos de descuento

Se aceptan intervalos que inician en 0 o 1. Para cada intervalo finito, el mínimo del siguiente puede ser igual al máximo anterior (`0–500`, `500–1000`) o una unidad mayor (`0–499`, `500–999`). El último intervalo es ilimitado (`maximo:null`). Esta regla tolerante queda pendiente de confirmación con la ingeniera para los formatos usados en clase.

## Response

HTTP 200 devuelve `{ "modelo": string, "resultados": object, "pasos": array, "tabla": array|null, "curva_costo": array|null, "advertencias": array }`. Cada paso tiene `{ "titulo", "formula", "sustitucion", "valor" }` y explica una operación con sustitución numérica.

Claves de `resultados`:

- `eoq`: `Q`, `N`, `t`, `CT`; añade `NR` si se envía `L`.
- `eoq_faltantes`: `Q`, `S`, `IM`, `faltante`, `t`, `t1`, `t2`, `Cv`. Aquí `S` e `IM` representan el inventario máximo.
- `eop`: `Q`, `IM`, `t1`, `t2`, `t`, `Cv`, `CT`; añade `NR` si se envía `L`.
- `eop_deficit`: `Q`, `S`, `faltante_max`, `IM`, `t1`, `t2`, `t3`, `t4`, `t`, `Cv`, `CT`. Aquí `S` y `faltante_max` representan el faltante máximo; `IM` es inventario máximo.
- `eoq_descuentos`: `Q`, `CT`, `C1` del intervalo ganador. `tabla` tiene una fila por intervalo, con `minimo`, `maximo`, `C1`, `Q_prima`, `Q_ajustada`, `CT`.
- `abc`: `valor_total`, umbrales y `resumen_zonas`; `tabla` contiene los artículos ordenados con valor anual, porcentajes, acumulado y zona. `resumen_zonas` reporta por zona A/B/C el número y porcentaje de artículos, y el valor y porcentaje monetario.
- `probabilistico`: `Z`, `IS`, `PR`; cuando se proporciona `Q0`, también `Ip` e `Imax`.

`curva_costo` es una lista de puntos `{ "Q": number, "CT": number }` en los modelos con costos determinísticos. Es `null` para `abc`, `eoq_descuentos` y `probabilistico`.

Las fórmulas de EOQ con faltantes y producción con déficit están corregidas respecto al formulario de clase; estos modelos incluyen una advertencia.

### Ejemplo de request EOQ

```json
{"modelo":"eoq","C1":10,"C2":50,"C3":2,"D":1000,"decimales":4}
```

### Ejemplo de response EOQ

```json
{
  "modelo": "eoq",
  "resultados": {"Q": 223.6068, "N": 4.4721, "t": 0.2236, "CT": 10447.2136},
  "pasos": [
    {"titulo":"Lote económico","formula":"Q* = √(2·C2·D / C3)","sustitucion":"√(2·50·1000 / 2)","valor":223.6068},
    {"titulo":"Número de pedidos","formula":"N = D / Q*","sustitucion":"1000 / 223.6068","valor":4.4721},
    {"titulo":"Tiempo entre pedidos","formula":"t = Q* / D","sustitucion":"223.6068 / 1000","valor":0.2236},
    {"titulo":"Costo total anual","formula":"CT = C1·D + C2·D/Q* + C3·Q*/2","sustitucion":"10·1000 + 50·1000/223.6068 + 2·223.6068/2","valor":10447.2136}
  ],
  "tabla": null,
  "curva_costo": [
    {"Q":111.8034,"CT":10559.017},{"Q":117.5369,"CT":10542.9352},{"Q":123.2704,"CT":10528.8827},
    {"Q":129.0039,"CT":10516.589},{"Q":134.7374,"CT":10505.8296},{"Q":140.4709,"CT":10496.4165},
    {"Q":146.2044,"CT":10488.1913},{"Q":151.938,"CT":10481.0197},{"Q":157.6715,"CT":10474.7866},
    {"Q":163.405,"CT":10469.3932},{"Q":169.1385,"CT":10464.7542},{"Q":174.872,"CT":10460.7954},
    {"Q":180.6055,"CT":10457.452},{"Q":186.339,"CT":10454.6672},{"Q":192.0725,"CT":10452.3909},
    {"Q":197.806,"CT":10450.5789},{"Q":203.5395,"CT":10449.1921},{"Q":209.273,"CT":10448.1954},
    {"Q":215.0065,"CT":10447.5576},{"Q":220.74,"CT":10447.2508},{"Q":223.6068,"CT":10447.2136},
    {"Q":226.4736,"CT":10447.2499},{"Q":232.2071,"CT":10447.5321},{"Q":237.9406,"CT":10448.0771},
    {"Q":243.6741,"CT":10448.8662},{"Q":249.4076,"CT":10449.8826},{"Q":255.1411,"CT":10451.1111},
    {"Q":260.8746,"CT":10452.5376},{"Q":266.6081,"CT":10454.1493},{"Q":272.3416,"CT":10455.9346},
    {"Q":278.0751,"CT":10457.8826},{"Q":283.8086,"CT":10459.9837},{"Q":289.5421,"CT":10462.2286},
    {"Q":295.2756,"CT":10464.6089},{"Q":301.0092,"CT":10467.1171},{"Q":306.7427,"CT":10469.7457},
    {"Q":312.4762,"CT":10472.4884},{"Q":318.2097,"CT":10475.3388},{"Q":323.9432,"CT":10478.2912},
    {"Q":329.6767,"CT":10481.3404},{"Q":335.4102,"CT":10484.4814}
  ],
  "advertencias": []
}
```
