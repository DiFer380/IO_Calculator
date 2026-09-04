# Programación Lineal — Contrato de Backend y Notas de Implementación

> Módulo de programación lineal de **Calculag**. Cubre los cuatro métodos del curso:
> Gráfico, Simplex, Gran M y Dos Fases.

---

## 1. Decisiones de implementación

### 1.1 Aritmética exacta con fracciones

Todo el cálculo interno usa `fractions.Fraction`, no `float`. Una tabla simplex encadena
decenas de operaciones de renglón entre iteraciones: con decimales el error de redondeo se
acumula y las tablas dejan de coincidir con las del cuaderno. Con fracciones exactas, `1/6`
sigue siendo `1/6` en la iteración 5.

Consecuencias visibles:

- Las tablas se muestran con fracciones (`3/2`, `-5/7`), como en el material.
- La respuesta trae además el equivalente decimal (`decimal`, `z_decimal`) para lectura rápida.
- El usuario puede **escribir** fracciones en los coeficientes (`"3/2"`, `"60/13"`), igual
  que en el módulo de colas.

### 1.2 La M de la Gran M es simbólica, no un número grande

El material sugiere probar con `M = 500` para comparar `M−1.5` contra `M−2.5`. Eso funciona a
mano pero en código es frágil: con un M numérico suficientemente grande, los términos
independientes se pierden en el redondeo.

Aquí un coeficiente de la fila Z es un par `a + b·M` (clase `CoefM`). Al comparar dos
coeficientes se compara primero `b` y solo si empatan se compara `a` — que es exactamente lo
que significa "M arbitrariamente grande", resuelto de forma exacta y sin elegir ningún valor.

La misma estructura sirve para Simplex y Dos Fases, donde `b` simplemente vale 0. Así los tres
métodos comparten un único motor de iteración.

### 1.3 Convención de la fila objetivo

La función objetivo siempre se escribe despejada e igualada a cero:

```
Z − c₁X₁ − c₂X₂ − ... = 0
```

es decir, la fila Z guarda los coeficientes con signo cambiado (−cⱼ). Con esa convención los
dos criterios del curso quedan consistentes en todos los métodos:

| | Maximizar | Minimizar |
|---|---|---|
| Variable entrante | coeficiente **más negativo** | coeficiente **más positivo** |
| Criterio de paro | no quedan negativos | no quedan positivos |

y el lado derecho de la fila Z se lee **directamente** como el valor de Z, sin cambiarle el
signo. Verificado contra los cuatro ejemplos resueltos del material (Z = −33, 21, 115 y 175).

### 1.4 Regla de Bland como red de seguridad

La regla del curso (coeficiente mayor) puede ciclar en problemas degenerados. A partir de la
iteración 30 el motor cambia a la regla de Bland, que es más lenta pero tiene terminación
garantizada. En un problema de examen nunca se llega ahí, así que el recorrido normal no
cambia; cuando se activa, la iteración lo indica con `regla_bland: true` y el frontend lo avisa.

Los empates en la razón mínima se rompen por la fila de más arriba (o por menor índice de
columna bajo Bland), de modo que el resultado es determinista.

### 1.5 Las artificiales no vuelven a entrar a la base

Una vez que una variable artificial sale de la base ya no puede volver a entrar. Su única
función es dar una columna identidad de arranque; reintroducirla solo puede alejar la solución
de la factibilidad.

### 1.6 Gran M: desempate entre "no acotado" e "infactible"

Este es el punto más delicado del módulo. Cuando la Gran M encuentra una columna sin
coeficientes positivos, eso **no** basta para concluir que el problema no está acotado: puede
ser que el modelo original sea infactible y el rayo no acotado exista solo en el problema
penalizado. El enunciado correcto es *"si el problema de la Gran M no está acotado, el
original es no acotado **o** infactible"*.

Para desempatar, cuando la Gran M reporta "no acotado" y el modelo tiene artificiales, se corre
aparte una verificación de factibilidad tipo Fase 1 (minimizar la suma de artificiales), que
nunca puede quedar no acotada porque r₀ está acotada inferiormente por 0. Si r₀ ≠ 0 el
veredicto es **infactible**; si r₀ = 0, es genuinamente **no acotado**.

Las Dos Fases son inmunes a esto por construcción: la Fase 1 establece la factibilidad antes de
tocar la función objetivo original.

### 1.7 Dos Fases: artificiales que sobreviven en cero

Al terminar la Fase 1 con r₀ = 0 puede quedar una artificial básica con valor 0 (degeneración o
restricción redundante). Antes de pasar a la Fase 2:

- si su fila tiene algún coeficiente no nulo en una columna no artificial, se pivotea ahí (la
  solución no cambia porque el valor es 0);
- si toda la fila es cero, la restricción era combinación lineal de las otras y se elimina,
  dejándolo anotado en `transicion.notas`.

### 1.8 Método gráfico: cómo se obtiene la región

1. Se calculan **todas** las intersecciones por pares entre las rectas de las restricciones y
   los dos ejes.
2. Cada punto candidato se verifica contra todas las restricciones y la no negatividad; los que
   fallan se conservan en la respuesta con el motivo del descarte, porque forman parte del
   procedimiento.
3. Los factibles son los vértices; se ordenan en sentido antihorario alrededor del centroide
   para poder dibujar el polígono.
4. Z se evalúa en cada vértice y se elige el mejor.

**No acotado:** se examina el cono de recesión `{d ≥ 0 : A d ≤/≥/= 0}`. En dos dimensiones sus
rayos extremos son los ejes o las direcciones a lo largo de la frontera de alguna restricción,
así que basta probar esa lista finita de candidatos y ver si alguno mejora Z indefinidamente.

**Infactible:** como la región siempre incluye `x ≥ 0`, es un poliedro puntiagudo: si no está
vacío tiene al menos un vértice. Por lo tanto "ningún candidato factible" equivale a
"infactible".

**Óptimos múltiples:** dos o más vértices empatados en el valor óptimo de Z.

### 1.9 Orden de las columnas

Las columnas se agrupan por tipo: primero las de decisión, luego holguras y excesos con
numeración corrida (S1, S2, S3...), y al final las artificiales (A1, A2...). Es el mismo orden
de las tablas del material, para poder comparar celda por celda.

---

## 2. Cuándo se usa cada método

```
¿Cuántas variables de decisión?
│
├── 2 variables ──────────────────────────────►  GRÁFICO (opción adicional, siempre disponible)
│
└── Y en cualquier caso, para resolver algebraicamente:
     │
     ├── Todas las restricciones son ≤ con b ≥ 0  ──►  SIMPLEX
     │
     └── Hay al menos una ≥ o =                   ──►  GRAN M  o  DOS FASES (elige el usuario)
```

**El orden importa:** primero se normalizan los lados derechos (si `b < 0` se multiplica la
fila por −1 y **se invierte la desigualdad**) y solo después se mira qué operadores quedaron.
Una restricción como `x₁ + x₂ ≤ −5` se convierte en `−x₁ − x₂ ≥ 5` y pasa a necesitar
artificiales, aunque en el formulario se haya escrito como ≤.

| Criterio | Gráfico | Simplex | Gran M | Dos Fases |
|---|---|---|---|---|
| Máx. variables | 2 | ilimitadas | ilimitadas | ilimitadas |
| Tipos de restricción | cualquiera | solo ≤ (b ≥ 0) | cualquiera | cualquiera |
| Variables artificiales | no | no | sí | sí |
| Detecta infactibilidad | sí (región vacía) | no aplica | sí (artificial ≠ 0) | sí (r₀ ≠ 0 en Fase 1) |
| Detecta no acotado | sí (cono de recesión) | sí | sí (con desempate) | sí |
| Número de tablas | — | una secuencia | una secuencia | dos secuencias |

El backend **rechaza con 400** un método que no aplica, en vez de calcular algo incorrecto:

- Simplex con restricciones ≥ o = (daría un resultado equivocado sin base factible inicial).
- Gran M o Dos Fases sin restricciones ≥ ni = (no hacen falta artificiales; corresponde Simplex).
- Gráfico con un número de variables distinto de 2.

Con `metodo: "auto"` el backend elige solo: Simplex si no hacen falta artificiales, Gran M si sí.

---

## 3. Contrato del endpoint

### 3.1 `POST /api/programacion-lineal`

**Request**

```json
{
  "tipo": "max",
  "objetivo": [50, 80],
  "restricciones": [
    { "coeficientes": [1, 2], "operador": "<=", "rhs": 120 },
    { "coeficientes": [1, 1], "operador": "<=", "rhs": 90 }
  ],
  "metodo": "auto",
  "decimales": 4,
  "nombres_variables": null
}
```

| Campo | Tipo | Requerido | Descripción |
|---|---|---|---|
| `tipo` | `"max"` \| `"min"` | sí | Sentido de la optimización |
| `objetivo` | lista de número o texto | sí | Coeficientes cⱼ. Acepta `"3/2"` para fracciones exactas |
| `restricciones` | lista, mínimo 1 | sí | Cada una con `coeficientes`, `operador` (`"<="`, `">="`, `"="`) y `rhs` |
| `metodo` | enum | no (default `"auto"`) | `"auto"`, `"grafico"`, `"simplex"`, `"granm"`, `"dosfases"` |
| `decimales` | int 0–10 | no (default 4) | Solo afecta a los equivalentes decimales; el cálculo es exacto |
| `nombres_variables` | lista de texto | no | Por defecto `X1, X2, ...` |

Cada restricción debe traer exactamente un coeficiente por variable.

**Response (200)**

```json
{
  "metodo": "granm",
  "metodo_nombre": "Método de la Gran M",
  "cuando_se_usa": "…",
  "estado": "optimo",
  "conclusion": "…",
  "seleccion": { "usado": "granm", "recomendado": "granm", "requiere_artificiales": true,
                 "metodos": [ { "clave": "simplex", "aplica": false, "motivo": "…" } ], "…": "…" },
  "modelo": { "objetivo": "min Z = 3/2X1 + 5/2X2", "restricciones": ["…"], "no_negatividad": "X1, X2 ≥ 0" },
  "normalizacion": [ { "restriccion": 2, "antes": "…", "despues": "…", "motivo": "…" } ],
  "forma_estandar": { "restricciones": [ { "numero": 1, "agregadas": [ … ], "ecuacion": "…" } ], "…": "…" },
  "grafico": null,
  "fases": [ { "nombre": "Gran M", "fila_objetivo": {…}, "canonizacion": {…},
               "tabla_inicial": {…}, "iteraciones": [ … ], "tabla_final": {…} } ],
  "solucion": { "variables": […], "auxiliares": […], "z": "115", "z_decimal": 115.0, "interpretacion": "…" },
  "comprobacion": { "filas": [ … ], "todo_correcto": true },
  "resumen": [ { "etiqueta": "Z mínimo", "valor": "115", "destacado": true } ],
  "notas": [ "…" ]
}
```

| Campo | Descripción |
|---|---|
| `estado` | `optimo`, `no_acotado`, `infactible` o `ciclado` |
| `seleccion` | Qué métodos aplican y por qué; le sirve al frontend para el selector |
| `normalizacion` | Filas cuyo `b` era negativo, con el antes y el después. Vacío si no hubo |
| `forma_estandar` | Qué se agregó a cada restricción y la ecuación resultante |
| `grafico` | Solo con `metodo: "grafico"`; `null` en los demás |
| `fases` | Una entrada por fase. Gráfico: vacío. Simplex y Gran M: 1. Dos Fases: 2 |
| `solucion.auxiliares` | Holguras y excesos con su interpretación (holgura 0 → restricción activa) |
| `comprobacion` | Sustitución de la solución en la F.O. y en cada restricción original. `null` si no hay óptimo |

**Estructura de una tabla** (`tabla_inicial`, `tabla_final`, `iteraciones[].tabla`):

```json
{
  "encabezados": ["Básicas", "Z", "X1", "X2", "S1", "S2", "S3", "A1", "R"],
  "filas": [
    { "basica": "Z",  "tipo": "objetivo",    "celdas": ["1", "M - 3/2", "M - 5/2", "0", "-M", "0", "0", "50M"] },
    { "basica": "S1", "tipo": "restriccion", "celdas": ["0", "2", "1", "1", "0", "0", "0", "90"] }
  ]
}
```

**Estructura de una iteración:**

| Campo | Descripción |
|---|---|
| `numero` | Número de iteración |
| `tabla` | Tabla con la que arranca la iteración |
| `criterio` | El criterio de entrada aplicado, en texto |
| `entra`, `coeficiente_entrante` | Variable que entra y su coeficiente en la fila Z |
| `razones` | **Todas** las filas, con numerador, denominador, razón y, si se descartó, el motivo |
| `sale`, `razon_minima`, `elemento_pivote` | Variable que sale y el pivote |
| `operaciones` | Operaciones de renglón ejecutadas, en texto (`F(Z) ← F(Z) − (M − 3/2)·F(X1)`) |
| `regla_bland` | `true` si esta iteración usó la regla de Bland |
| `conclusion` | Solo si la iteración detectó que el problema no está acotado |

**Bloque `grafico`:**

| Campo | Descripción |
|---|---|
| `restricciones[]` | Por recta: cortes con los ejes, prueba del origen y `segmento` ya recortado a la ventana |
| `candidatos[]` | Todas las intersecciones, factibles o no, con el motivo del descarte |
| `vertices[]` | Vértices factibles con la sustitución y el valor de Z; `optimo: true` en el mejor |
| `poligono` | Vértices en orden antihorario, listos para dibujar la región |
| `ventana` | `x_max` / `y_max` sugeridos para el plano |
| `rectas_objetivo[]` | La recta de la F.O. en su valor óptimo, recortada |
| `direccion_no_acotada` | Rayo por el que la región se va al infinito mejorando Z, o `null` |

### 3.2 `POST /api/programacion-lineal/analizar`

Mismo request; devuelve solo el análisis de qué métodos aplican, sin resolver. Le sirve al
frontend para armar el selector antes de calcular.

### 3.3 Errores

Convención del proyecto: status ≠ 2xx con `{"detail": "mensaje"}`.

---

## 4. Estructura del código

```
Backend/src/backend/
├── schemas/progLineal.py          Request de pydantic
├── routers/progLineal.py          Endpoints y traducción de errores a HTTP
└── services/ProgLineal/
    ├── comun.py                   Fracciones, CoefM (a + b·M), modelo, normalización de b
    ├── estandar.py                Conversión a forma estándar (holguras, excesos, artificiales)
    ├── motor.py                   Tabla simplex, canonización, pivoteo, bucle de iteración
    ├── salida.py                  Lectura de la tabla final y comprobación de la solución
    ├── simplex.py                 Simplex estándar
    ├── granm.py                   Gran M
    ├── dosfases.py                Dos Fases (+ verificar_factibilidad, que usa la Gran M)
    ├── grafico.py                 Método gráfico y geometría de la región
    └── resolver.py                Selección de método y armado de la respuesta
```

```
Frontend/CALC_IO/src/Components/
├── metodos/DatosProgLineal.jsx      Formulario y selector de método
├── metodos/ResultadoProgLineal.jsx  Resultado completo por secciones
└── proglineal/
    ├── TablaSimplex.jsx             Una tabla, con columna y fila pivote resaltadas
    ├── IteracionPL.jsx              Una iteración completa
    └── GraficoPL.jsx                Plano cartesiano en SVG
```

El motor de iteración (`motor.py`) es uno solo para los tres métodos algebraicos; lo único que
cambia entre ellos es cómo se construye la fila objetivo inicial y qué se hace antes y después
de iterar.

---

## 5. Verificación

Los cuatro ejemplos resueltos del material se reproducen **exactos**, incluidas las tablas
intermedias y el número de iteraciones:

| Ejemplo | Método | Resultado esperado | Estado |
|---|---|---|---|
| Sillas y mesas | Gráfico | (60, 30), Z = 5,400 | ✅ |
| TechTools | Gráfico | (10, 40), Z = 115 | ✅ |
| Tres restricciones mixtas | Gráfico | (500/3, 50/3), Z = 875/3 ≈ 291.67 | ✅ |
| min Z = −5x₁ − 4x₂ | Simplex | X1 = 5, X2 = 2, Z = −33 | ✅ |
| max Z = 5x₁ + 4x₂ | Simplex | X1 = 3, X2 = 3/2, Z = 21 | ✅ |
| TechTools | Gran M | X1 = 10, X2 = 40, Z = 115 | ✅ |
| min Xo = 2x₁ + x₂ + 3x₃ | Dos Fases | X1 = 35, X2 = 0, X3 = 35, Xo = 175 | ✅ |

Además se hizo validación cruzada sobre modelos aleatorios: el método gráfico enumera vértices
con código completamente independiente del de las tablas, así que sirve de verificación mutua.

- **1,251 comparaciones** con 2 variables (gráfico contra simplex / gran M / dos fases),
  cubriendo los tres estados (279 óptimos, 119 no acotados, 302 infactibles): **0 discrepancias**.
- **410 comparaciones** con 3 a 5 variables (Gran M contra Dos Fases): **0 discrepancias**.

La primera corrida encontró 4 discrepancias reales, todas del tipo descrito en 1.6 (Gran M
reportando "no acotado" en modelos infactibles); el desempate por Fase 1 las resolvió.
