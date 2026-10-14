# Manual de usuario — Calculag

**Calculadora para cursos de Investigación de Operaciones**

Universidad de San Carlos de Guatemala — Facultad de Ingeniería

### Integrantes

| Nombre | Carné |
|---|---|
| Diego Fernando Curtidor Sagui | 202404402 |
| Jennifer Michelle Rosales Juárez | 202400063 |
| Richard Steven Arizandienta Yol | 202400111 |
| Juan Manuel Ordoñez Sandoval | 202400006 |
| José Bernardo Méndez Juárez | 202401198 |
| Mynor Alejandro Cifuentes | 201318644 |
| Félix Alexander Godínez Socoy | 202300608 |

<div class="page"></div>

## Contenido

1. Presentación
2. Primeros pasos
3. Teoría de colas
4. CPM – PERT
5. Programación lineal
6. Transportes
7. Cadenas de Markov
8. Inventarios
9. Recomendaciones generales

<div class="page"></div>

## 1. Presentación

Calculag es una calculadora en línea pensada para acompañar los cursos de Investigación de Operaciones. Su propósito es que el estudiante pueda ingresar los datos de un problema, obtener la respuesta y, sobre todo, revisar el procedimiento completo con las fórmulas y la sustitución de valores, tal como se trabaja en clase.

Por ahora la calculadora cuenta con seis módulos:

- Teoría de colas
- CPM – PERT
- Programación lineal
- Transportes
- Cadenas de Markov
- Inventarios

Este manual explica cómo usar cada uno de ellos. Se dedica una sección más extensa a Teoría de colas, por ser el módulo con más modelos y opciones.

## 2. Primeros pasos

### 2.1 Pantalla principal

Al abrir Calculag se muestra la pantalla principal. Está dividida en tres zonas: la barra superior, el menú de módulos a la izquierda y el área de trabajo al centro, donde se ingresan los datos y aparecen los resultados.

![Pantalla principal de Calculag](img_manual/01_inicio.png)

### 2.2 Menú de módulos

En el menú lateral se elige el tema con el que se va a trabajar. Basta con hacer clic sobre el nombre; el módulo seleccionado queda resaltado en azul y el área de trabajo cambia de inmediato.

<img src="img_manual/02_menu.png" alt="Menú de módulos" class="angosta">

Cada módulo guarda su último resultado mientras la página siga abierta, de modo que se puede pasar de uno a otro sin perder lo que ya se calculó.

### 2.3 Barra superior

La barra superior muestra el nombre del módulo activo y dos botones a la derecha:

- **Manual del módulo**: abre en otra pestaña la guía específica del módulo, cuando existe. Si el módulo todavía no tiene guía, el botón aparece desactivado.
- **Modo claro / oscuro**: el botón con forma de luna (o de sol) cambia los colores de la página. La preferencia se recuerda para la próxima visita.

![Barra superior](img_manual/c00_barra_manual.png)

![Calculag en modo oscuro](img_manual/04_oscuro.png)

### 2.4 Cómo escribir los números

En casi todos los campos numéricos se puede escribir:

- enteros: `4`
- decimales: `4.5` (se usa punto, no coma)
- fracciones: `60/13`
- operaciones sencillas: `1/2 + 1/3`, `2*3`, `(1+2)/4`

Esto ahorra tener que calcular a mano valores como "cada 13 minutos llega un cliente", que en horas se escribe directamente `60/13`.

### 2.5 Decimales

Todos los módulos tienen un campo de **decimales** junto al botón **Calcular**. Ahí se indica con cuántas cifras decimales se quieren ver los resultados. Si se deja el valor por defecto, la calculadora usa 2 o 4 según el módulo.

### 2.6 Mensajes de error

Si falta un dato o algún valor no tiene sentido, la calculadora no hace el cálculo y muestra un aviso en un recuadro rojo debajo del formulario, explicando qué hay que corregir.

![Ejemplo de mensaje de error](img_manual/c15_err_falta.png)

### 2.7 Página "¿Quiénes somos?"

Al final de la página, en el pie, está el enlace **¿Quiénes somos?**, que lleva a la presentación del equipo de desarrollo. Para volver a la calculadora se usa el enlace **← Volver a la calculadora**.

![Pie de página](img_manual/06_footer.png)

![Página del equipo](img_manual/05_equipo.png)

<div class="page"></div>

## 3. Teoría de colas

Este módulo calcula las medidas de desempeño de un sistema de espera: cuántos clientes hay en promedio, cuánto tiempo esperan, qué tan ocupado está el servidor y, si se desea, cuánto cuesta operar el sistema.

Para entrar se hace clic en **Teoría de Colas** en el menú lateral.

### 3.1 Elegir el modelo

En la parte superior del formulario aparece una fila de botones, uno por cada modelo. El modelo activo se marca en azul. La fila tiene más modelos de los que caben en pantalla; para ver el resto se desliza hacia la derecha.

![Selector de modelos](img_manual/c01_chips.png)

Debajo de los botones hay un recuadro con una descripción corta del modelo elegido. Conviene leerlo antes de ingresar datos, porque resume las condiciones en que ese modelo aplica.

![Descripción del modelo](img_manual/c02_info.png)

Los modelos disponibles son los siguientes:

| Modelo | Cuándo usarlo | Datos que pide |
|---|---|---|
| M/M/1 | Un servidor, llegadas Poisson, servicio exponencial | λ, μ |
| M/M/S | Varios servidores, sin límite de capacidad | λ, μ, S |
| M/M/1/k | Un servidor, el sistema admite como máximo K clientes | λ, μ, K |
| M/M/S/K | Varios servidores, capacidad máxima K (S debe ser menor que K) | λ, μ, S, K |
| M/M/1/K_FF | Un servidor, población finita de N clientes | λ, μ, N |
| M/M/S/K_FF | Varios servidores, población finita de N clientes | λ, μ, S, N |
| M/G/1 | Un servidor, servicio con distribución general | λ, μ, σ |
| M/D/1 | Un servidor, tiempo de servicio fijo | λ, μ |
| M/Ek/1 | Un servidor, servicio Erlang de orden k | λ, μ, k |
| M/D/s | Varios servidores, tiempo de servicio fijo | λ, μ, S |
| M/Ek/s | Varios servidores, servicio Erlang | λ, μ, S, k |
| M/M/S/S | Varios servidores sin sala de espera (el cliente que no encuentra servidor libre se pierde) | λ, μ, S |
| M/G/s | Varios servidores, servicio general | λ, μ, S, σ |
| G/G/1 | Un servidor, llegadas y servicio generales | λ, μ, σₐ, σ |
| G/G/s | Varios servidores, llegadas y servicio generales | λ, μ, S, σₐ, σ |
| G/D/1 | Un servidor, llegadas generales, servicio fijo | λ, μ, σₐ |
| G/D/s | Varios servidores, llegadas generales, servicio fijo | λ, μ, S, σₐ |

### 3.2 Significado de cada dato

| Dato | Qué representa |
|---|---|
| λ — tasa de llegada | Clientes que llegan por unidad de tiempo |
| μ — tasa de servicio | Clientes que atiende un servidor por unidad de tiempo |
| S — número de servidores | Cuántos servidores trabajan en paralelo |
| K — capacidad del sistema | Máximo de clientes que puede haber en el sistema (en cola más los que se atienden) |
| N — tamaño de población | Total de clientes posibles cuando la fuente es finita (por ejemplo, 5 máquinas de un taller) |
| σ — desviación del servicio | Desviación estándar del tiempo de servicio |
| σₐ — desviación entre llegadas | Desviación estándar del tiempo entre llegadas |
| Eₖ — orden Erlang | Entero mayor o igual a 1 |

Los campos que no aplican al modelo elegido no se muestran, así que el formulario siempre pide solo lo necesario.

**Importante:** λ y μ deben estar en la misma unidad de tiempo. Si el enunciado da llegadas por hora y servicios por minuto, primero hay que convertir una de las dos.

#### Capacidad (K) frente a población (N)

Es la confusión más común en este módulo:

- Si el enunciado dice algo como *"en el sistema no pueden haber más de 4 clientes"*, se trata de **capacidad finita**: se usa M/M/1/k o M/M/S/K.
- Si dice *"el taller tiene 5 máquinas que se descomponen"*, se trata de **población finita**: se usa M/M/1/K_FF o M/M/S/K_FF.

<div class="page"></div>

### 3.3 Ejemplo paso a paso: M/M/1

Se tiene un cajero con llegadas de 4 clientes por hora y una capacidad de atención de 6 clientes por hora. El servidor cuesta Q15 por hora y cada cliente en el sistema representa un costo de Q10 por hora.

1. Seleccionar el modelo **M/M/1**.
2. Escribir `4` en **λ — tasa de llegada** y `6` en **μ — tasa de servicio**.
3. En la sección **Costos — opcional**, dejar el tipo **Costo por permanencia en el sistema**, escribir `15` en **Cs** y `10` en **Cq**.
4. Indicar los decimales (en este caso, 4).
5. Presionar **Calcular**.

![Datos del ejemplo M/M/1](img_manual/c10_mm1_datos.png)

### 3.4 Lectura de resultados

Los resultados aparecen en tarjetas. Cada tarjeta muestra el símbolo de la medida, su nombre y el valor obtenido.

![Resultados del ejemplo M/M/1](img_manual/c11_mm1_res.png)

| Símbolo | Significado |
|---|---|
| ρ | Utilización: fracción del tiempo que el servidor está ocupado |
| P₀ | Probabilidad de que el sistema esté vacío |
| L | Número promedio de clientes en el sistema |
| Lq | Número promedio de clientes en la cola |
| W | Tiempo promedio que un cliente pasa en el sistema |
| Wq | Tiempo promedio que un cliente pasa en la cola |
| ρ % | Utilización expresada en porcentaje |
| λ̄ | Tasa de llegada efectiva (solo en modelos con capacidad o población finita) |
| P | Probabilidad de que el sistema esté lleno (solo con capacidad finita) |

Los tiempos W y Wq quedan en la misma unidad que se usó para λ y μ. En el ejemplo, W = 0.5 significa media hora.

Cuando se ingresaron costos, aparece además el bloque **Costos**. La tarjeta resaltada en azul, **CTT — costo total**, es el dato que normalmente se compara entre alternativas.

### 3.5 Procedimiento

Debajo de las tarjetas se muestra el procedimiento completo, paso por paso. Cada paso indica qué se calcula, la fórmula, la sustitución de valores y el resultado. Es útil para comparar con lo hecho en clase o para encontrar en qué paso hubo un error al resolver a mano.

![Procedimiento del M/M/1](img_manual/c12_mm1_pasos.png)

### 3.6 Consultar probabilidades

En los modelos M/M/1, M/M/S, M/M/1/k, M/M/S/K, los de fuente finita y M/M/S/S, después de calcular aparece el panel **Consultar probabilidad**, entre el formulario y los resultados. Sirve para responder preguntas del tipo *"¿cuál es la probabilidad de que haya a lo sumo 2 clientes en el sistema?"*.

1. Elegir el signo de comparación (=, <, ≤, >, ≥).
2. Escribir el número de clientes.
3. El resultado y su procedimiento aparecen al instante, sin necesidad de presionar ningún botón.

![Probabilidad de N clientes](img_manual/c13_probN.png)

En el modelo **M/M/1** se agrega un segundo panel, **Consultar probabilidad de tiempo de espera**, para preguntas como *"¿cuál es la probabilidad de que un cliente espere más de media hora en la cola?"*. Se elige si la pregunta es sobre el tiempo en cola (Wq) o en el sistema (W), el signo y el tiempo t.

![Probabilidad de tiempo de espera](img_manual/c14_probT.png)

El tiempo t debe estar en la misma unidad que λ y μ. Si las tasas están por hora y el enunciado habla de 25 minutos, se escribe `25/60`.

<div class="page"></div>

### 3.7 Varios servidores: M/M/S

Al elegir **M/M/S** aparece el campo **S — número de servidores**. En el ejemplo llegan 10 clientes por hora, cada servidor atiende 4 por hora y hay 3 servidores.

![Datos del modelo M/M/S](img_manual/c20_mms_datos.png)

![Resultados del modelo M/M/S](img_manual/c21_mms_res.png)

En este modelo los costos consideran el número de servidores, por lo que el costo total permite comparar, por ejemplo, si conviene tener 3 o 4 servidores: basta con cambiar S, calcular de nuevo y comparar el CTT.

### 3.8 Capacidad finita y costos detallados: M/M/1/k

Al elegir **M/M/1/k** se pide **K — capacidad del sistema**. En los modelos con capacidad finita (M/M/1/k, M/M/S/K y M/M/S/S) se habilita además el tipo de costos **Costo detallado con pérdidas**, que separa:

- **Ccap**: costo de capacidad (servidores),
- **Cw**: costo de espera en cola,
- **Cp**: costo por cada cliente que se pierde por encontrar el sistema lleno,
- **Co**: otros costos (opcional).

![Datos del modelo M/M/1/k con costo detallado](img_manual/c30_mm1k_datos.png)

En los resultados aparecen la tasa de llegada efectiva (λ̄), la probabilidad de sistema lleno, la tasa de clientes perdidos (λp) y el desglose de costos.

![Resultados del modelo M/M/1/k](img_manual/c31_mm1k_res.png)

En los modelos sin límite de capacidad la opción de costo detallado aparece desactivada, con la nota "requiere capacidad finita".

### 3.9 Población finita: M/M/1/K_FF

Se usa cuando los clientes provienen de un grupo pequeño y conocido. En el ejemplo, un mecánico atiende 5 máquinas; cada máquina falla en promedio cada 10 horas (λ = `1/10`) y la reparación toma 2 horas (μ = `1/2`).

![Datos del modelo con fuente finita](img_manual/c40_ff_datos.png)

![Resultados del modelo con fuente finita](img_manual/c41_ff_res.png)

Observe que λ se escribe como la tasa de **cada** cliente, no la del grupo completo. La calculadora se encarga de calcular la tasa efectiva.

### 3.10 Servicio general, determinístico y Erlang

**M/G/1** pide la desviación estándar del tiempo de servicio (σ). En el ejemplo, σ = `1/10` de hora.

![Campos del modelo M/G/1](img_manual/c50_mg1_campos.png)

![Resultados del modelo M/G/1](img_manual/c51_mg1_res.png)

**M/D/1** no pide σ, porque el servicio es fijo. **M/Ek/1** pide el orden Erlang k.

![Campos del modelo M/Ek/1](img_manual/c52_mek1_campos.png)

![Resultados del modelo M/Ek/1](img_manual/c53_mek1_res.png)

Si en el orden Erlang se escribe un número con decimales, la calculadora toma solo la parte entera y lo indica arriba de los resultados.

### 3.11 Sin sala de espera: M/M/S/S

En este modelo no existe cola: el cliente que llega cuando todos los servidores están ocupados se retira. Es el caso típico de una central telefónica o de un estacionamiento pequeño.

![Campos del modelo M/M/S/S](img_manual/c54_mmss_campos.png)

![Resultados del modelo M/M/S/S](img_manual/c55_mmss_res.png)

Por la naturaleza del modelo, Lq y Wq siempre valen cero. El dato más importante es la probabilidad de sistema lleno, que equivale a la proporción de clientes que se pierden.

### 3.12 Llegadas generales: G/G/1, G/G/s, G/D/1 y G/D/s

Cuando el tiempo entre llegadas tampoco es exponencial se usan estos modelos. Piden la desviación estándar del tiempo entre llegadas (σₐ) y, en los G/G, también la del servicio (σ).

![Campos del modelo G/G/1](img_manual/c56_gg1_campos.png)

![Resultados del modelo G/G/1](img_manual/c57_gg1_res.png)

Estos modelos, junto con M/G/s, M/D/s y M/Ek/s, se resuelven con fórmulas aproximadas porque no tienen una solución exacta. Por esa razón no muestran P₀ ni el panel de probabilidades.

### 3.13 Errores frecuentes

- **"El sistema es inestable"**: la tasa de llegada es mayor o igual a la capacidad de atención (λ ≥ μ en un servidor, o λ ≥ S·μ con varios). En la realidad la cola crecería sin límite, por lo que el modelo no tiene solución. Hay que revisar los datos o aumentar el número de servidores.

![Sistema inestable](img_manual/c16_err_inestable.png)

- **"Para calcular costos ingresa ambos: Cs y Cq"**: los costos son opcionales, pero si se llena uno hay que llenar el otro. Si alguno no aplica, se escribe `0`.
- **"El modelo M/M/S/K requiere que S < K"**: la capacidad tiene que ser mayor que el número de servidores.
- **"M/M/S/K con fuente finita requiere que S ≤ N"**: no puede haber más servidores que clientes posibles.
- **Unidades mezcladas**: si los resultados parecen absurdos (tiempos enormes o casi cero), lo más probable es que λ y μ estén en unidades de tiempo distintas.

<div class="page"></div>

## 4. CPM – PERT

Este módulo calcula la ruta crítica de un proyecto. Tiene tres variantes que se eligen con los botones de la parte superior: **CPM**, **CPM con compresión** y **PERT**.

### 4.1 CPM

1. Llenar la tabla de actividades: nombre de la actividad, sus precedentes y su duración.
2. Los precedentes se separan con coma (`A, B`). Si la actividad no tiene precedentes, se deja vacío o se escribe `-`.
3. Con **+ Actividad** se agregan filas; con la **✕** se elimina una.
4. Presionar **Calcular**.

El botón **Cargar ejemplo** llena la tabla con un problema de muestra. También se puede copiar un rango desde Excel y pegarlo en cualquier celda: los datos se reparten solos en filas y columnas.

![Datos de CPM](img_manual/10_cpm_datos.png)

Los resultados muestran la duración del proyecto, la ruta crítica, el diagrama de red y la tabla con los tiempos de inicio y fin más tempranos y más tardíos, y la holgura de cada actividad. Las actividades críticas aparecen resaltadas en rojo.

![Resultados de CPM](img_manual/11_cpm_res.png)

### 4.2 CPM con compresión

Además de la duración normal, se pide el costo normal, la duración límite (crash) y el costo límite de cada actividad. Debajo de la tabla se ingresa el costo indirecto por día y, si se desea, un plazo objetivo y la multa por día de retraso.

![Datos de CPM con compresión](img_manual/12_comp_datos.png)

![Resultados de CPM con compresión](img_manual/13_comp_res.png)

Si no se indica un plazo, el proyecto se comprime hasta su límite y se señala la duración con el menor costo total.

### 4.3 PERT

Para cada actividad se ingresan tres tiempos: optimista (to), más probable (tm) y pesimista (tp). Si se escribe un tiempo objetivo X, la calculadora obtiene además la probabilidad de terminar el proyecto en ese tiempo.

![Datos de PERT](img_manual/14_pert_datos.png)

![Resultados de PERT](img_manual/15_pert_res.png)

<div class="page"></div>

## 5. Programación lineal

### 5.1 Ingreso del modelo

1. Indicar el número de **variables** y si se va a **maximizar** o **minimizar**.
2. Escribir los coeficientes de la **función objetivo**.
3. Escribir cada **restricción**: coeficientes, signo (≤, =, ≥) y lado derecho. Con **+ Agregar restricción** se añaden más.
4. Elegir el método de solución y presionar **Calcular**.

Las restricciones de no negatividad se aplican solas; no hace falta escribirlas.

![Modelo de programación lineal](img_manual/21_pl_datos.png)

### 5.2 Método de solución

La calculadora revisa el modelo y habilita solamente los métodos que aplican:

- **Gráfico**: solo con dos variables.
- **Simplex**: cuando todas las restricciones son ≤.
- **Gran M** y **Dos Fases**: cuando hay alguna restricción ≥ o =.

Los métodos que no aplican aparecen en gris. Debajo de los botones se explica por qué se recomienda uno u otro.

### 5.3 Resultados

Se muestra la solución óptima, el valor de Z y el desarrollo completo: planteamiento, conversión a forma estándar, cada tabla del Simplex con su variable de entrada y salida, y en el método gráfico, la gráfica de la región factible.

![Resultado con el método gráfico](img_manual/22_pl_grafico.png)

![Resultado con el método Simplex](img_manual/23_pl_simplex.png)

<div class="page"></div>

## 6. Transportes

1. Elegir el método de **solución inicial** (Esquina Noroeste, Costo Mínimo o Vogel) y el de **optimización** (Multiplicadores, Stepping Stone o ninguno).
2. Indicar cuántos orígenes y destinos tiene el problema (hasta 10 de cada uno).
3. Llenar la tabla de costos, la oferta de cada origen y la demanda de cada destino. Los nombres de orígenes y destinos se pueden cambiar escribiendo sobre ellos.
4. Presionar **Calcular**.

La franja verde indica si el problema está balanceado. Si la oferta y la demanda no coinciden, la calculadora avisa que agregará un origen o destino ficticio por la diferencia.

![Datos de transporte](img_manual/30_tr_datos.png)

Los resultados se organizan en pestañas: **Resumen**, **Balanceo**, **Solución inicial**, **Optimización** y **Solución final**. En el resumen se ven el costo inicial, el costo final y el ahorro, además de los envíos de la solución final.

![Resultados de transporte](img_manual/31_tr_res.png)

<div class="page"></div>

## 7. Cadenas de Markov

### 7.1 Sin estados absorbentes

1. En **Modelo de Markov** dejar **Sin estados absorbentes**.
2. Escribir el número de estados (entre 2 y 10). Aparece la matriz de transición.
3. Escribir el nombre de cada estado en el encabezado y llenar las probabilidades. Cada fila debe sumar 1. Se puede mover entre celdas con las flechas del teclado.
4. En **Unidad de tiempo** indicar cuántos pasos (meses, días, etc.) se quieren proyectar.
5. Si se conoce la situación inicial, marcar **Tengo un vector inicial** y llenarlo.
6. Presionar **Calcular**.

![Datos de Markov](img_manual/41_mk_datos.png)

Con vector inicial se muestra cómo evoluciona la distribución paso a paso. Sin él, se calcula la matriz de transición elevada al número de pasos.

![Resultados de Markov](img_manual/42_mk_res.png)

### 7.2 Con estados absorbentes

Se elige **Con estados absorbentes** en el selector. Los estados deben ordenarse dejando primero los transitorios y al final los absorbentes; las filas de los absorbentes llevan un 1 en su propia columna.

![Datos de Markov con estados absorbentes](img_manual/43_mk_abs_datos.png)

El resultado incluye el tiempo esperado antes de la absorción, las probabilidades de terminar en cada estado absorbente y las matrices del procedimiento.

![Resultados de Markov con estados absorbentes](img_manual/44_mk_abs_res.png)

<div class="page"></div>

## 8. Inventarios

En **Modelo de inventario** se elige uno de los siguientes:

- EOQ sin faltantes
- EOQ con faltantes
- Producción sin déficit
- Producción con déficit
- Descuentos por cantidad
- Clasificación ABC
- Inventario probabilístico

El formulario cambia según el modelo y cada campo indica si es opcional.

### 8.1 EOQ sin faltantes

Se ingresan el costo de ordenar (C2), el costo de mantener (C3) o la tasa de mantenimiento (i), la demanda (D) y, si se conoce, el tiempo de entrega (L). Es importante seleccionar correctamente la **unidad temporal** de la demanda y la del tiempo de entrega.

![Datos de EOQ](img_manual/61_inv_eoq_datos.png)

El resultado muestra la cantidad óptima a pedir, el número de pedidos, el tiempo de ciclo, el punto de reorden y el costo total, junto con la gráfica del nivel de inventario en el tiempo.

![Resultados de EOQ](img_manual/62_inv_eoq_res.png)

### 8.2 Descuentos por cantidad

Además de la demanda, el costo de ordenar y la tasa anual, se llenan los intervalos de compra con su precio unitario. El máximo del último intervalo se deja vacío para indicar que no tiene límite.

![Datos de descuentos por cantidad](img_manual/63_inv_desc_datos.png)

![Resultados de descuentos por cantidad](img_manual/64_inv_desc_res.png)

### 8.3 Clasificación ABC

Se definen los porcentajes que separan las zonas A y B y se agregan los artículos con su demanda y costo unitario.

![Datos de clasificación ABC](img_manual/65_inv_abc_datos.png)

La calculadora ordena los artículos por valor, los asigna a cada zona y muestra el resumen con su gráfica.

![Resultados de clasificación ABC](img_manual/66_inv_abc_res.png)

<div class="page"></div>

## 9. Recomendaciones generales

- Antes de calcular, revise que todos los datos estén en las mismas unidades de tiempo.
- Aproveche las fracciones y operaciones en los campos; evita errores de redondeo al convertir datos a mano.
- Lea el procedimiento y no solo el resultado final. Ahí se ve con claridad cómo se llegó a cada valor.
- Si un resultado no cuadra con lo esperado, revise primero el modelo elegido. En Teoría de colas, la diferencia entre capacidad finita y población finita es la causa más común de resultados distintos.
- Cuando aparezca un mensaje en rojo, corrija el dato indicado y vuelva a presionar **Calcular**.
