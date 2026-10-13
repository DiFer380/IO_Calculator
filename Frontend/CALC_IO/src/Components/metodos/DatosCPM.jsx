import { useState } from 'react'
import { BotonCalcular, MensajeError, llamarApi } from '../ui/Formulario.jsx'
import { API_URL } from '../../utils/Api.js'

const MODOS = [
  { clave: 'cpm', nombre: 'CPM' },
  { clave: 'compresion', nombre: 'CPM con compresión' },
  { clave: 'pert', nombre: 'PERT' },
]

const COLUMNAS = {
  cpm: [
    { k: 'id', t: 'Actividad', texto: true },
    { k: 'predecesores', t: 'Precedentes', texto: true, ph: 'A, B' },
    { k: 'duracion', t: 'Duración' },
  ],
  compresion: [
    { k: 'id', t: 'Actividad', texto: true },
    { k: 'predecesores', t: 'Precedentes', texto: true, ph: 'A, B' },
    { k: 'duracion', t: 'Dur. normal' },
    { k: 'costo_normal', t: 'Costo normal' },
    { k: 'duracion_limite', t: 'Dur. crash' },
    { k: 'costo_limite', t: 'Costo crash' },
  ],
  pert: [
    { k: 'id', t: 'Actividad', texto: true },
    { k: 'predecesores', t: 'Precedentes', texto: true, ph: 'A, B' },
    { k: 'optimista', t: 'to' },
    { k: 'probable', t: 'tm' },
    { k: 'pesimista', t: 'tp' },
  ],
}

const filaVacia = () => ({
  id: '', predecesores: '', duracion: '', costo_normal: '', duracion_limite: '',
  costo_limite: '', optimista: '', probable: '', pesimista: '',
})

const desdeMatriz = (campos, matriz) =>
  matriz.map((celdas) => ({ ...filaVacia(), ...Object.fromEntries(campos.map((c, i) => [c, celdas[i] ?? ''])) }))

const EJEMPLOS = {
  cpm: desdeMatriz(['id', 'predecesores', 'duracion'], [
    ['A', '', '4'], ['B', 'A', '2'], ['C', 'A', '3'], ['D', 'A', '1'], ['E', 'B, C', '5'],
  ]),
  compresion: desdeMatriz(
    ['id', 'predecesores', 'duracion', 'costo_normal', 'duracion_limite', 'costo_limite'],
    [
      ['A', '', '3', '500', '3', '500'], ['B', 'A', '5', '1000', '4', '1500'],
      ['C', 'B', '2', '800', '2', '800'], ['D', 'B', '4', '600', '3', '800'],
      ['E', 'B', '2', '300', '2', '300'], ['F', 'E', '4', '1000', '2', '1500'],
      ['G', 'D, E', '3', '1800', '2', '2400'], ['H', 'C', '3', '800', '2', '850'],
      ['I', 'F, G, H', '2', '5000', '2', '5000'],
    ],
  ),
  pert: desdeMatriz(['id', 'predecesores', 'optimista', 'probable', 'pesimista'], [
    ['A', '', '1', '4', '8'], ['B', 'A', '4', '8', '13'], ['C', 'B', '3', '10', '12'],
    ['D', 'B', '3', '7', '9'], ['E', 'C', '10', '14', '19'], ['F', 'D', '8', '13', '15'],
    ['G', 'E, F', '1', '4', '5'],
  ]),
}

function DatosCPM({ onCalcular }) {
  const [modo, setModo] = useState('cpm')
  const [filas, setFilas] = useState(() => [filaVacia(), filaVacia(), filaVacia()])
  const [decimales, setDecimales] = useState('2')
  const [costoIndirecto, setCostoIndirecto] = useState('')
  const [multa, setMulta] = useState('')
  const [plazo, setPlazo] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  const cols = COLUMNAS[modo]

  function cambiar(i, k, valor) {
    setFilas((prev) => prev.map((f, j) => (j === i ? { ...f, [k]: valor } : f)))
  }

  function agregar() {
    setFilas((prev) => {
      const letra = prev.length < 26 ? String.fromCharCode(65 + prev.length) : ''
      return [...prev, { ...filaVacia(), id: letra }]
    })
  }

  function quitar(i) {
    setFilas((prev) => (prev.length > 1 ? prev.filter((_, j) => j !== i) : prev))
  }

  // Pegar un bloque copiado desde Excel / Sheets: se reparte por filas y columnas
  function pegar(e, fila, col) {
    const texto = e.clipboardData.getData('text').replace(/\r/g, '').replace(/\n+$/, '')
    if (!/[\t\n]/.test(texto)) return
    e.preventDefault()
    const matriz = texto.split('\n').map((l) => l.split('\t'))
    setFilas((prev) => {
      const sig = prev.map((f) => ({ ...f }))
      matriz.forEach((celdas, df) => {
        while (sig.length <= fila + df) sig.push(filaVacia())
        celdas.forEach((v, dc) => {
          const c = cols[col + dc]
          if (c) sig[fila + df][c.k] = v.trim()
        })
      })
      return sig
    })
  }

  async function calcular() {
    setError('')
    const actividades = filas
      .filter((f) => f.id.trim() !== '')
      .map((f) => {
        const o = { id: f.id.trim(), predecesores: f.predecesores.trim() }
        for (const c of cols) {
          if (c.texto) continue
          const v = String(f[c.k]).trim()
          o[c.k] = v === '' ? null : v
        }
        return o
      })
    if (!actividades.length) {
      setError('Agrega al menos una actividad.')
      return
    }
    const vacio = (v) => (String(v).trim() === '' ? null : String(v).trim())
    const payload = { modo, actividades, decimales: Number(decimales) || 2 }
    if (modo === 'compresion') {
      payload.costo_indirecto = vacio(costoIndirecto)
      payload.multa = vacio(multa)
      payload.plazo = vacio(plazo)
    }
    if (modo === 'pert') payload.plazo = vacio(plazo)

    setCargando(true)
    try {
      onCalcular(await llamarApi(`${API_URL}/api/cpm`, payload))
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="panel-datos">
      <div>
        <span className="bloque-titulo">Método</span>
        <div className="selector-modelo">
          {MODOS.map((m) => (
            <button key={m.clave} type="button"
              className={`chip-modelo ${modo === m.clave ? 'activo' : ''}`}
              onClick={() => setModo(m.clave)}>
              {m.nombre}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="bloque-titulo">Actividades</span>
        <div className="tabla-scroll">
          <table className="tabla-datos">
            <thead>
              <tr>
                <th>#</th>
                {cols.map((c) => <th key={c.k}>{c.t}</th>)}
                <th />
              </tr>
            </thead>
            <tbody>
              {filas.map((f, i) => (
                <tr key={i}>
                  <td className="celda-id">{i + 1}</td>
                  {cols.map((c, ci) => (
                    <td key={c.k}>
                      <input
                        type="text"
                        inputMode={c.texto ? 'text' : 'decimal'}
                        value={f[c.k]}
                        placeholder={c.ph ?? ''}
                        onChange={(e) => cambiar(i, c.k, e.target.value)}
                        onPaste={(e) => pegar(e, i, ci)}
                      />
                    </td>
                  ))}
                  <td>
                    <button type="button" className="btn-quitar-fila" onClick={() => quitar(i)}
                      disabled={filas.length === 1} aria-label={`Quitar fila ${i + 1}`}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="nota-metodo">
          Puedes copiar un rango desde Excel y pegarlo en cualquier celda. Precedentes separados por
          coma (<code>A, B</code>); deja vacío o pon <code>-</code> si no tiene.
          {modo === 'compresion' && ' Las duraciones de compresión van en días enteros.'}
        </p>
      </div>

      <div className="fila-config">
        <button type="button" className="btn-agregar-fila" onClick={agregar}>+ Actividad</button>
        <button type="button" className="btn-agregar-fila" onClick={() => setFilas(EJEMPLOS[modo].map((f) => ({ ...f })))}>
          Cargar ejemplo
        </button>
      </div>

      {modo === 'compresion' && (
        <div className="bloque-metodo">
          <div className="grid-campos">
            <label className="campo"><span>Costo indirecto por día</span>
              <input type="text" inputMode="decimal" value={costoIndirecto} onChange={(e) => setCostoIndirecto(e.target.value)} /></label>
            <label className="campo"><span>Plazo objetivo (días)</span>
              <input type="text" inputMode="decimal" value={plazo} onChange={(e) => setPlazo(e.target.value)} placeholder="opcional" /></label>
            <label className="campo"><span>Multa por día de retraso</span>
              <input type="text" inputMode="decimal" value={multa} onChange={(e) => setMulta(e.target.value)} placeholder="opcional" /></label>
          </div>
          <p className="nota-metodo">Sin plazo se comprime hasta el límite y se marca la duración de menor costo total.</p>
        </div>
      )}

      {modo === 'pert' && (
        <div className="bloque-metodo">
          <div className="grid-campos">
            <label className="campo"><span>Tiempo objetivo X (opcional)</span>
              <input type="text" inputMode="decimal" value={plazo} onChange={(e) => setPlazo(e.target.value)} placeholder="ej. 35" /></label>
          </div>
          <p className="nota-metodo">Con X se calcula el índice Z y la probabilidad de terminar a tiempo.</p>
        </div>
      )}

      <div className="deci-container">
        <label className="campo">
          <span>Decimales</span>
          <input type="text" inputMode="numeric" value={decimales} onChange={(e) => setDecimales(e.target.value)} />
        </label>
        <BotonCalcular cargando={cargando} onClick={calcular} />
      </div>
      <MensajeError mensaje={error} />
    </div>
  )
}

export default DatosCPM
