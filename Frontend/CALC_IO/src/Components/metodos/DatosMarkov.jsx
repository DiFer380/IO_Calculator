import { useRef, useState } from 'react'
import { MensajeError, BotonCalcular, llamarApi } from '../ui/Formulario.jsx'
import { API_URL } from '../../utils/Api.js'

const MAX_ESTADOS = 10
const matrizVacia = (n) => Array.from({ length: n }, () => Array.from({ length: n }, () => ''))

function DatosMarkov({ onCalcular }) {
  const [modelo, setModelo] = useState('sin_ea')
  const [numEstados, setNumEstados] = useState('')
  const [nombresEstados, setNombresEstados] = useState([])
  const [matrizTransicion, setMatrizTransicion] = useState([])
  const [usarVectorInicial, setUsarVectorInicial] = useState(false)
  const [vectorInicial, setVectorInicial] = useState([])
  const [meses, setMeses] = useState('1')
  const [decimales, setDecimales] = useState('4')
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)
  const matrizInputsRef = useRef([])

  function cambiarNumEstados(valor) {
    setNumEstados(valor)
    const num = Number(valor)
    if (valor === '' || !Number.isInteger(num) || num < 2 || num > MAX_ESTADOS) {
      setNombresEstados([])
      setVectorInicial([])
      setMatrizTransicion([])
      return
    }
    setNombresEstados((prev) => Array.from({ length: num }, (_, i) => prev[i] ?? ''))
    setVectorInicial((prev) => Array.from({ length: num }, (_, i) => prev[i] ?? ''))
    setMatrizTransicion((prev) => {
      const nueva = matrizVacia(num)
      for (let i = 0; i < Math.min(prev.length, num); i++) {
        for (let j = 0; j < Math.min(prev[i].length, num); j++) nueva[i][j] = prev[i][j]
      }
      return nueva
    })
  }

  function actualizarCelda(i, j, valor) {
    setMatrizTransicion((prev) => prev.map((fila, fi) =>
      fi === i ? fila.map((celda, cj) => cj === j ? valor : celda) : fila,
    ))
  }

  function navegarMatriz(evento, fila, columna) {
    const movimiento = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    }[evento.key]
    if (!movimiento) return

    const siguienteFila = fila + movimiento[0]
    const siguienteColumna = columna + movimiento[1]
    const destino = matrizInputsRef.current[siguienteFila]?.[siguienteColumna]
    if (!destino) return

    evento.preventDefault()
    destino.focus()
  }

  function validar() {
    const cantidad = Number(numEstados)
    if (!Number.isInteger(cantidad) || cantidad < 2 || cantidad > MAX_ESTADOS)
      return `Indica una cantidad de estados entre 2 y ${MAX_ESTADOS}.`
    if (nombresEstados.length !== cantidad || matrizTransicion.length !== cantidad)
      return 'Configura la cantidad de estados antes de ingresar la matriz.'
    const matriz = matrizTransicion.map((fila) => fila.map(Number))
    if (matrizTransicion.some((fila) => fila.some((valor) => valor.trim() === '')))
      return 'Completa toda la matriz de transición.'
    if (matriz.flat().some((valor) => !Number.isFinite(valor) || valor < 0 || valor > 1))
      return 'Cada probabilidad de transición debe ser un número entre 0 y 1.'
    if (matriz.some((fila) => Math.abs(fila.reduce((a, b) => a + b, 0) - 1) > 1e-9))
      return 'Cada fila de la matriz de transición debe sumar 1.'

    if (modelo === 'sin_ea' && usarVectorInicial) {
      if (vectorInicial.some((valor) => valor.trim() === ''))
        return 'Completa todos los valores del vector inicial.'
      const vector = vectorInicial.map(Number)
      if (vector.some((valor) => !Number.isFinite(valor) || valor < 0 || valor > 1))
        return 'Cada probabilidad inicial debe ser un número entre 0 y 1.'
      if (Math.abs(vector.reduce((a, b) => a + b, 0) - 1) > 1e-9)
        return 'El vector inicial debe sumar 1.'
    }

    if (modelo === 'sin_ea' && (!Number.isInteger(Number(meses)) || Number(meses) < 0))
      return 'La cantidad de meses debe ser un entero no negativo.'
    if (!Number.isInteger(Number(decimales)) || Number(decimales) < 0 || Number(decimales) > 10)
      return 'Los decimales deben ser un entero entre 0 y 10.'
    return null
  }

  async function calcular() {
    const mensaje = validar()
    if (mensaje) return setError(mensaje)
    setError(null)
    setCargando(true)
    try {
      const base = {
        estados: nombresEstados.map((nombre, indice) =>
          nombre.trim() || `Estado ${indice + 1}`,
        ),
        matriz_transicion: matrizTransicion.map((fila) => fila.map(Number)),
        decimales: Number(decimales),
      }
      const esAbsorbente = modelo === 'con_ea'
      const payload = esAbsorbente
        ? base
        : {
            ...base,
            vector_inicial: usarVectorInicial ? vectorInicial.map(Number) : null,
            pasos: Number(meses),
          }
      const endpoint = esAbsorbente
        ? `${API_URL}/api/markov/con-absorbentes`
        : `${API_URL}/api/markov`
      onCalcular(await llamarApi(endpoint, payload))
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  return <div className="panel-datos">
    <div className="fila-config">
      <label className="campo">
        <span>Modelo de Markov</span>
        <select value={modelo} onChange={(e) => setModelo(e.target.value)}>
          <option value="sin_ea">Sin estados absorbentes</option>
          <option value="con_ea">Con estados absorbentes</option>
        </select>
      </label>
      <label className="campo campo--corto">
        <span>Estados (2–{MAX_ESTADOS})</span>
        <input type="number" min="2" max={MAX_ESTADOS} step="1" value={numEstados} placeholder="Cantidad" onChange={(e) => cambiarNumEstados(e.target.value)} />
      </label>
      {modelo === 'sin_ea' && <label className="campo campo--corto">
        <span>Unidad de tiempo</span>
        <input type="number" min="0" step="1" value={meses} onChange={(e) => setMeses(e.target.value)} />
      </label>}
      <label className="campo campo--corto">
        <span>Decimales</span>
        <input type="number" min="0" max="10" step="1" value={decimales} onChange={(e) => setDecimales(e.target.value)} />
      </label>
    </div>

    {nombresEstados.length > 0 ? <div className="tabla-scroll">
      <table className="tabla-datos">
        <thead><tr><th>Desde / hacia</th>{nombresEstados.map((nombre, j) =>
          <th key={j}><input className="input-encabezado" aria-label={`Nombre estado ${j + 1}`} placeholder={`Estado ${j + 1}`} value={nombre}
            onChange={(e) => setNombresEstados((prev) => prev.map((n, i) => i === j ? e.target.value : n))} /></th>,
        )}</tr></thead>
        <tbody>{matrizTransicion.map((fila, i) => <tr key={i}>
          <th className="celda-id">{nombresEstados[i] || `Estado ${i + 1}`}</th>
          {fila.map((valor, j) => <td key={j}><input type="number" min="0" max="1" step="any"
            ref={(elemento) => {
              matrizInputsRef.current[i] ??= []
              matrizInputsRef.current[i][j] = elemento
            }}
            onKeyDown={(evento) => navegarMatriz(evento, i, j)}
            aria-label={`Probabilidad de ${nombresEstados[i] || `Estado ${i + 1}`} a ${nombresEstados[j] || `Estado ${j + 1}`}`}
            value={valor} onChange={(e) => actualizarCelda(i, j, e.target.value)} /></td>)}
        </tr>)}</tbody>
      </table>
    </div> : <p className="modelo-info__texto">Indica cuántos estados tendrá la matriz para ingresar sus datos.</p>}

    {modelo === 'sin_ea' && <>
      <label className="markov-vector-checkbox">
        <input type="checkbox" checked={usarVectorInicial} onChange={(e) => setUsarVectorInicial(e.target.checked)} />
        <span>Tengo un vector inicial</span>
      </label>
      {usarVectorInicial && <div className="bloque-objetivo">
        <span className="bloque-titulo">Vector de estado inicial</span>
        <div className="fila-objetivo">{nombresEstados.map((nombre, i) => <div className="par-variable" key={i}>
          <input type="number" min="0" max="1" step="any" aria-label={`Probabilidad inicial de ${nombre}`}
            value={vectorInicial[i]} onChange={(e) => setVectorInicial((prev) => prev.map((v, j) => j === i ? e.target.value : v))} placeholder="0" />
          <span>{nombre}</span>
        </div>)}</div>
      </div>}
      <p className="modelo-info__texto">Sin vector inicial se calcula P elevada al número de meses. Con vector inicial se muestra su evolución mes a mes.</p>
    </>}

    {modelo === 'con_ea' && <p className="modelo-info__texto">
      Ordena primero los estados transitorios y al final los absorbentes. Las filas y columnas de los estados absorbentes deben formar la identidad en la esquina inferior derecha.
    </p>}
    <MensajeError mensaje={error} />
    <BotonCalcular cargando={cargando} onClick={calcular} />
  </div>
}

export default DatosMarkov
