import { Fragment, useMemo, useState } from 'react'
import { MensajeError, BotonCalcular, llamarApi, parseNumero } from '../ui/Formulario.jsx'
import Mate from '../ui/Mate.jsx'
import { API_URL } from '../../utils/Api.js'

const METODOS = [
  { clave: 'grafico', nombre: 'Gráfico' },
  { clave: 'simplex', nombre: 'Simplex' },
  { clave: 'granm', nombre: 'Gran M' },
  { clave: 'dosfases', nombre: 'Dos Fases' },
]

const OPUESTO = { '<=': '>=', '>=': '<=', '=': '=' }

function ceros(n) {
  return Array.from({ length: n }, () => '')
}

// Mismo criterio que aplica el backend: primero se dejan los lados derechos no
// negativos (al multiplicar por −1 la desigualdad se invierte) y después se mira
// si quedó alguna restricción ≥ o =, que es lo que obliga a usar artificiales.
function analizarModelo(numVariables, restricciones) {
  const operadores = restricciones.map((r) => {
    const b = parseNumero(r.rhs)
    return !Number.isNaN(b) && b < 0 ? OPUESTO[r.operador] : r.operador
  })
  const requiereArtificiales = operadores.some((op) => op === '>=' || op === '=')

  const aplica = {
    grafico: numVariables === 2,
    simplex: !requiereArtificiales,
    granm: requiereArtificiales,
    dosfases: requiereArtificiales,
  }
  const motivo = {
    grafico: numVariables === 2
      ? 'El modelo tiene 2 variables, se puede graficar en el plano.'
      : `Necesita exactamente 2 variables de decisión y el modelo tiene ${numVariables}.`,
    simplex: requiereArtificiales
      ? 'Hay restricciones ≥ o =, así que no existe base identidad inicial.'
      : 'Todas las restricciones son ≤ con lado derecho no negativo.',
    granm: requiereArtificiales
      ? 'Hay restricciones ≥ o =, que necesitan variables artificiales.'
      : 'No hacen falta artificiales: con Simplex es suficiente.',
    dosfases: requiereArtificiales
      ? 'Hay restricciones ≥ o =, que necesitan variables artificiales.'
      : 'No hacen falta artificiales: con Simplex es suficiente.',
  }

  return {
    requiereArtificiales,
    aplica,
    motivo,
    recomendado: requiereArtificiales ? 'granm' : 'simplex',
    explicacion: requiereArtificiales
      ? 'Hay al menos una restricción ≥ o =, así que el modelo necesita variables artificiales: elige entre Gran M y Dos Fases.'
      : 'Todas las restricciones son ≤ con lado derecho no negativo, así que basta el Simplex estándar.',
  }
}

function DatosProgLineal({ onCalcular }) {
  const [numVariables, setNumVariables] = useState(2)
  const [tipo, setTipo] = useState('max')
  const [objetivo, setObjetivo] = useState(ceros(2))
  const [restricciones, setRestricciones] = useState([
    { coeficientes: ceros(2), operador: '<=', rhs: '' },
  ])
  const [metodo, setMetodo] = useState('simplex')
  const [deci, setDeci] = useState('4')
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)

  const analisis = useMemo(
    () => analizarModelo(numVariables, restricciones),
    [numVariables, restricciones],
  )

  // Si el método elegido deja de aplicar al cambiar el modelo se usa el que
  // corresponde, sin tocar el estado: así el usuario recupera su elección si
  // vuelve a un modelo donde ese método sí aplica.
  const metodoActivo = analisis.aplica[metodo] ? metodo : analisis.recomendado

  function cambiarNumVariables(n) {
    const num = Math.max(1, Number(n) || 1)
    setNumVariables(num)
    setObjetivo((prev) => ajustarLongitud(prev, num))
    setRestricciones((prev) =>
      prev.map((r) => ({ ...r, coeficientes: ajustarLongitud(r.coeficientes, num) })),
    )
  }

  function ajustarLongitud(arr, n) {
    const copia = [...arr]
    while (copia.length < n) copia.push('')
    return copia.slice(0, n)
  }

  function actualizarObjetivo(index, valor) {
    const copia = [...objetivo]
    copia[index] = valor
    setObjetivo(copia)
  }

  function agregarRestriccion() {
    setRestricciones([...restricciones, { coeficientes: ceros(numVariables), operador: '<=', rhs: '' }])
  }

  function eliminarRestriccion(index) {
    setRestricciones(restricciones.filter((_, i) => i !== index))
  }

  function actualizarRestriccion(index, campo, valor, colIndex = null) {
    const copia = [...restricciones]
    if (campo === 'coeficientes') {
      const coefs = [...copia[index].coeficientes]
      coefs[colIndex] = valor
      copia[index] = { ...copia[index], coeficientes: coefs }
    } else {
      copia[index] = { ...copia[index], [campo]: valor }
    }
    setRestricciones(copia)
  }

  function validar() {
    if (objetivo.some((c) => c === '')) return 'Completa todos los coeficientes de la función objetivo.'
    if (objetivo.some((c) => Number.isNaN(parseNumero(c)))) {
      return 'Los coeficientes deben ser un número o una fracción válida (ej. 3/2).'
    }
    if (restricciones.length === 0) return 'Agrega al menos una restricción.'
    for (const r of restricciones) {
      if (r.coeficientes.some((c) => c === '') || r.rhs === '') {
        return 'Completa todos los coeficientes y el lado derecho de cada restricción.'
      }
      if (r.coeficientes.some((c) => Number.isNaN(parseNumero(c))) || Number.isNaN(parseNumero(r.rhs))) {
        return 'Los coeficientes deben ser un número o una fracción válida (ej. 3/2).'
      }
    }
    if (!analisis.aplica[metodoActivo]) return analisis.motivo[metodoActivo]
    return null
  }

  async function calcular() {
    const msg = validar()
    if (msg) return setError(msg)
    setError(null)
    setCargando(true)
    try {
      const payload = {
        tipo,
        metodo: metodoActivo,
        decimales: Math.trunc(parseNumero(deci)) || 4,
        objetivo: objetivo.map(parseNumero),
        restricciones: restricciones.map((r) => ({
          coeficientes: r.coeficientes.map(parseNumero),
          operador: r.operador,
          rhs: parseNumero(r.rhs),
        })),
      }
      onCalcular(await llamarApi(`${API_URL}/api/programacion-lineal`, payload))
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  const variables = Array.from({ length: numVariables }, (_, i) => `x${i + 1}`)

  return (
    <div className="panel-datos">
      <div className="fila-config">
        <label className="campo campo--corto">
          <span>Variables</span>
          <input type="number" min="1" value={numVariables} onChange={(e) => cambiarNumVariables(e.target.value)} />
        </label>
        <div className="modo-toggle">
          <label className={tipo === 'max' ? 'activo' : ''}>
            <input type="radio" name="tipo" checked={tipo === 'max'} onChange={() => setTipo('max')} />
            Maximizar
          </label>
          <label className={tipo === 'min' ? 'activo' : ''}>
            <input type="radio" name="tipo" checked={tipo === 'min'} onChange={() => setTipo('min')} />
            Minimizar
          </label>
        </div>
      </div>

      <div className="bloque-objetivo">
        <span className="bloque-titulo">Función objetivo Z</span>
        <div className="fila-objetivo">
          <span className="etiqueta-ecuacion"><Mate texto="Z =" /></span>
          {variables.map((v, i) => (
            <Fragment key={v}>
              {i > 0 && <span className="signo-suma">+</span>}
              <div className="par-variable">
                <input
                  type="text"
                  inputMode="decimal"
                  value={objetivo[i]}
                  onChange={(e) => actualizarObjetivo(i, e.target.value)}
                  placeholder="0"
                />
                <Mate texto={v} />
              </div>
            </Fragment>
          ))}
        </div>
      </div>

      <div className="bloque-restricciones">
        <span className="bloque-titulo">Restricciones</span>
        {restricciones.map((r, index) => (
          <div className="fila-restriccion" key={index}>
            {variables.map((v, i) => (
              <Fragment key={v}>
                {i > 0 && <span className="signo-suma">+</span>}
                <div className="par-variable">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={r.coeficientes[i]}
                    onChange={(e) => actualizarRestriccion(index, 'coeficientes', e.target.value, i)}
                    placeholder="0"
                  />
                  <Mate texto={v} />
                </div>
              </Fragment>
            ))}
            <select value={r.operador} onChange={(e) => actualizarRestriccion(index, 'operador', e.target.value)}>
              <option value="<=">≤</option>
              <option value="=">=</option>
              <option value=">=">≥</option>
            </select>
            <input
              type="text"
              inputMode="decimal"
              className="input-rhs"
              value={r.rhs}
              onChange={(e) => actualizarRestriccion(index, 'rhs', e.target.value)}
              placeholder="0"
            />
            <button
              type="button"
              className="btn-quitar-fila"
              onClick={() => eliminarRestriccion(index)}
              disabled={restricciones.length === 1}
            >
              ✕
            </button>
          </div>
        ))}
        <button type="button" className="btn-agregar-fila" onClick={agregarRestriccion}>
          + Agregar restricción
        </button>
        <p className="nota-no-negatividad">
          <Mate className="expresion" texto={`${variables.join(', ')} ≥ 0`} /> se aplica
          automáticamente en todos los métodos: no agregues las restricciones de no
          negatividad aquí.
        </p>
      </div>

      <div className="bloque-metodo">
        <span className="bloque-titulo">Método de solución</span>
        <div className="selector-modelo">
          {METODOS.map((m) => (
            <button
              key={m.clave}
              type="button"
              title={analisis.motivo[m.clave]}
              disabled={!analisis.aplica[m.clave]}
              className={`chip-modelo ${metodoActivo === m.clave ? 'activo' : ''} ${!analisis.aplica[m.clave] ? 'chip-modelo--inactivo' : ''}`}
              onClick={() => { setMetodo(m.clave); onCalcular(null) }}
            >
              {m.nombre}
              {analisis.recomendado === m.clave && analisis.aplica[m.clave] && metodoActivo !== m.clave && (
                <span className="chip-sugerido"> ·</span>
              )}
            </button>
          ))}
        </div>
        <p className="nota-metodo"><Mate texto={analisis.explicacion} /></p>
      </div>

      <MensajeError mensaje={error} />
      <div className="deci-container">
        <BotonCalcular cargando={cargando} onClick={calcular} />
        <label className="campo">
          <span>No. de Decimales</span>
          <input type="text" inputMode="decimal" value={deci} onChange={(e) => setDeci(e.target.value)} />
        </label>
      </div>
    </div>
  )
}

export default DatosProgLineal
