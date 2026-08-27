import { useState } from 'react'
import { MensajeError, BotonCalcular, llamarApi } from '../ui/Formulario.jsx'

const modelos = [
  { key: 'mm1', nombre: 'M/M/1' },
  { key: 'mm1n', nombre: 'M/M/1/N' },
  { key: 'mg1', nombre: 'M/G/1' },
  { key: 'md1', nombre: 'M/D/1' },
  { key: 'mms', nombre: 'M/M/S' },
]

function DatosColas({ onCalcular }) {
  const [modelo, setModelo] = useState('mm1')
  const [lambda, setLambda] = useState('')
  const [mu, setMu] = useState('')
  const [servidores, setServidores] = useState('')
  const [capacidad, setCapacidad] = useState('')
  const [sigma, setSigma] = useState('')
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)

  function validar() {
    if (!lambda || !mu) return 'Ingresa la tasa de llegada (λ) y la tasa de servicio (μ).'
    if (modelo === 'mms' && !servidores) return 'Ingresa el número de servidores.'
    if (modelo === 'mm1n' && !capacidad) return 'Ingresa la capacidad del sistema (N).'
    if (modelo === 'mg1' && !sigma) return 'Ingresa la desviación estándar del tiempo de servicio.'
    return null
  }

  async function calcular() {
    const msg = validar()
    if (msg) return setError(msg)
    setError(null)
    setCargando(true)
    try {
      const payload = {
        modelo,
        lambda: Number(lambda),
        mu: Number(mu),
        servidores: servidores ? Number(servidores) : undefined,
        capacidad: capacidad ? Number(capacidad) : undefined,
        sigma: sigma ? Number(sigma) : undefined,
      }
      onCalcular(await llamarApi('http://localhost:8000/api/colas', payload))
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="panel-datos">
      <div className="selector-modelo">
        {modelos.map((m) => (
          <button
            key={m.key}
            type="button"
            className={`chip-modelo ${modelo === m.key ? 'activo' : ''}`}
            onClick={() => setModelo(m.key)}
          >
            {m.nombre}
          </button>
        ))}
      </div>

      <div className="grid-campos">
        <label className="campo">
          <span>λ — tasa de llegada</span>
          <input type="number" value={lambda} onChange={(e) => setLambda(e.target.value)} placeholder="clientes / periodo" />
        </label>
        <label className="campo">
          <span>μ — tasa de servicio</span>
          <input type="number" value={mu} onChange={(e) => setMu(e.target.value)} placeholder="clientes / periodo" />
        </label>

        {modelo === 'mms' && (
          <label className="campo">
            <span>S — número de servidores</span>
            <input type="number" value={servidores} onChange={(e) => setServidores(e.target.value)} />
          </label>
        )}
        {modelo === 'mm1n' && (
          <label className="campo">
            <span>N — capacidad del sistema</span>
            <input type="number" value={capacidad} onChange={(e) => setCapacidad(e.target.value)} />
          </label>
        )}
        {modelo === 'mg1' && (
          <label className="campo">
            <span>σ — desv. estándar del servicio</span>
            <input type="number" value={sigma} onChange={(e) => setSigma(e.target.value)} />
          </label>
        )}
      </div>

      <MensajeError mensaje={error} />
      <BotonCalcular cargando={cargando} onClick={calcular} />
    </div>
  )
}

export default DatosColas
