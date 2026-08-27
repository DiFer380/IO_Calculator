# Contrato API — Calculag (frontend ↔ backend)

Todas las peticiones son `POST`, `Content-Type: application/json`. En error, el
frontend espera `{ "detail": "mensaje legible" }` con un status ≠ 2xx (lo lee
`llamarApi` en `Components/ui/Formulario.jsx` y lo muestra tal cual en pantalla).
Ese es el único formato de error que el front sabe interpretar — cualquier
endpoint que agregues debe devolver errores en esa forma.

---

## 1. Teoría de Colas — `POST /api/colas`

**Request**
```json
{
  "modelo": "mm1",          // "mm1" | "mm1n" | "mg1" | "md1" | "mms"
  "lambda": 4.5,
  "mu": 6.0,
  "servidores": 3,           // solo si modelo == "mms"
  "capacidad": 10,           // solo si modelo == "mm1n"
  "sigma": 0.8                // solo si modelo == "mg1"
}
```
Campos no aplicables al modelo elegido no se envían (quedan `undefined`, no van en el JSON).

**Response** — solo las métricas que apliquen al modelo (el front las filtra por clave, así que basta con incluir las relevantes):
```json
{
  "rho": 0.75,
  "l": 3.0,
  "lq": 2.25,
  "w": 0.667,
  "wq": 0.5,
  "p0": 0.25,
  "pasos": [<arreglo con los pasos>]
  "pn": 0.05
}
```
Claves reconocidas por el front: `rho, l, lq, w, wq, p0, pn`. **Pendiente de decidir:** unidades de `w`/`wq` (¿mismas unidades que λ/μ, o formateadas?) — hoy el front solo hace `.toFixed(4)`, no convierte nada.

---

## 2. CPM-PERT — `POST /api/cpm-pert`

**Request**
```json
{
  "modo": "pert",            // "cpm" | "pert"
  "actividades": [
    {
      "id": "A",
      "nombre": "Diseño",
      "predecesoras": [],
      "optimista": 2,
      "mas_probable": 4,
      "pesimista": 6
    }
  ]
}
```
En modo `"cpm"`, el front manda `optimista == pesimista == mas_probable` (la duración fija repetida en los tres campos) — así el backend puede usar la misma fórmula PERT en ambos modos si quiere, o ignorar los extremos cuando `modo == "cpm"`.

**Response**
```json
{
  "actividades": [
    { "id": "A", "es": 0, "ef": 4, "ls": 0, "lf": 4, "holgura": 0, "critica": true }
  ],
  "ruta_critica": ["A", "C", "E"],
  "duracion_total": 14,
  "desviacion_estandar": 0.667   // solo si modo == "pert"; si es "cpm", omitir o mandar null
}
```
**Pendiente:** validar ciclos en `predecesoras` — si el backend detecta un ciclo, debe responder 400 con `detail` explicando cuál actividad lo causa, no un cálculo corrupto.

---

## 3. Programación Lineal — `POST /api/programacion-lineal`

**Request**
```json
{
  "tipo": "max",              // "max" | "min"
  "objetivo": [3, 5],          // coeficientes de x1, x2... en orden
  "restricciones": [
    { "coeficientes": [1, 0], "operador": "<=", "rhs": 4 },
    { "coeficientes": [0, 2], "operador": "<=", "rhs": 12 }
  ]
}
```

**Response (solución óptima)**
```json
{
  "estado": "optimo",
  "z_optimo": 36,
  "valores": { "x1": 2, "x2": 6 },
  "iteraciones": [
    [ { "Base": "x1", "x1": 1, "x2": 0, "s1": 1, "s2": 0, "RHS": 4 } ]
  ]
}
```
`iteraciones` es **opcional** — el front solo la usa si viene, y muestra la última tabla del arreglo. Es una lista de "snapshots" del tablero simplex; cada snapshot es una lista de filas, cada fila un objeto `{ columna: valor }` con las mismas claves en todas las filas (el front usa las claves de la primera fila para generar el encabezado).

**Response (sin solución)**
```json
{ "estado": "no_factible" }
```
o
```json
{ "estado": "no_acotado" }
```
`z_optimo`/`valores` se omiten en estos casos — el front revisa `estado` antes de leer cualquier otra clave.

---

## 4. Transporte — `POST /api/transporte`

**Request**
```json
{
  "metodo": "vogel",          // "esquina_noroeste" | "costo_minimo" | "vogel"
  "costos": [[4, 6, 8], [5, 4, 7]],
  "oferta": [120, 80],
  "demanda": [70, 90, 40]
}
```
El front ya valida en cliente que `sum(oferta) == sum(demanda)` antes de enviar — el backend debería revalidarlo igual y responder 400 si no cuadra (nunca confiar solo en la validación de cliente).

**Response**
```json
{
  "asignacion": [[70, 50, 0], [0, 40, 40]],
  "costo_total": 990,
  "optimizado": true
}
```
`asignacion` debe tener las mismas dimensiones que `costos` (orígenes × destinos). `optimizado` indica si ya se aplicó MODI/stepping-stone (`true`) o si es solo la solución inicial sin optimizar (`false`) — **pendiente de decidir:** si vas a exponer ambos pasos (inicial y optimizado) o el endpoint siempre devuelve la versión ya optimizada.

---

## 5. Cadenas de Markov — `POST /api/markov`

**Request**
```json
{
  "estados": ["Marca A", "Marca B"],
  "matriz_transicion": [[0.7, 0.3], [0.4, 0.6]],
  "vector_inicial": [0.5, 0.5],
  "pasos": 5
}
```

**Response**
```json
{
  "estados": ["Marca A", "Marca B"],
  "distribucion_final": [0.571, 0.429],
  "historico": [
    [0.5, 0.5],
    [0.55, 0.45]
  ],
  "estado_estable": [0.571, 0.429]
}
```
`estados` se repite en la respuesta para que el front no dependa de recordar el orden que mandó. `historico` es opcional (arreglo de vectores de distribución, uno por paso, incluyendo el paso 0 = `vector_inicial`); si no lo mandas, el front simplemente no muestra la tabla de evolución. `estado_estable` es opcional — solo inclúyelo si el backend detecta convergencia; si no converge (o no lo calculas todavía), omítelo y el front no muestra esa nota.

---

## Preguntas abiertas para cuando armemos cada endpoint

- ¿Los números van con cuántos decimales? Hoy el front no formatea nada del backend excepto Colas (`.toFixed(4)`) y Markov (`.toFixed(2)` como %) — CPM-PERT, Prog. Lineal y Transporte muestran el valor tal cual llega, así que si quieres redondeo consistente, mejor hacerlo en el backend.
- Códigos de estado HTTP: ¿400 para validación (ciclo en CPM-PERT, oferta≠demanda), 422 para payload mal formado (lo da FastAPI automático con Pydantic), algo más para "sin solución factible" en Prog. Lineal? Ahora mismo el front trata cualquier `!res.ok` igual, así que técnicamente no importa el código exacto mientras venga `detail`, pero conviene ser consistente.