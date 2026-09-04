import { useState } from 'react'
import { MensajeError, BotonCalcular, llamarApi } from '../ui/Formulario.jsx'
import { API_URL } from '../../utils/Api.js'

function ceros(n) {
  return Array.from({ length: n }, () => '')
}

function DatosProgLineal({ onCalcular }) {
  const [numVariables, setNumVariables] = useState(2)
  const [tipo, setTipo] = useState('max')
  const [objetivo, setObjetivo] = useState(ceros(2))
  const [restricciones, setRestricciones] = useState([
    { coeficientes: ceros(2), operador: '<=', rhs: '' },
  ])
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)

  function cambiarNumVariables(n) {
    const num = Math.max(1, Number(n))
    setNumVariables(num)
    setObjetivo((prev) => ajustarLongitud(prev, num))
    setRestricciones((prev) =>
      prev.map((r) => ({ ...r, coeficientes: ajustarLongitud(r.coeficientes, num) }))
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
    if (restricciones.length === 0) return 'Agrega al menos una restricción.'
    for (const r of restricciones) {
      if (r.coeficientes.some((c) => c === '') || r.rhs === '') return 'Completa todos los coeficientes y el lado derecho de cada restricción.'
    }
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
        objetivo: objetivo.map(Number),
        restricciones: restricciones.map((r) => ({
          coeficientes: r.coeficientes.map(Number),
          operador: r.operador,
          rhs: Number(r.rhs),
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
          {variables.map((v, i) => (
            <div className="par-variable" key={v}>
              <input
                type="number"
                value={objetivo[i]}
                onChange={(e) => actualizarObjetivo(i, e.target.value)}
                placeholder="0"
              />
              <span>{v}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bloque-restricciones">
        <span className="bloque-titulo">Restricciones</span>
        {restricciones.map((r, index) => (
          <div className="fila-restriccion" key={index}>
            {variables.map((v, i) => (
              <div className="par-variable" key={v}>
                <input
                  type="number"
                  value={r.coeficientes[i]}
                  onChange={(e) => actualizarRestriccion(index, 'coeficientes', e.target.value, i)}
                  placeholder="0"
                />
                <span>{v}</span>
              </div>
            ))}
            <select
              value={r.operador}
              onChange={(e) => actualizarRestriccion(index, 'operador', e.target.value)}
            >
              <option value="<=">≤</option>
              <option value="=">=</option>
              <option value=">=">≥</option>
            </select>
            <input
              type="number"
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
      </div>

      <MensajeError mensaje={error} />
      <BotonCalcular cargando={cargando} onClick={calcular} />
    </div>
  )
}

export default DatosProgLineal
