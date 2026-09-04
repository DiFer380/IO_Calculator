import { useState } from 'react'
import { MensajeError, BotonCalcular, llamarApi } from '../ui/Formulario.jsx'
import { API_URL } from '../../utils/Api.js'

function matrizIdentidadVacia(n) {
  return Array.from({ length: n }, () => Array.from({ length: n }, () => ''))
}

function DatosMarkov({ onCalcular }) {
  const [numEstados, setNumEstados] = useState(2)
  const [nombresEstados, setNombresEstados] = useState(['Estado 1', 'Estado 2'])
  const [matrizTransicion, setMatrizTransicion] = useState(matrizIdentidadVacia(2))
  const [vectorInicial, setVectorInicial] = useState(['', ''])
  const [pasos, setPasos] = useState(1)
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)

  function cambiarNumEstados(n) {
    const num = Math.max(2, Number(n))
    setNumEstados(num)
    setNombresEstados((prev) => Array.from({ length: num }, (_, i) => prev[i] ?? `Estado ${i + 1}`))
    setVectorInicial((prev) => Array.from({ length: num }, (_, i) => prev[i] ?? ''))
    setMatrizTransicion((prev) => {
      const nueva = matrizIdentidadVacia(num)
      for (let i = 0; i < Math.min(prev.length, num); i++) {
        for (let j = 0; j < Math.min(prev[0].length, num); j++) nueva[i][j] = prev[i][j]
      }
      return nueva
    })
  }

  function actualizarCelda(i, j, valor) {
    const copia = matrizTransicion.map((fila) => [...fila])
    copia[i][j] = valor
    setMatrizTransicion(copia)
  }

  function validar() {
    if (matrizTransicion.some((fila) => fila.some((c) => c === ''))) return 'Completa toda la matriz de transición.'
    if (vectorInicial.some((v) => v === '')) return 'Completa el vector de estado inicial.'
    const filasNoSuman1 = matrizTransicion.some((fila) => {
      const suma = fila.reduce((a, b) => a + Number(b), 0)
      return Math.abs(suma - 1) > 0.001
    })
    if (filasNoSuman1) return 'Cada fila de la matriz de transición debe sumar 1.'
    return null
  }

  async function calcular() {
    const msg = validar()
    if (msg) return setError(msg)
    setError(null)
    setCargando(true)
    try {
      const payload = {
        estados: nombresEstados,
        matriz_transicion: matrizTransicion.map((fila) => fila.map(Number)),
        vector_inicial: vectorInicial.map(Number),
        pasos: Number(pasos),
      }
      onCalcular(await llamarApi(`${API_URL}/api/markov`, payload))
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
          <span>Estados</span>
          <input type="number" min="2" value={numEstados} onChange={(e) => cambiarNumEstados(e.target.value)} />
        </label>
        <label className="campo campo--corto">
          <span>Pasos a proyectar</span>
          <input type="number" min="1" value={pasos} onChange={(e) => setPasos(e.target.value)} />
        </label>
      </div>

      <div className="tabla-scroll">
        <table className="tabla-datos">
          <thead>
            <tr>
              <th></th>
              {nombresEstados.map((n, j) => (
                <th key={j}>
                  <input
                    className="input-encabezado"
                    value={n}
                    onChange={(e) => {
                      const copia = [...nombresEstados]
                      copia[j] = e.target.value
                      setNombresEstados(copia)
                    }}
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrizTransicion.map((fila, i) => (
              <tr key={i}>
                <td className="celda-id">{nombresEstados[i]}</td>
                {fila.map((valor, j) => (
                  <td key={j}>
                    <input type="number" step="0.01" value={valor} onChange={(e) => actualizarCelda(i, j, e.target.value)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bloque-objetivo">
        <span className="bloque-titulo">Vector de estado inicial</span>
        <div className="fila-objetivo">
          {nombresEstados.map((n, i) => (
            <div className="par-variable" key={i}>
              <input
                type="number"
                step="0.01"
                value={vectorInicial[i]}
                onChange={(e) => {
                  const copia = [...vectorInicial]
                  copia[i] = e.target.value
                  setVectorInicial(copia)
                }}
                placeholder="0"
              />
              <span>{n}</span>
            </div>
          ))}
        </div>
      </div>

      <MensajeError mensaje={error} />
      <BotonCalcular cargando={cargando} onClick={calcular} />
    </div>
  )
}

export default DatosMarkov
