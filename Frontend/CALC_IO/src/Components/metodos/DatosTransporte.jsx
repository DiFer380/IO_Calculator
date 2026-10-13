import { useMemo, useState } from 'react'
import { MensajeError, BotonCalcular, llamarApi, parseNumero } from '../ui/Formulario.jsx'
import { API_URL } from '../../utils/Api.js'

const MAX = 10
const crearMatriz = (m, n, valor = '') => Array.from({ length: m }, () => Array.from({ length: n }, () => valor))

function DatosTransporte({ onCalcular }) {
  const [costos, setCostos] = useState(crearMatriz(3, 3))
  const [oferta, setOferta] = useState(['', '', ''])
  const [demanda, setDemanda] = useState(['', '', ''])
  const [origenes, setOrigenes] = useState(['Origen 1', 'Origen 2', 'Origen 3'])
  const [destinos, setDestinos] = useState(['Destino 1', 'Destino 2', 'Destino 3'])
  const [metodoInicial, setMetodoInicial] = useState('esquina_noroeste')
  const [metodoOptimizacion, setMetodoOptimizacion] = useState('multiplicadores')
  const [decimales, setDecimales] = useState('2')
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)

  const totalOferta = useMemo(() => oferta.reduce((s, v) => s + (v === '' ? 0 : parseNumero(v) || 0), 0), [oferta])
  const totalDemanda = useMemo(() => demanda.reduce((s, v) => s + (v === '' ? 0 : parseNumero(v) || 0), 0), [demanda])
  const diferenciaCruda = totalOferta - totalDemanda
  const diferencia = Math.abs(diferenciaCruda) < 1e-12 * Math.max(1, totalOferta, totalDemanda) ? 0 : diferenciaCruda

  function redimensionar(m, n) {
    setCostos((anterior) => Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => anterior[i]?.[j] ?? '')))
    setOferta((anterior) => Array.from({ length: m }, (_, i) => anterior[i] ?? ''))
    setDemanda((anterior) => Array.from({ length: n }, (_, j) => anterior[j] ?? ''))
    setOrigenes((anterior) => Array.from({ length: m }, (_, i) => anterior[i] ?? `Origen ${i + 1}`))
    setDestinos((anterior) => Array.from({ length: n }, (_, j) => anterior[j] ?? `Destino ${j + 1}`))
  }

  function cambiarDimension(tipo, valor) {
    const actual = tipo === 'origen' ? origenes.length : destinos.length
    const siguiente = Math.max(1, Math.min(MAX, Number(valor) || 1))
    if (siguiente === actual) return
    redimensionar(tipo === 'origen' ? siguiente : origenes.length, tipo === 'destino' ? siguiente : destinos.length)
    onCalcular(null)
  }

  function actualizarVector(setter, vector, indice, valor) {
    const copia = [...vector]
    copia[indice] = valor
    setter(copia)
  }

  function cargarEjemplo() {
    setCostos([[10, 5, 20], [12, 7, 9], [5, 7, 5]].map((fila) => fila.map(String)))
    setOferta(['50', '70', '60'])
    setDemanda(['65', '50', '65'])
    setOrigenes(['Granero 1', 'Granero 2', 'Granero 3'])
    setDestinos(['Molino 1', 'Molino 2', 'Molino 3'])
    onCalcular(null)
    setError(null)
  }

  function limpiar() {
    setCostos(crearMatriz(origenes.length, destinos.length))
    setOferta(Array(origenes.length).fill(''))
    setDemanda(Array(destinos.length).fill(''))
    setOrigenes(Array.from({ length: origenes.length }, (_, i) => `Origen ${i + 1}`))
    setDestinos(Array.from({ length: destinos.length }, (_, j) => `Destino ${j + 1}`))
    setError(null)
    onCalcular(null)
  }

  async function calcular() {
    const ofertaNum = oferta.map(parseNumero)
    const demandaNum = demanda.map(parseNumero)
    const costosNum = costos.map((fila) => fila.map(parseNumero))
    if ([...ofertaNum, ...demandaNum, ...costosNum.flat()].some((x) => !Number.isFinite(x))) {
      setError('Completa todos los valores con números válidos. Se aceptan fracciones como 3/4.')
      return
    }
    if ([...ofertaNum, ...demandaNum].some((x) => x < 0)) {
      setError('La oferta y la demanda no pueden ser negativas.')
      return
    }
    if (ofertaNum.reduce((a, b) => a + b, 0) <= 0 || demandaNum.reduce((a, b) => a + b, 0) <= 0) {
      setError('La oferta total y la demanda total deben ser mayores que cero.')
      return
    }
    const dec = Number(decimales)
    if (!Number.isInteger(dec) || dec < 0 || dec > 8) {
      setError('Los decimales deben ser un entero entre 0 y 8.')
      return
    }
    setError(null)
    setCargando(true)
    try {
      const payload = {
        oferta: ofertaNum, demanda: demandaNum, costos: costosNum,
        metodo_inicial: metodoInicial,
        metodo_optimizacion: metodoOptimizacion === 'ninguna' ? null : metodoOptimizacion,
        etiquetas_origenes: origenes, etiquetas_destinos: destinos, decimales: dec,
      }
      onCalcular(await llamarApi(`${API_URL}/api/transporte`, payload))
    } catch (e) {
      setError(e.message)
    } finally {
      setCargando(false)
    }
  }

  const campo = (valor, onChange, etiqueta, clase = '') => (
    <input className={clase} aria-label={etiqueta} type="text" inputMode="decimal" value={valor}
      onChange={(e) => onChange(e.target.value)} />
  )

  return <div className="panel-datos transporte-datos">
    <div className="transporte-config">
      <label className="campo"><span>Solución inicial</span><select value={metodoInicial} onChange={(e) => setMetodoInicial(e.target.value)}>
        <option value="esquina_noroeste">Esquina Noroeste</option><option value="costo_minimo">Costo Mínimo</option><option value="vogel">Vogel (VAM)</option>
      </select></label>
      <label className="campo"><span>Optimización</span><select value={metodoOptimizacion} onChange={(e) => setMetodoOptimizacion(e.target.value)}>
        <option value="multiplicadores">Multiplicadores</option><option value="banquillo">Stepping Stone</option><option value="ninguna">Ninguna</option>
      </select></label>
      <label className="campo transporte-dimension"><span>Orígenes (1–10)</span><input type="number" min="1" max="10" value={origenes.length} onChange={(e) => cambiarDimension('origen', e.target.value)} /></label>
      <label className="campo transporte-dimension"><span>Destinos (1–10)</span><input type="number" min="1" max="10" value={destinos.length} onChange={(e) => cambiarDimension('destino', e.target.value)} /></label>
      <label className="campo transporte-dimension"><span>Decimales</span><input type="number" min="0" max="8" value={decimales} onChange={(e) => setDecimales(e.target.value)} /></label>
    </div>

    <div className={`transporte-balance ${diferencia === 0 ? 'is-ok' : ''}`} aria-live="polite">
      {diferencia === 0 ? 'Balanceado' : diferencia > 0
        ? `Se agregará un destino ficticio de ${diferencia}`
        : `Se agregará un origen ficticio de ${-diferencia}`}
      <span>Oferta: {totalOferta} · Demanda: {totalDemanda}</span>
    </div>

    <div className="transporte-acciones"><button type="button" onClick={cargarEjemplo}>Cargar ejemplo</button><button type="button" onClick={limpiar}>Limpiar</button></div>
    <div className="tabla-scroll"><table className="tabla-datos tabla-transporte">
      <thead><tr><th>Origen / destino</th>{destinos.map((nombre, j) => <th key={j}>{campo(nombre, (v) => actualizarVector(setDestinos, destinos, j, v), `Nombre destino ${j + 1}`)}</th>)}<th>Oferta</th></tr></thead>
      <tbody>{origenes.map((nombre, i) => <tr key={i}>
        <th className="celda-id">{campo(nombre, (v) => actualizarVector(setOrigenes, origenes, i, v), `Nombre origen ${i + 1}`)}</th>
        {destinos.map((_, j) => <td key={j}>{campo(costos[i][j], (v) => setCostos((anterior) => anterior.map((fila, fi) => fi === i ? fila.map((x, cj) => cj === j ? v : x) : fila)), `Costo ${i + 1}, ${j + 1}`)}</td>)}
        <td>{campo(oferta[i], (v) => actualizarVector(setOferta, oferta, i, v), `Oferta origen ${i + 1}`)}</td>
      </tr>)}
      <tr><th className="celda-id">Demanda</th>{destinos.map((_, j) => <td key={j}>{campo(demanda[j], (v) => actualizarVector(setDemanda, demanda, j, v), `Demanda destino ${j + 1}`)}</td>)}<td /></tr></tbody>
    </table></div>
    <p className="transporte-ayuda">Los costos pueden ser negativos. En todos los campos numéricos puedes escribir enteros, decimales o fracciones.</p>
    <MensajeError mensaje={error} /><BotonCalcular cargando={cargando} onClick={calcular} />
  </div>
}

export default DatosTransporte
