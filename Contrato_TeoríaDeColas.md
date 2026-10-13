# Teoría de Colas — Referencia de Variables, Algoritmos y Contrato de Backend

> Documento generado a partir de `Teoria_de_Colas_Completo.md` para el módulo de teoría de colas de **Calculag**.

---

## 1. Glosario general de variables

| Símbolo | Nombre en el backend | Significado |
|---|---|---|
| λ | `lambda` | Tasa media de llegadas (clientes por unidad de tiempo) |
| μ | `mu` | Tasa media de servicio **por servidor** (clientes por unidad de tiempo) |
| S | `servidores` | Número de servidores en paralelo |
| K | `capacidad_sistema` | Capacidad máxima del sistema (fuente infinita, cola finita) |
| N (K en el formulario de fuente finita) | `tamano_poblacion` | Tamaño de la población (fuente finita) — **ojo**: el formulario original reutiliza la letra `K` tanto para "capacidad del sistema" como para "tamaño de población"; en el backend se separan en dos campos distintos para no confundirlos |
| k | `orden_erlang` | Orden de la distribución Erlang (solo M/Eₖ/1) |
| σ² | `varianza_servicio` | Varianza del tiempo de servicio (solo M/G/1) |
| ρ | `rho` | Factor de utilización del sistema |
| P₀ | `P0` | Probabilidad de que el sistema esté vacío |
| Pₙ | `Pn` | Probabilidad de tener exactamente n clientes en el sistema |
| L | `L` | Número promedio de clientes en el sistema |
| Lq | `Lq` | Número promedio de clientes en cola |
| W | `W` | Tiempo promedio en el sistema |
| Wq | `Wq` | Tiempo promedio en cola |
| λ̄ | `lambda_efectiva` | Tasa de llegada efectiva (modelos con capacidad o población finita) |
| Pw | `probabilidad_espera` | Probabilidad de que un cliente que llega tenga que esperar (Erlang C) |
| Cs | `costo_servidor` | Costo del servidor por unidad de tiempo (**opcional**) |
| Cq | `costo_espera` | Costo de espera/paro por unidad de tiempo (**opcional**) |
| Ct | `costo_unitario_total` | Costo unitario total, `Cs + Cq` |
| CTS | `costo_total_servicio` | Costo total de servicio |
| CTS̄ | `costo_total_ociosos` | Costo total de servidores ociosos |
| CTQ | `costo_total_espera` | Costo total de espera en cola |
| CTT | `costo_total` | Costo total del sistema |

**Importante — unidades:** λ y μ deben estar en la **misma unidad de tiempo** antes de calcular. Si el enunciado da μ como "minutos por cliente" hay que convertirlo a "clientes por hora" (o la unidad que use λ) antes de aplicar cualquier fórmula. Esto conviene validarlo/normalizarlo en el backend, no asumir que el usuario lo hace bien.

---

## 2. Modelos: variables, fórmulas y algoritmo de cálculo

Para cada modelo se listan: parámetros de entrada, validaciones antes de calcular, y el **orden** en que se deben calcular las salidas (para que el "paso a paso" que quieres mostrar en el frontend tenga una secuencia lógica).

### 2.1 M/M/1 (servidor simple, fuente y cola infinitas)

**Entradas:** λ, μ
**Validación:** λ < μ (si no, el sistema es inestable → error, no se puede resolver)

**Orden de cálculo:**
1. `ρ = λ / μ`
2. `P0 = 1 - ρ`
3. `Pn = ρ^n * (1 - ρ)` para cada n solicitado
4. `L = λ / (μ - λ)`
5. `W = 1 / (μ - λ)`
6. `Wq = W - 1/μ` (equivalente a `λ / (μ(μ-λ))`)
7. `Lq = λ * Wq`

---

### 2.2 M/M/S (S servidores en paralelo, fuente y cola infinitas)

**Entradas:** λ, μ, S
**Validación:** `ρ = λ/(Sμ) < 1`

**Orden de cálculo:**
1. `ρ = λ / (S·μ)`
2. `P0 = 1 / [ Σ_{n=0}^{S-1} (λ/μ)^n / n! + (1/S!)·(λ/μ)^S · 1/(1-ρ) ]`
3. `Pn` según el rango:
   - Si `0 ≤ n ≤ S`: `Pn = (λ/μ)^n / n! · P0`
   - Si `n > S`: `Pn = (λ/μ)^n / (S! · S^(n-S)) · P0`
4. `Lq = [P0 · (λ/μ)^S · ρ] / [S! · (1-ρ)²]`
5. `L = Lq + λ/μ`
6. `Wq = Lq / λ`
7. `W = Wq + 1/μ`
8. (opcional, útil como métrica extra) `Pw = (λ/μ)^S / (S!·(1-ρ)) · P0` — probabilidad de que un cliente que llega tenga que esperar (aparece en el ejemplo del taller de lavado como `P_W ≈ 0.738`)

**Nota:** cuando `S = 1` este modelo se reduce exactamente a M/M/1; es útil para validar tu implementación cruzando resultados.

---

### 2.3 M/M/1/K (fuente infinita, cola finita, servidor simple)

**Entradas:** λ, μ, K (`capacidad_sistema`)
**Nota:** aquí ρ **puede ser ≥ 1** porque el sistema es estable de todas formas (la cola tiene tope K). Hay que ramificar el cálculo:

**Caso ρ ≠ 1:**
1. `ρ = λ / μ`
2. `P0 = (1 - ρ) / (1 - ρ^(K+1))`
3. `Pn = ρ^n · P0` para n = 0..K
4. `L = ρ/(1-ρ) - (K+1)ρ^(K+1)/(1-ρ^(K+1))`

**Caso especial ρ = 1 (λ = μ):**
1. `Pn = 1/(K+1)` para todo n = 0..K
2. `L = K/2`

**Continúa igual en ambos casos:**
5. `Lq = L - (1 - P0)`
6. `λ̄ = λ · (1 - P_K)` (tasa efectiva; los clientes que llegan cuando el sistema está lleno se pierden)
7. `W = L / λ̄`
8. `Wq = Lq / λ̄`

Este es el modelo del ejemplo de la tienda (λ=4, μ=6, K=3) que viene resuelto en el documento — sirve como caso de prueba directo para tu backend.

---

### 2.4 M/M/S/K (fuente infinita, cola finita, S servidores, S < K)

**Entradas:** λ, μ, S, K
**Validación:** `S < K` (si S ≥ K no tiene sentido el modelo — no hay cola posible)

**Orden de cálculo:**
1. `ρ = λ / (S·μ)`
2. `P0 = 1 / [ Σ_{n=0}^{S} (λ/μ)^n/n! + (λ/μ)^S/S! · Σ_{n=S+1}^{K} (λ/(μS))^(n-S) ]`
3. `Pn`:
   - `0 ≤ n ≤ S`: `Pn = (λ/μ)^n/n! · P0`
   - `S ≤ n ≤ K`: `Pn = (λ/μ)^n / (S!·S^(n-S)) · P0`
   - `n > K`: `Pn = 0`
4. `Lq = [P0·(λ/μ)^S·ρ] / [S!·(1-ρ)²] · [1 - ρ^(K-S) - (K-S)ρ^(K-S)(1-ρ)]`
5. `L = Σ_{n=0}^{S-1} n·Pn + Lq + S·(1 - Σ_{n=0}^{S-1} Pn)`
6. `λ̄ = λ·(1 - P_K)`
7. `W = L / λ̄`
8. `Wq = Lq / λ̄`

---

### 2.5 M/M/1/K con fuente finita (población finita, servidor simple)

⚠️ **Colisión de notación**: en el formulario original esto se llama "M/M/1/K" igual que 2.3, pero aquí **K es el tamaño de la población**, no la capacidad del sistema. En el backend usa `tamano_poblacion`, nunca reutilices `capacidad_sistema` para esto.

**Entradas:** λ (tasa de llegada por unidad de la población), μ, N (`tamano_poblacion`, antes K)

**Orden de cálculo:**
1. `P0 = 1 / Σ_{n=0}^{N} [ N!/(N-n)! · (λ/μ)^n ]`
2. `Pn = N!/(N-n)! · (λ/μ)^n · P0` para n = 1..N
3. `L = N - (μ/λ)·(1 - P0)`
4. `Lq = N - ((λ+μ)/λ)·(1 - P0)`
5. `λ̄ = λ·(N - L)`
6. `W = L / λ̄`
7. `Wq = Lq / λ̄`

---

### 2.6 M/M/S/K con fuente finita (población finita, S servidores)

**Entradas:** λ, μ, S, N (`tamano_poblacion`)

**Orden de cálculo:**
1. `P0 = 1 / [ Σ_{n=0}^{S-1} N!/((N-n)!·n!) · (λ/μ)^n + Σ_{n=S}^{N} N!/((N-n)!·S!·S^(n-S)) · (λ/μ)^n ]`
2. `Pn`:
   - `0 ≤ n ≤ S`: `Pn = N!/((N-n)!·n!) · (λ/μ)^n · P0`
   - `S ≤ n ≤ N`: `Pn = N!/((N-n)!·S!·S^(n-S)) · (λ/μ)^n · P0`
3. `Lq = Σ_{n=S}^{N} (n-S)·Pn`
4. `L = Σ_{n=0}^{S-1} n·Pn + Lq + S·(1 - Σ_{n=0}^{S-1} Pn)`
5. `λ̄ = λ·(N - L)`
6. `W = L / λ̄`
7. `Wq = Lq / λ̄`

---

### 2.7 M/G/1 (servicio general — fórmula de Pollaczek-Khintchine)

**Entradas:** λ, μ, σ² (`varianza_servicio`)
**Validación:** `ρ = λ/μ < 1`

**Orden de cálculo:**
1. `ρ = λ / μ`
2. `P0 = 1 - ρ`
3. `Lq = (λ²·σ² + ρ²) / (2·(1-ρ))`
4. `L = ρ + Lq`
5. `Wq = Lq / λ`
6. `W = Wq + 1/μ`

**Nota:** este modelo **no tiene fórmula cerrada para Pn** en el material — solo entrega L, Lq, W, Wq y P0. En la respuesta del backend, `distribucion_probabilidades` debería venir vacío o solo con P0 para este modelo.

---

### 2.8 M/D/1 (servicio determinístico — caso especial de M/G/1 con σ²=0)

**Entradas:** λ, μ
**Validación:** `ρ = λ/μ < 1`

**Orden de cálculo:**
1. `ρ = λ / μ`
2. `P0 = 1 - ρ`
3. `Lq = ρ² / (2·(1-ρ))`
4. `Wq = Lq / λ`
5. `W = Wq + 1/μ`
6. `L = λ · W`

Puedes implementarlo como un caso particular de M/G/1 con `varianza_servicio = 0` internamente, o como algoritmo independiente — da el mismo resultado.

---

### 2.9 M/Eₖ/1 (servicio Erlang de orden k)

**Entradas:** λ, μ, k (`orden_erlang`, entero ≥ 1)
**Validación:** `ρ = λ/μ < 1`

**Orden de cálculo:**
1. `ρ = λ / μ`
2. `P0 = 1 - ρ`
3. `Lq = (1+k)/(2k) · λ² / (μ·(μ-λ))`
4. `Wq = (1+k)/(2k) · λ / (μ·(μ-λ))`
5. `W = Wq + 1/μ`
6. `L = λ · W`

**Nota:** cuando k=1, Erlang de orden 1 es la exponencial, y esto debería reducirse a M/M/1 — otro buen caso de prueba cruzada. Esta derivación quedó confirmada de forma independiente por la tesis "Modelos de Teoría de Colas" (Gabriel Esteban Velázquez): se obtiene aplicando Pollaczek-Khintchine con `σ² = 1/(kμ²)` sobre M/G/1, y el resultado algebraico es exactamente el mismo `Lq = (1+k)/(2k) · λ²/(μ(μ-λ))` que trae el formulario del curso.

### 2.9b M/Eₖ/s (servicio Erlang, S servidores) — identificador `meks`

**Entradas:** λ, μ, S (`servidores`), k (`orden_erlang`, entero ≥ 1)
**Validación:** `ρ = λ/(S·μ) < 1`

**Orden de cálculo (fórmula del curso, `mEks.pdf`):**
1. `ρ = λ / (S·μ)`
2. `Lq = (λ²/(k·μ²) + ρ²) / (2·(1-ρ))`  (Pollaczek-Khintchine con `σ² = 1/(kμ²)`)
3. `Wq = Lq / λ`
4. `W = Wq + 1/μ`
5. `L = λ · W`

**Caso de prueba (ejemplo 2 del PDF):** S=2, λ=12, μ=15, k=2 → `ρ=0.4`, `Lq=0.4`, `Wq=2 min`, `W=6 min`, `L=1.2`. Con S=1 el resultado coincide con `mek1`.

⚠️ **Es la fórmula del curso, no una solución exacta.** M/Eₖ/s con S>1 **no tiene fórmula cerrada**: la tesis dice que no se ha derivado una solución general de estado estable y que se resuelve numéricamente o con tablas. La calculadora implementa la fórmula de las diapositivas (que aplica Pollaczek-Khintchine con varios servidores) para ser consistente con el curso, y lo advierte en el docstring de `meks.py` y en el texto de ayuda del frontend. No devuelve `P0`, `Pn` ni `Pw`.

---

### 2.10 M/D/S (servicio determinístico, S servidores) — identificador `mds`

**Entradas:** λ, μ, S (`servidores`)
**Validación:** `ρ = λ/μ < 1` (el router calcula ρ con un servidor, como la fórmula del curso)

**Orden de cálculo (fórmula del curso, `mds.pdf`):**
1. `ρ = λ / μ`
2. `Lq = λ² / (2μ(μ-λ))`  (Pollaczek-Khintchine con `σ² = 0`)
3. `Wq = Lq / λ`
4. `W = Wq + 1/μ`
5. `L = λ · W`

**Caso de prueba (ejemplo del PDF):** S=5, λ=9, μ=12 → `ρ=0.75`, `Lq=1.125`, `Wq=0.125`, `W=0.2083`, `L=1.875`. (El PDF trae dos erratas: `Wq = 0.013/9` debería ser `1.125/9`, y `Ls = 1.872` con sus propios valores da 1.875.)

⚠️ **Es la fórmula del curso, no una solución exacta.** Esta fórmula **no depende de S** (da lo mismo que M/D/1) y M/D/s con S>1 **no tiene fórmula cerrada** (la tesis habla de un método complicado y de tabulaciones). Se implementó así para ser consistente con el curso; S solo interviene en los costos (servidores ociosos, `S - L + Lq`). Si la Inga. Nora García prefiere limitarlo a S=1 o usar una aproximación (p. ej. Sakasegawa), solo cambia `services/Colas/mds.py`. No devuelve `P0`, `Pn` ni `Pw`.

---

### 2.10b M/M/S/S (pérdida de Erlang, sin cola) — identificador `mmss`

**Entradas:** λ, μ, S (`servidores`; la capacidad del sistema es S)
**Validación:** no exige `ρ < 1` (sin cola, siempre es estable); ρ = λ/(S·μ) puede ser ≥ 1.

**Orden de cálculo (exacto):**
1. `a = λ/μ`
2. `Pn = (aⁿ/n!) / Σ_{j=0..S} aʲ/j!`  para n = 0..S (`P0` es el caso n=0)
3. `B = P_S` — probabilidad de bloqueo (Erlang B); va en `probabilidad_sistema_lleno`
4. `λ̄ = λ(1 - B)`
5. `L = a(1 - B)`, `Lq = 0`, `W = 1/μ`, `Wq = 0`
6. Utilización real por servidor: `L / S · 100`

**Caso de prueba (ejemplo del curso):** S=3, λ=10, μ=20 → `B = 0.012658`, `P0 = 0.607595`, `λ̄ = 9.873418`, `L = 0.493671`. Verificable con la recursión `B(S) = a·B(S-1) / (S + a·B(S-1))`.

Admite `tipo_costos = "detallado"` con `costo_perdida` (Cp), ya que existe probabilidad de rechazo.

---

### 2.10c Modelos generales M/G/s, G/G/1, G/G/s, G/D/1 y G/D/s — identificadores `mgs`, `gg1`, `ggs`, `gd1`, `gds`

**Ninguno tiene fórmula cerrada exacta.** La calculadora usa la aproximación de **Allen-Cunneen** (para S=1 equivale a Kingman / Pollaczek-Khintchine ajustada). Los resultados son aproximados y no se devuelve `P0` ni `Pn`. Núcleo compartido: `services/Colas/gen.py` (cada modelo es un envoltorio fino).

**Coeficientes de variación:** `Ca² = (λ·σₐ)²` (llegadas) y `Cs² = (μ·σ)²` (servicio), con σₐ = desviación estándar del tiempo **entre llegadas** (`sigma_llegadas`) y σ = desviación estándar del tiempo de **servicio** (`sigma`).

| Modelo | `modelo` | Servidores | Ca² | Cs² | Entradas |
|---|---|---|---|---|---|
| M/G/s | `mgs` | S | 1 (Poisson) | (μσ)² | λ, μ, S, σ |
| G/G/1 | `gg1` | 1 | (λσₐ)² | (μσ)² | λ, μ, σₐ, σ |
| G/G/s | `ggs` | S | (λσₐ)² | (μσ)² | λ, μ, S, σₐ, σ |
| G/D/1 | `gd1` | 1 | (λσₐ)² | 0 | λ, μ, σₐ |
| G/D/s | `gds` | S | (λσₐ)² | 0 | λ, μ, S, σₐ |

**Validación:** `ρ = λ/(S·μ) < 1`.

**Orden de cálculo:**
1. `ρ = λ / (S·μ)`
2. `Lq(M/M/s)`: con `a = λ/μ`, `Pw = (aˢ/(S!(1-ρ))) / (Σ_{n<S} aⁿ/n! + aˢ/(S!(1-ρ)))` (Erlang C) y `Lq(M/M/s) = Pw·ρ/(1-ρ)`; para S=1 es `ρ²/(1-ρ)`
3. `Lq ≈ Lq(M/M/s) · (Ca² + Cs²) / 2`
4. `Wq = Lq/λ`, `W = Wq + 1/μ`, `L = λ·W`

**Casos de prueba (consistencia con modelos exactos):** `ggs` con σₐ=1/λ y σ=1/μ reproduce `mms`; `mgs` con σ=1/μ reproduce `mms`; `gg1` con σₐ=1/λ y σ=1/μ reproduce `mm1`; `gg1` con σₐ=1/λ reproduce `mg1`; `gd1` con σₐ=1/λ reproduce `md1`. Ejemplo: λ=2, μ=3, σ=0.2, σₐ=0.5 en `gg1` da Lq≈0.9067 con σₐ=1/λ (igual que `mg1`).

**Errores:** falta `sigma` (mgs, gg1, ggs) o `sigma_llegadas` (gg1, ggs, gd1, gds) → 400; desviaciones negativas → 400.

---

### 2.11 Costos (opcional — aplica a todos los modelos resolubles)

No todos los problemas de teoría de colas traen costos, así que **este bloque es completamente opcional**: solo se calcula si el usuario envía `costo_servidor` (Cs) y `costo_espera` (Cq). Si no vienen, la respuesta trae `"costos": null` y los pasos del procedimiento no incluyen la parte de costos.

**Entradas:** Cs ≥ 0, Cq ≥ 0
**Validación:** son opcionales, pero **van en pareja** — si viene uno sin el otro, error 400 (el usuario puede mandar `0` en el que no aplique).

**Orden de cálculo** (usa L, Lq, Wq y λ̄ ya calculados por el modelo; S = 1 en los modelos de servidor simple):

1. `Ct = Cs + Cq`
2. Servidores ocupados en promedio: `Ls - Lq`
3. `CTS = Ct · (Ls - Lq)`
4. Servidores ociosos en promedio: `S - Ls + Lq`
5. `CTS̄ = Cs · (S - Ls + Lq)`
6. `CTQ = λ̄ · Cq · Wq`
7. `CTT = CTS + CTS̄ + CTQ`

**Sobre λ̄:** el bloque de costos siempre usa la **tasa de llegada efectiva** del modelo:
- Fuente finita (`mm1k_ff`, `mmsk_ff`): `λ̄ = λ·(N - L)`
- Capacidad finita (`mm1k`, `mmsk`, `mmss`): `λ̄ = λ·(1 - P_K)`
- Capacidad y fuente infinitas (`mm1`, `mms`, `mg1`, `md1`, `mek1`): no hay pérdida ni población finita, así que `λ̄ = λ`

Las fórmulas de apoyo `Lq = k - ((λ+μ)/λ)·(1 - P0)` y `Ls = Lq + (1 - P0)` que acompañan al formulario de costos son exactamente las del modelo de fuente finita de la sección 2.5 — no se recalculan aquí, se reutiliza lo que ya devolvió el modelo.

**Implementación:** vive en `services/Colas/comun.py::calcular_costos()`, que es genérica; cada modelo la invoca pasándole sus propios `L`, `Lq`, `Wq`, `λ̄` y `S`. Así el bloque de costos es idéntico en los 9 modelos y no hay fórmulas duplicadas.

---

### 2.12 Costo detallado con pérdidas (`tipo_costos = "detallado"`)

Modo alterno al de la sección 2.11 (`tipo_costos = "sistema"`, el valor por defecto). En vez de repartir el costo entre "servidores ocupados/ociosos", separa el costo por **de dónde nace** cada uno: espera en cola, capacidad instalada, clientes perdidos y otros costos de operación — siguiendo el material "Costos en teoría de colas" (MSc. Inga. Nora García).

**Entradas:**

| Campo | Símbolo | Unidad | Requerido |
|---|---|---|---|
| `costo_servidor` | Cs | Q/(servidor·hora) | junto con `costo_espera` |
| `costo_espera` | Cw | Q/(cliente·hora) | junto con `costo_servidor` |
| `costo_perdida` | Cp | Q/cliente perdido | opcional; **solo** válido si `modelo` es `mm1k`, `mmsk` o `mmss` (los únicos con PK) |
| `costo_otros` | Co | Q/hora | opcional, default 0 |

**Validación:** igual que 2.11, `costo_servidor` y `costo_espera` van en pareja (0 si no aplica). Si viene `costo_perdida` pero `tipo_costos` no es `"detallado"`, o el modelo no tiene capacidad finita (no es `mm1k`/`mmsk`), error 400.

**Orden de cálculo** (usa `Lq` y `S` ya calculados por el modelo; para `mm1k`/`mmsk`/`mmss` también usa λ y `PK` = `probabilidad_sistema_lleno`):

1. `Cq = Cw · Lq` — costo de espera en cola
2. `Ccap = Cs · S` — costo de capacidad
3. `λperdida = λ · PK` (0 si el modelo no tiene capacidad finita o no se envió `Cp`)
4. `Cpérdida = Cp · λperdida`
5. `CT = Cq + Ccap + Cpérdida + Co`

**Implementación:** `services/Colas/comun.py::calcular_costos_detallado()`. `calcular_costos()` (2.11) hace de dispatcher: revisa `datos.tipo_costos` y delega en esta función cuando vale `"detallado"`, así ningún modelo necesita duplicar lógica de costos — solo `mm1k.py` y `mmsk.py` le pasan además `lamda` y `probabilidad_perdida` (PK), porque son los únicos modelos donde `Cp` tiene sentido.

**Response — bloque `costos` en modo detallado:**

```json
"costos": {
  "costo_servidor": 45,
  "costo_espera": 20,
  "costo_perdida": 25,
  "costo_otros": 0,
  "costo_espera_cola": 83.4,
  "costo_capacidad": 45,
  "lambda_perdida": 1.6,
  "costo_total_perdida": 40,
  "costo_total": 168.4
}
```

| Campo | Descripción |
|---|---|
| `costo_servidor`, `costo_espera`, `costo_perdida`, `costo_otros` | eco de Cs, Cw, Cp, Co tal como se enviaron (Co con su default de 0) |
| `costo_espera_cola` | Cq = Cw·Lq |
| `costo_capacidad` | Ccap = Cs·S |
| `lambda_perdida` | λperdida = λ·PK (0 si no aplica) |
| `costo_total_perdida` | Cpérdida = Cp·λperdida |
| `costo_total` | CT = Cq + Ccap + Cpérdida + Co |

---

## 3. Validaciones comunes a implementar antes de calcular

- λ > 0, μ > 0 siempre.
- Estabilidad: para modelos de capacidad infinita (M/M/1, M/M/S, M/G/1, M/D/1, M/Eₖ/1) exigir ρ < 1; si no, error 4xx.
- Para M/M/1/K y M/M/S/K: ρ puede ser ≥ 1, **no** rechazar por eso.
- S, K, N, k deben ser enteros positivos donde aplique.
- Para M/M/S/K (fuente infinita): validar S < K.
- **`mds` y `meks` con S>1:** no tienen fórmula cerrada exacta; el backend usa la fórmula de las diapositivas del curso (independiente de S en `mds`; Pollaczek-Khintchine con ρ=λ/(Sμ) en `meks`). Son aproximaciones, ver 2.9b y 2.10. `mek1` es solo para S=1; el multiservidor Erlang es `meks`.
- Costos: `costo_servidor` y `costo_espera` son opcionales y deben ir **los dos o ninguno**; ambos ≥ 0.
- Redondeo: define una sola precisión (p. ej. 4-6 decimales) y aplícala de forma consistente en todas las métricas para que no se vean resultados con distinta cantidad de decimales entre modelos.

---

## 4. Contrato del backend — endpoint `/api/colas`

Un solo formato de entrada y un solo formato de salida para **todos** los modelos de teoría de colas; los campos que no aplican a un modelo específico simplemente van en `null`.

> **Actualización:** el enum `modelo` se documentó originalmente en mayúsculas (`"MM1"`, `"MMS"`...). La implementación real (frontend y backend) usa minúsculas con guion bajo para las variantes de fuente finita (`"mm1"`, `"mms"`, `"mm1k"`, `"mmsk"`, `"mm1k_ff"`, `"mmsk_ff"`, `"mg1"`, `"md1"`, `"mek1"`, `"mds"`), así que este documento se actualizó para reflejar eso — es la fuente de verdad de aquí en adelante. Cuando el texto se refiera al modelo matemático en general se sigue usando la notación académica con barras (M/M/1, M/D/S, etc.); cuando se refiera al valor exacto que viaja en el JSON, se usa el identificador en minúscula entre backticks (`mm1`, `mds`, etc.).

### 4.1 Request

```json
{
  "modelo": "mm1",
  "lambda": 4,
  "mu": 6,
  "decimales": 4,
  "servidores": null,
  "capacidad_sistema": null,
  "tamano_poblacion": null,
  "orden_erlang": null,
  "varianza_servicio": null,
  "costo_servidor": null,
  "costo_espera": null
}
```

| Campo | Tipo | Requerido para | Descripción |
|---|---|---|---|
| `modelo` | string (enum) | siempre | `"mm1"`, `"mms"`, `"mm1k"`, `"mmsk"`, `"mm1k_ff"`, `"mmsk_ff"`, `"mg1"`, `"md1"`, `"mek1"`, `"mds"`, `"meks"`, `"mmss"`, `"mgs"`, `"gg1"`, `"ggs"`, `"gd1"`, `"gds"` |
| `lambda` | float > 0 | siempre | λ |
| `mu` | float > 0 | siempre | μ (por servidor) |
| `servidores` | int ≥ 1 | mms, mmsk, mmsk_ff, mds, meks, mmss, mgs, ggs, gds | S — en `mds` solo afecta a los costos (la fórmula del curso no depende de S) |
| `capacidad_sistema` | int ≥ 1 | mm1k, mmsk | K (capacidad del sistema, fuente infinita) |
| `tamano_poblacion` | int ≥ 1 | mm1k_ff, mmsk_ff | N (tamaño de la población, fuente finita) |
| `orden_erlang` | int ≥ 1 | mek1, meks | k |
| `varianza_servicio` | float ≥ 0 | mg1, mgs, gg1, ggs (alternativa a `sigma`; se convierte con σ = √σ²) | σ² |
| `sigma` | float ≥ 0 | mg1, mgs, gg1, ggs | σ, desviación estándar del tiempo de servicio |
| `sigma_llegadas` | float ≥ 0 | gg1, ggs, gd1, gds | σₐ, desviación estándar del tiempo entre llegadas |
| `num_probabilidades` | int ≥ 1 (opcional; sin enviar: 10 en mm1/mms, rango completo n=0..K o N en los modelos finitos) | todos excepto mg1/md1/mek1/mds/meks/mgs/gg1/ggs/gd1/gds | cuántos valores de Pₙ devolver (n = 0..min(num_probabilidades-1, K o N si aplica)) |
| `tipo_costos` | string (enum), default `"sistema"` | ninguno — solo aplica si se piden costos | `"sistema"` (2.11, desglose por servidores ocupados/ociosos) o `"detallado"` (2.12, desglose por espera/capacidad/pérdidas/otros) |
| `costo_servidor` | float ≥ 0 (opcional) | ninguno — es opcional en todos | Cs, costo del servidor por unidad de tiempo. Va en pareja con `costo_espera` |
| `costo_espera` | float ≥ 0 (opcional) | ninguno — es opcional en todos | Cq/Cw, costo de espera/paro por unidad de tiempo. Va en pareja con `costo_servidor` |
| `costo_perdida` | float ≥ 0 (opcional) | solo con `tipo_costos="detallado"` y modelo `mm1k`/`mmsk`/`mmss` | Cp, costo por cliente perdido (ver 2.12) |
| `costo_otros` | float ≥ 0 (opcional, default 0) | solo tiene efecto con `tipo_costos="detallado"` | Co, otros costos del sistema por unidad de tiempo (ver 2.12) |

Campos no requeridos por el modelo elegido pueden omitirse o mandarse en `null` — el backend los ignora, pero si vienen con un valor y el modelo no los usa, tampoco debería fallar por eso (simplemente los descarta).

### 4.2 Response (200 OK)

```json
{
  "modelo": "mm1k",
  "parametros": {
    "lambda": 4,
    "mu": 6,
    "servidores": null,
    "capacidad_sistema": 3,
    "tamano_poblacion": null,
    "orden_erlang": null,
    "varianza_servicio": null
  },
  "metricas": {
    "rho": 0.6667,
    "P0": 0.3692,
    "L": 0.8367,
    "Lq": 0.1651,
    "W": 0.2531,
    "Wq": 0.0499,
    "lambda_efectiva": 3.3053,
    "probabilidad_sistema_lleno": 0.1094,
    "probabilidad_espera": null,
    "utilizacion_porcentual": 66.67
  },
  "distribucion_probabilidades": [
    { "n": 0, "valor": 0.3692 },
    { "n": 1, "valor": 0.2461 },
    { "n": 2, "valor": 0.1641 },
    { "n": 3, "valor": 0.1094 }
  ],
  "pasos": [
    { "orden": 1, "descripcion": "Factor de utilización", "formula": "ρ = λ/μ", "resultado": 0.6667 },
    { "orden": 2, "descripcion": "Probabilidad de sistema vacío", "formula": "P0 = (1-ρ)/(1-ρ^(K+1))", "resultado": 0.3692 },
    { "orden": 3, "descripcion": "Número promedio en el sistema", "formula": "L = ρ/(1-ρ) - (K+1)ρ^(K+1)/(1-ρ^(K+1))", "resultado": 0.8367 }
  ],
  "costos": null
}
```

Cuando sí se piden costos (`costo_servidor` y `costo_espera` en el request), `costos` deja de ser `null` y los pasos de costos se agregan al final de `pasos`:

```json
"costos": {
  "costo_servidor": 10,
  "costo_espera": 40,
  "costo_unitario_total": 50,
  "servidores_ocupados": 0.436,
  "servidores_ociosos": 0.564,
  "costo_total_servicio": 21.8024,
  "costo_total_ociosos": 5.6395,
  "costo_total_espera": 8.139,
  "costo_total": 35.5809
}
```

| Campo | Descripción |
|---|---|
| `modelo` | eco del modelo solicitado |
| `parametros` | eco de los parámetros de entrada ya normalizados/validados |
| `metricas.rho` | ρ |
| `metricas.P0` | probabilidad de sistema vacío |
| `metricas.L`, `.Lq`, `.W`, `.Wq` | métricas estándar; siempre presentes salvo que el modelo no las defina (no es el caso de ninguno aquí) |
| `metricas.lambda_efectiva` | λ̄; solo no-null en modelos con capacidad o población finita (mm1k, mmsk, mmss, mm1k_ff, mmsk_ff) |
| `metricas.probabilidad_sistema_lleno` | P_K; solo no-null en modelos de capacidad finita (mm1k, mmsk, mmss) |
| `metricas.probabilidad_espera` | Pw (Erlang C); solo no-null en mms |
| `metricas.utilizacion_porcentual` | ρ × 100, como comodidad para el frontend |
| `distribucion_probabilidades` | lista de {n, valor}; vacía en mg1/md1/mek1/mds/meks/mgs/gg1/ggs/gd1/gds (no tienen Pₙ cerrada) |
| `pasos` | desglose ordenado del cálculo para mostrar "paso a paso" en el frontend — descripción en español, fórmula en notación matemática, y el resultado numérico de ese paso |
| `costos` | bloque **opcional**: `null` si el request no traía Cs y Cq; si los traía, los costos de la sección 2.11 (`costo_unitario_total`, `servidores_ocupados`, `servidores_ociosos`, `costo_total_servicio`, `costo_total_ociosos`, `costo_total_espera`, `costo_total`) |

### 4.3 Errores

Se mantiene la convención ya acordada del proyecto: cualquier error (parámetros inválidos, modelo inestable, S ≥ K, campos faltantes para el modelo elegido, etc.) responde con **status ≠ 2xx** y cuerpo:

```json
{ "detail": "mensaje descriptivo del error" }
```

Ejemplos de mensajes sugeridos:
- `"El sistema es inestable: λ debe ser menor que μ (o S·μ) para este modelo."`
- `"El campo 'servidores' es requerido para el modelo mms."`
- `"S debe ser menor que K en el modelo mmsk."`
- `"Para calcular costos se requieren ambos: el costo del servidor (Cs) y el costo de espera (Cq). Usa 0 en el que no aplique."`

---

## 5. Tabla resumen — qué campos usa cada modelo

| Modelo (`modelo`) | `servidores` | `capacidad_sistema` | `tamano_poblacion` | `orden_erlang` | `varianza_servicio` | `Pn` cerrada | ¿Fórmula cerrada confiable? |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| `mm1` | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ confirmado por 2 fuentes |
| `mms` | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ confirmado por 2 fuentes |
| `mm1k` | ❌ | ✅ | ❌ | ❌ | ❌ | ✅ | ✅ confirmado por 2 fuentes |
| `mmsk` | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ | ✅ confirmado por 2 fuentes |
| `mm1k_ff` | ❌ | ❌ | ✅ | ❌ | ❌ | ✅ | ✅ confirmado por 2 fuentes |
| `mmsk_ff` | ✅ | ❌ | ✅ | ❌ | ❌ | ✅ | ✅ (fórmula completa está en 2.6; la de la tesis venía truncada) |
| `mg1` | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ (solo P0) | ✅ confirmado por 2 fuentes |
| `md1` | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ (solo P0) | ✅ confirmado por 2 fuentes |
| `mek1` (s=1) | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ (solo P0) | ✅ confirmado por 2 fuentes |
| `meks` | ✅ | ❌ | ❌ | ✅ | ❌ | ❌ | ⚠️ fórmula del curso (aprox.; sin fórmula cerrada exacta para S>1), ver 2.9b |
| `mmss` | ✅ | (= S) | ❌ | ❌ | ❌ | ✅ | ✅ exacto (Erlang B), ver 2.10b |
| `mgs`, `gg1`, `ggs`, `gd1`, `gds` | S (los de varios servidores) | ❌ | ❌ | ❌ | ❌ (usan `sigma` / `sigma_llegadas`) | ❌ | ⚠️ aproximación de Allen-Cunneen, ver 2.10c |
| `mds` | ✅ (solo costos) | ❌ | ❌ | ❌ | ❌ | ❌ | ⚠️ fórmula del curso (independiente de S; sin fórmula cerrada exacta para S>1), ver 2.10 |

**Costos:** `costo_servidor` (Cs) y `costo_espera` (Cq) son opcionales y aplican a **todos** los modelos de la tabla, incluidos `mds`, `meks`, `mmss` y los modelos generales de 2.10c. Ver sección 2.11.

---

## 6. Fuentes consultadas y conclusión sobre confiabilidad

1. `Teoria_de_Colas_Completo.md` — recopilación de material del curso de la Inga. Nora García (Investigación de Operaciones 2, FIUSAC).
2. `Teoria_de_colas.md` — extracto de fórmulas de la tesis (TFG) *"Modelos de Teoría de Colas"*, Gabriel Esteban Velázquez.

**Conclusión:** todos los modelos con fórmula cerrada en este documento (M/M/1, M/M/S, M/M/1/K, M/M/S/K, sus versiones de fuente finita, M/G/1, M/D/1 y M/Eₖ/1) están **verificados por dos fuentes independientes** además de coincidir con la teoría estándar de colas (Hillier & Lieberman es la referencia clásica de la que se derivan estas fórmulas, incluyendo la explicación textual que trae la tesis). Puedes implementarlos con confianza.

Los modelos G (M/G/s, G/G/1, G/G/s, G/D/1, G/D/s) tampoco tienen fórmula cerrada exacta y se resuelven con la aproximación de Allen-Cunneen (2.10c); M/M/S/S sí es exacto (2.10b).

Los dos casos multiservidor — M/D/s y M/Eₖ/s con más de un servidor — **no tienen fórmula cerrada exacta** (limitación matemática real, documentada en la tesis). La calculadora implementa las fórmulas de las diapositivas del curso (`mds.pdf`, `mEks.pdf`), que son aproximaciones tipo Pollaczek-Khintchine; coinciden con los ejemplos del curso, pero no deben tomarse como solución exacta. Conviene confirmar con la Inga. Nora García que esa es la fórmula que espera en el curso.

---

*Generado para el proyecto Calculag — módulo de teoría de colas.*