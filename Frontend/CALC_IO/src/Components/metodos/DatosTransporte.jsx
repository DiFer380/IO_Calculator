import { useState } from 'react'
import { MensajeError, BotonCalcular, llamarApi } from '../ui/Formulario.jsx'
import { API_URL } from '../../utils/Api.js'

function matriz(filas, cols, valor = '') {
  return Array.from({ length: filas }, () => Array.from({ length: cols }, () => valor))
}

function DatosTransporte({ onCalcular }) {
  const [origenes, setOrigenes] = useState(2)
  const [destinos, setDestinos] = useState(2)
  const [costos, setCostos] = useState(matriz(2, 2))
  const [oferta, setOferta] = useState(['', ''])
  const [demanda, setDemanda] = useState(['', ''])
  const [metodo, setMetodo] = useState('esquina_noroeste')
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)

  function redimensionar(nuevosOrigenes, nuevosDestinos) {
    setCostos((prev) => {
      const nueva = matriz(nuevosOrigenes, nuevosDestinos)
      for (let i = 0; i < Math.min(prev.length, nuevosOrigenes); i++) {
        for (let j = 0; j < Math.min(prev[0].length, nuevosDestinos); j++) {
          nueva[i][j] = prev[i][j]
        }
      }
      return nueva
    })
    setOferta((prev) => {
      const nueva = Array.from({ length: nuevosOrigenes }, (_, i) => prev[i] ?? '')
      return nueva
    })
    setDemanda((prev) => {
      const nueva = Array.from({ length: nuevosDestinos }, (_, i) => prev[i] ?? '')
      return nueva
    })
  }

  function cambiarOrigenes(n) {
    const num = Math.max(1, Number(n))
    setOrigenes(num)
    redimensionar(num, destinos)
  }

  function cambiarDestinos(n) {
    const num = Math.max(1, Number(n))
    setDestinos(num)
    redimensionar(origenes, num)
  }

  function actualizarCosto(i, j, valor) {
    const copia = costos.map((fila) => [...fila])
    copia[i][j] = valor
    setCostos(copia)
  }

  function validar() {
    if (costos.some((fila) => fila.some((c) => c === ''))) return 'Completa toda la matriz de costos.'
    if (oferta.some((v) => v === '')) return 'Completa la oferta de cada origen.'
    if (demanda.some((v) => v === '')) return 'Completa la demanda de cada destino.'
    const sumaOferta = oferta.reduce((a, b) => a + Number(b), 0)
    const sumaDemanda = demanda.reduce((a, b) => a + Number(b), 0)
    if (sumaOferta !== sumaDemanda) return `La oferta total (${sumaOferta}) debe igualar la demanda total (${sumaDemanda}).`
    return null
  }

  async function calcular() {
    const msg = validar()
    if (msg) return setError(msg)
    setError(null)
    setCargando(true)
    try {
      const payload = {
        metodo,
        costos: costos.map((fila) => fila.map(Number)),
        oferta: oferta.map(Number),
        demanda: demanda.map(Number),
      }
      onCalcular(await llamarApi(`${API_URL}/api/transporte`, payload))
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="panel-datos">
      <div className="fila-config">
        <label className="campo campo--corto">
          <span>Orígenes</span>
          <input type="number" min="1" value={origenes} onChange={(e) => cambiarOrigenes(e.target.value)} />
        </label>
        <label className="campo campo--corto">
          <span>Destinos</span>
          <input type="number" min="1" value={destinos} onChange={(e) => cambiarDestinos(e.target.value)} />
        </label>
        <label className="campo campo--corto">
          <span>Solución inicial</span>
          <select value={metodo} onChange={(e) => setMetodo(e.target.value)}>
            <option value="esquina_noroeste">Esquina noroeste</option>
            <option value="costo_minimo">Costo mínimo</option>
            <option value="vogel">Aproximación de Vogel</option>
          </select>
        </label>
      </div>

      <div className="tabla-scroll">
        <table className="tabla-datos tabla-transporte">
          <thead>
            <tr>
              <th></th>
              {Array.from({ length: destinos }, (_, j) => (
                <th key={j}>D{j + 1}</th>
              ))}
              <th>Oferta</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: origenes }, (_, i) => (
              <tr key={i}>
                <td className="celda-id">O{i + 1}</td>
                {Array.from({ length: destinos }, (_, j) => (
                  <td key={j}>
                    <input type="number" value={costos[i][j]} onChange={(e) => actualizarCosto(i, j, e.target.value)} />
                  </td>
                ))}
                <td>
                  <input
                    type="number"
                    value={oferta[i]}
                    onChange={(e) => {
                      const copia = [...oferta]
                      copia[i] = e.target.value
                      setOferta(copia)
                    }}
                  />
                </td>
              </tr>
            ))}
            <tr>
              <td className="celda-id">Demanda</td>
              {Array.from({ length: destinos }, (_, j) => (
                <td key={j}>
                  <input
                    type="number"
                    value={demanda[j]}
                    onChange={(e) => {
                      const copia = [...demanda]
                      copia[j] = e.target.value
                      setDemanda(copia)
                    }}
                  />
                </td>
              ))}
              <td></td>
            </tr>
          </tbody>
        </table>
      </div>

      <MensajeError mensaje={error} />
      <BotonCalcular cargando={cargando} onClick={calcular} />
    </div>
  )
}

export default DatosTransporte
