# Manual de usuario — Teoría de colas

Este documento describe cómo usar la calculadora de teoría de colas implementada en la aplicación, con foco en los modelos disponibles, las variables que se ingresan y cómo interpretar los resultados.

<center>

## Índice</center>

1. [¿Qué incluye esta calculadora?](#1-qué-incluye-esta-calculadora)
2. [Cómo usar la calculadora](#2-cómo-usar-la-calculadora)
3. [Variables y su significado](#3-variables-y-su-significado)
4. [Cómo distinguir los modelos clave](#4-cómo-distinguir-los-modelos-clave)
5. [Qué se espera en cada modelo](#5-qué-se-espera-en-cada-modelo)
6. [Métricas que devuelve la calculadora](#6-métricas-que-devuelve-la-calculadora)
7. [Diferencias entre capacidad finita y fuente finita](#7-diferencias-entre-capacidad-finita-y-fuente-finita)
8. [Reglas de validación implementadas](#8-reglas-de-validación-implementadas)
9. [Cómo interpretar un resultado correcto](#9-cómo-interpretar-un-resultado-correcto)
10. [Recomendaciones para elegir el modelo correcto](#10-recomendaciones-para-elegir-el-modelo-correcto)
11. [Diferencia práctica entre los modelos más confundidos](#11-diferencia-práctica-entre-los-modelos-más-confundidos)
12. [Resumen rápido](#12-resumen-rápido)
13. [Nota útil para el usuario](#nota-útil-para-el-usuario)

<div class="page" />

<center>

## 1. ¿Qué incluye esta calculadora?</center>

La calculadora actual soporta estos modelos de colas:

- M/M/1
- M/M/S
- M/M/1/K
- M/M/S/K
- M/M/1/K_FF
- M/M/S/K_FF
- M/G/1
- M/D/1
- M/Ek/1
- M/D/s
- M/Ek/s
- M/M/S/S
- M/G/s
- G/G/1
- G/G/s
- G/D/1
- G/D/s

Los nombres que aparecen en la interfaz son los que se usan en el frontend:

- `M/M/1`
- `M/M/S`
- `M/M/1/k`
- `M/M/S/K`
- `M/M/1/K_FF`
- `M/M/S/K_FF`
- `M/G/1`
- `M/D/1`
- `M/Ek/1`
- `M/D/s`
- `M/Ek/s`
- `M/M/S/S`
- `M/G/s`
- `G/G/1`
- `G/G/s`
- `G/D/1`
- `G/D/s`

> En la API del backend, los modelos se identifican con claves como `mm1`, `mms`, `mm1k`, `mmsk`, `mm1k_ff`, `mmsk_ff`, `mg1`, `md1`, `mek1`, `mds`, `meks`, `mmss`, `mgs`, `gg1`, `ggs`, `gd1` y `gds`.

<div class="page" />

<center>

## 2. Cómo usar la calculadora</center>


1. En la interfaz principal, entra a la sección de Teoría de colas.
2. Selecciona el modelo que corresponda al problema.
3. Completa los campos requeridos según el modelo.
4. Configura la cantidad de decimales si quieres resultados más precisos.
5. Opcionalmente, ingresa `Cs` y `Cq` para calcular costos.
6. Pulsa `Calcular`.

La pantalla genera:

- una vista resumen con métricas principales,
- pasos de resolución,
- distribución de probabilidades para algunos modelos,
- y costos cuando se han pedido.

<div class="page" />

<center>

## 3. Variables y su significado</center>


### 3.1 Parámetros básicos
| Variable | Interpretación |
| -------- | -------------- |
|`λ` (lambda): tasa de llegada de clientes al sistema. | - Se interpreta como clientes por unidad de tiempo.<br>  - Debe ser mayor que 0. |
|`μ` (mu): tasa de servicio del sistema. | - Se interpreta como clientes atendidos por unidad de tiempo.<br>  - Debe ser mayor que 0. |
|`S`: número de servidores. | - Se usa en `M/M/S`, `M/M/S/K`, `M/M/S/K_FF`, `M/M/S/S`, `M/D/s`, `M/Ek/s`, `M/G/s`, `G/G/s` y `G/D/s`.<br> - La calculadora exige que exista un valor válido para estos casos. |
|`K`: capacidad del sistema. |- Se usa en `M/M/1/K` y `M/M/S/K`.<br> - Representa el número máximo de clientes permitidos en el sistema.<br> - En la interfaz aparece como capacidad del sistema. |
|`N`: tamaño de la población / fuente finita. | - Se usa en `M/M/1/K_FF` y `M/M/S/K_FF`.<br> - Representa cuántos clientes potenciales existen en la fuente finita.<br> - En la interfaz aparece como `N (k)`. |
|`σ`: desviación estándar del tiempo de servicio. | - Requerido para `M/G/1`, `M/G/s`, `G/G/1` y `G/G/s`.<br> - Permite modelar tiempos de servicio con variabilidad general. |
|`σₐ`: desviación estándar del tiempo entre llegadas. | - Requerido para `G/G/1`, `G/G/s`, `G/D/1` y `G/D/s`.<br> - Permite modelar llegadas que no son Poisson. |
|`E_k`: orden Erlang. | - Requerido para `M/Ek/1` y `M/Ek/s`.<br> - Debe ser un entero mayor o igual a 1. |
|`Cs`: costo del servidor. | - Costo asociado al servicio o mantenimiento del servidor. |
|`Cq`: costo de espera / paro. | - Costo asociado al tiempo que los clientes pasan esperando. |
|`decimales`: número de decimales para redondear los resultados. | |

<div class="page" />

<center>

## 4. Cómo distinguir los modelos clave</center>


### 4.1 M/M/1 vs M/M/S

- `M/M/1`: un solo servidor.
- `M/M/S`: múltiples servidores.

La diferencia es la cantidad de servidores `S`, y por eso en el formulario se habilita el campo correspondiente solamente para estos casos.

### 4.2 M/M/1/K vs M/M/1/K_FF

Este punto es muy importante porque ambos parecen similares, pero representan situaciones distintas.

- `M/M/1/K`:
  - fuente infinita,
  - capacidad finita del sistema (`K`),
  - la cola y el sistema están acotados por `K`.
  - Requiere `capacidad_sistema`.

- `M/M/1/K_FF`:
  - fuente finita,
  - población total finita (`K`),
  - el sistema se rige por el tamaño de población, no por un límite clásico de capacidad del sistema.
  - Requiere `tamano_poblacion`.

En términos prácticos:

- Si tu problema especifica "en el sistema no pueden haber más de ...", usa `M/M/1/K` o `M/M/S/K`.
- Si tu problema especifica "se tienen ... elementos", usa `M/M/1/K_FF` o `M/M/S/K_FF`.

### 4.3 M/M/S/K vs M/M/S/K_FF

- `M/M/S/K`:
  - varios servidores,
  - capacidad finita del sistema,
  - requiere `S` y `K`.

- `M/M/S/K_FF`:
  - varios servidores,
  - población finita,
  - requiere `S` y `N`.

La validación del backend también refleja esta diferencia:

- `M/M/S/K` exige `S < K`.
- `M/M/S/K_FF` exige `S ≤ N`.

### 4.4 M/G/1, M/D/1, M/Ek/1, M/D/s y M/Ek/s

- `M/G/1`: servicio general con varianza.
  - Requiere `σ`.
  - Sirve cuando el tiempo de servicio no sigue una distribución exponencial.

- `M/D/1`: servicio determinístico.
  - Es un caso especial de `M/G/1` en el que el tiempo de servicio es fijo.
  - No requiere `σ` porque el servicio no tiene variabilidad.

- `M/Ek/1`: servicio Erlang de orden `k`.
  - Requiere `E_k`.
  - Se usa cuando el tiempo de servicio tiene forma Erlang.

- `M/D/s`: servicio determinístico con varios servidores.
  - Requiere `S`.
  - La fórmula del curso (Pollaczek-Khintchine con `σ² = 0`) no depende de `S`, por lo que da el mismo resultado que `M/D/1`; `S` solo influye en los costos.

- `M/Ek/s`: servicio Erlang de orden `k` con varios servidores.
  - Requiere `S` y `E_k`.
  - Usa la fórmula del curso con `ρ = λ/(Sμ)`.

> `M/D/s` y `M/Ek/s` con más de un servidor no tienen fórmula cerrada exacta; la calculadora aplica las fórmulas vistas en clase, que son aproximaciones. No devuelven `P0` ni distribución de probabilidades.

- `M/M/S/S`: `S` servidores sin sala de espera (la capacidad es `S`).
  - Es la pérdida de Erlang: un cliente que llega con todos los servidores ocupados se pierde.
  - Resultado exacto; devuelve la probabilidad de bloqueo y la distribución `Pn`. No hay cola (`Lq = 0`, `Wq = 0`).

- Modelos generales `M/G/s`, `G/G/1`, `G/G/s`, `G/D/1` y `G/D/s`: llegadas y/o servicio con distribución general.
  - Se calculan con la aproximación de Allen-Cunneen, porque no tienen fórmula cerrada exacta.
  - Piden `σ` (servicio) y/o `σₐ` (tiempo entre llegadas): `M/G/s` pide `σ`; `G/G/1` y `G/G/s` piden `σ` y `σₐ`; `G/D/1` y `G/D/s` solo `σₐ` (servicio fijo).
  - Con los parámetros adecuados reproducen los modelos exactos (por ejemplo `G/G/s` con llegadas y servicio exponenciales da lo mismo que `M/M/S`). No devuelven `P0` ni `Pn`.

<div class="page" />

<center>

## 5. Qué se espera en cada modelo</center>


### Modelo M/M/1

Campos: `λ`, `μ`.

Usa este modelo cuando:

- hay un solo servidor,
- llegadas siguen proceso Poisson,
- tiempos de servicio son exponenciales,
- la fuente es infinita,
- la cola es infinita.

### Modelo M/M/S

Campos: `λ`, `μ`, `S`.

Usa este modelo cuando:

- hay varios servidores,
- el sistema sigue el supuesto exponencial en llegadas y servicio,
- la fuente es infinita,
- no hay límite de capacidad del sistema.

### Modelo M/M/1/K

Campos: `λ`, `μ`, `K`.

Usa este modelo cuando:

- hay un solo servidor,
- el sistema tiene capacidad limitada,
- la fuente sigue siendo infinita,
- el número total de clientes en el sistema no puede exceder `K`.

### Modelo M/M/S/K

Campos: `λ`, `μ`, `S`, `K`.

Usa este modelo cuando:

- hay varios servidores,
- el sistema tiene una capacidad finita,
- el sistema no puede aceptar más de `K` clientes en total.

### Modelo M/M/1/K_FF

Campos: `λ`, `μ`, `N`.

Usa este modelo cuando:

- hay un solo servidor,
- la fuente de clientes es finita,
- la población total potencial es `N`,
- el sistema no se comporta como una fuente infinita.

### Modelo M/M/S/K_FF

Campos: `λ`, `μ`, `S`, `N`.

Usa este modelo cuando:

- hay varios servidores,
- la fuente es finita,
- el total potencial de clientes es `N`.

### Modelo M/G/1

Campos: `λ`, `μ`, `σ`.

Usa este modelo cuando:

- hay un servidor,
- la distribución del tiempo de servicio es general,
- no necesitas asumir exponencial,
- conoces la desviación estándar `σ` del servicio.

### Modelo M/D/1

Campos: `λ`, `μ`.

Usa este modelo cuando:

- hay un servidor,
- el tiempo de servicio es fijo y determinístico.

### Modelo M/Ek/1

Campos: `λ`, `μ`, `E_k`.

Usa este modelo cuando:

- hay un servidor,
- la distribución del tiempo de servicio es Erlang,
- conoces el orden `k`.

### Modelo M/D/s

Campos: `λ`, `μ`, `S`.

Usa este modelo cuando:

- hay varios servidores,
- el tiempo de servicio es fijo y determinístico,
- `λ < μ` (la fórmula del curso no usa `S`).

### Modelo M/Ek/s

Campos: `λ`, `μ`, `S`, `E_k`.

Usa este modelo cuando:

- hay varios servidores,
- la distribución del tiempo de servicio es Erlang,
- conoces el orden `k`,
- `λ < S·μ`.

### Modelo M/M/S/S

Campos: `λ`, `μ`, `S`.

Usa este modelo cuando:

- hay `S` servidores y ninguna sala de espera,
- los clientes que llegan con todo ocupado se pierden (por ejemplo, un conmutador telefónico),
- puedes pedir también el costo por cliente perdido (`Cp`) en costos detallados.

### Modelos M/G/s, G/G/1, G/G/s, G/D/1 y G/D/s

Campos:

| Modelo | Campos |
|---|---|
| `M/G/s` | `λ`, `μ`, `S`, `σ` |
| `G/G/1` | `λ`, `μ`, `σₐ`, `σ` |
| `G/G/s` | `λ`, `μ`, `S`, `σₐ`, `σ` |
| `G/D/1` | `λ`, `μ`, `σₐ` |
| `G/D/s` | `λ`, `μ`, `S`, `σₐ` |

Usa estos modelos cuando el tiempo entre llegadas y/o el de servicio no son exponenciales. Los resultados son aproximados y exigen `λ < S·μ`.

<div class="page" />

<center>

## 6. Métricas que devuelve la calculadora</center>


La calculadora genera una serie de métricas comunes y otras específicas del modelo.

### 6.1 Métricas básicas

- `ρ` (rho): factor de utilización.
  - Indica qué tan cargado está el sistema.
  - En modelos con capacidad finita, puede aparecer como valor informativo.

- `P0`: probabilidad de que el sistema esté vacío.

- `L`: número promedio de clientes en el sistema.

- `Lq`: número promedio de clientes esperando en cola.

- `W`: tiempo promedio en el sistema.

- `Wq`: tiempo promedio de espera en cola.

- `λ̄` (lambda efectiva): tasa efectiva de llegada al sistema.
  - Se calcula especialmente en modelos con límites o fuente finita.

### 6.2 Métricas específicas

- `probabilidad_sistema_lleno`: se usa cuando el sistema tiene capacidad acotada.
- `probabilidad_espera`: aparece para modelos en los que tiene sentido calcular la probabilidad de que un cliente espere.
- `utilizacion_porcentual`: frecuencia relativa de utilización del sistema.

### 6.3 Costos

Si se ingresan ambos `Cs` y `Cq`, la calculadora retorna:

- costo unitario total,
- costo total de servicio,
- costo total de servidores ociosos,
- costo total de espera,
- costo total del sistema.

<div class="page" />

<center>

## 7. Diferencias entre capacidad finita y fuente finita</center>


Una confusión frecuente es pensar que `K` y `N` son lo mismo. No lo son.

### `K` = capacidad del sistema

- limita cuántos clientes pueden estar simultáneamente en el sistema,
- normalmente aplica en modelos con cola finita o sistema finito,
- es un límite estructural del sistema.

### `N` = tamaño de población

- representa cuántos clientes potenciales existen,
- es más bien una fuente finita,
- cambia la lógica del modelo porque ya no se trabaja como si hubiera una población infinita.

Es decir:

- `K` limita el sistema.
- `N` limita la fuente de clientes.

<div class="page" />

<center>

## 8. Reglas de validación implementadas</center>


La API valida varios casos para evitar errores lógicos:

- `λ > 0` y `μ > 0`.
- Para `M/M/S`, `M/M/S/K`, `M/M/S/K_FF`, `M/M/S/S`, `M/D/s`, `M/Ek/s`, `M/G/s`, `G/G/s` y `G/D/s`, se exige `S`.
- Para `M/M/1/K` y `M/M/S/K`, se exige `K`.
- Para `M/M/1/K_FF` y `M/M/S/K_FF`, se exige `N`.
- Para `M/Ek/1` y `M/Ek/s`, `E_k` debe ser entero mayor o igual a 1.
- Para `M/G/1`, `M/G/s`, `G/G/1` y `G/G/s`, `σ` debe ser mayor o igual a 0.
- Para `G/G/1`, `G/G/s`, `G/D/1` y `G/D/s`, se exige `σₐ` mayor o igual a 0.
- Si se piden costos, deben ingresarse ambos `Cs` y `Cq`.

Además, la calculadora verifica estabilidad en los modelos con fuente infinita:

- `ρ < 1` para modelos tipo `M/M/1`, `M/M/S`, `M/G/1`, `M/D/1`, `M/Ek/1`, `M/D/s` (con `ρ = λ/μ`), `M/Ek/s`, `M/G/s`, `G/G/1`, `G/G/s`, `G/D/1` y `G/D/s` (con `ρ = λ/(Sμ)`). `M/M/S/S` no exige estabilidad porque no tiene cola.

En los modelos con capacidad finita o fuente finita, la lógica cambia y no se aplica la misma validación de estabilidad clásica.

<div class="page" />

<center>

## 9. Cómo interpretar un resultado correcto</center>


Cuando el resultado aparece, normalmente verás algo como esto:

- `ρ`: nivel de ocupación del sistema.
- `L`: promedio de clientes en el sistema.
- `Lq`: promedio de clientes esperando.
- `W`: tiempo promedio total en el sistema.
- `Wq`: tiempo promedio en cola.
- `P0`: probabilidad de vacío.

Si el problema es de diseño o decisión, estos indicadores permiten responder preguntas como:

- ¿cuántos clientes promedio esperan?
- ¿cuánto tarda en promedio un cliente en entrar y salir del sistema?
- ¿es necesario agregar un servidor?
- ¿la capacidad del sistema es suficiente?

<div class="page" />

<center>

## 10. Recomendaciones para elegir el modelo correcto</center>


Antes de seleccionar un modelo, pregúntate lo siguiente:

1. ¿Hay un solo servidor o varios?
2. ¿El sistema tiene capacidad finita (`K`)?
3. ¿La fuente de clientes es finita (`N`)?
4. ¿El tiempo de servicio es exponencial, determinístico, general o Erlang?
5. ¿Necesitas costos o solo métricas operativas?

Con estas respuestas, la elección suele ser directa.

<div class="page" />

<center>

## 11. Diferencia práctica entre los modelos más confundidos</center>


### Caso A: una línea con capacidad limitada

Si el sistema puede atender a un máximo de `K` clientes y la capacidad es el tema principal, usa:

- `M/M/1/K` si hay un solo servidor,
- `M/M/S/K` si hay varios servidores.

### Caso B: una población finita de clientes potenciales

Si el problema dice que la población total disponible es finita, usa:

- `M/M/1/K_FF` si hay un servidor,
- `M/M/S/K_FF` si hay varios servidores.

### Caso C: tiempo de servicio no exponencial

- `M/G/1` para servicio general con `σ`,
- `M/D/1` para servicio fijo,
- `M/Ek/1` para servicio Erlang,
- `M/D/s` y `M/Ek/s` si hay varios servidores, y `M/G/s`, `G/G/1`, `G/G/s`, `G/D/1`, `G/D/s` si también las llegadas son generales (con las salvedades de la sección 4.4),
- `M/M/S/S` si no hay sala de espera y los clientes se pierden.

<div class="page" />

<center>

## 12. Resumen rápido</center>


- `M/M/1` = un servidor, fuente infinita, cola infinita.
- `M/M/S` = varios servidores, fuente infinita, cola infinita.
- `M/M/1/K` = un servidor, capacidad finita del sistema.
- `M/M/S/K` = varios servidores, capacidad finita del sistema.
- `M/M/1/K_FF` = un servidor, fuente finita.
- `M/M/S/K_FF` = varios servidores, fuente finita.
- `M/G/1` = servicio general con `σ`.
- `M/D/1` = servicio determinístico.
- `M/Ek/1` = servicio Erlang con orden `E_k`.
- `M/D/s` = servicio determinístico, varios servidores (fórmula del curso).
- `M/Ek/s` = servicio Erlang, varios servidores (fórmula del curso).
- `M/M/S/S` = varios servidores sin cola, clientes perdidos (pérdida de Erlang).
- `M/G/s` = servicio general, varios servidores (aproximación).
- `G/G/1` y `G/G/s` = llegadas y servicio generales, uno o varios servidores (aproximación).
- `G/D/1` y `G/D/s` = llegadas generales, servicio determinístico (aproximación).

<div class="page" />

### Nota útil para el usuario

La calculadora no solo devuelve números: además te muestra la formulación paso a paso del modelo seleccionado. Eso ayuda a entender por qué se obtiene cada métrica y a validar si el modelo que elegiste es el correcto para el problema planteado.

