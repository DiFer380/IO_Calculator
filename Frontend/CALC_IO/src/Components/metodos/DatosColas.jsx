import { useState } from 'react'
import { MensajeError, BotonCalcular, llamarApi, parseNumero } from '../ui/Formulario.jsx'
import Mate from '../ui/Mate.jsx'
import { API_URL } from '../../utils/Api.js'

const modelos = [
  { key: 'mm1', nombre: 'M/M/1', latex: '\\mathrm{M/M/1}' },                       // Fuente infinita, cola infinita, servidor simple
  { key: 'mms', nombre: 'M/M/S', latex: '\\mathrm{M/M/S}' },                       // Fuente infinita, cola infinita, servidor múltiple
  { key: 'mm1k', nombre: 'M/M/1/k', latex: '\\mathrm{M/M/1/K}' },                  // Fuente infinita, cola finita, servidor simple
  { key: 'mmsk', nombre: 'M/M/S/K', latex: '\\mathrm{M/M/S/K}' },                  // Fuente infinita, cola finita, servidor múltiple
  { key: 'mm1k_ff', nombre: 'M/M/1/K_FF', latex: '\\mathrm{M/M/1/K}_{\\mathrm{FF}}' },  // Fuente finita, cola finita, servidor simple
  { key: 'mmsk_ff', nombre: 'M/M/S/K_FF', latex: '\\mathrm{M/M/S/K}_{\\mathrm{FF}}' },  // Fuente finita, cola finita, servidor múltiple
  { key: 'mg1', nombre: 'M/G/1', latex: '\\mathrm{M/G/1}' },
  { key: 'md1', nombre: 'M/D/1', latex: '\\mathrm{M/D/1}' },
  { key: 'mek1', nombre: 'M/Ek/1', latex: '\\mathrm{M/E}_{k}\\mathrm{/1}' },        // Erlang
]

function DatosColas({ onCalcular }) {
  const [modelo, setModelo] = useState('mm1')
  const [lambda, setLambda] = useState('')
  const [mu, setMu] = useState('')
  const [deci, setDeci] = useState('4')
  const [servidores, setServidores] = useState('')
  const [capacidad, setCapacidad] = useState('')
  const [tamanoPoblacion, setTamanoPoblacion] = useState('')
  const [ordenErlang, setOrdenErlang] = useState('')
  const [sigma, setSigma] = useState('')
  const [costoServidor, setCostoServidor] = useState('')
  const [costoEspera, setCostoEspera] = useState('')
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)

  function validar() {
    if (!lambda || !mu) return 'Ingresa la tasa de llegada (λ) y la tasa de servicio (μ).'
    if (Number.isNaN(parseNumero(lambda)) || Number.isNaN(parseNumero(mu))) {
      return 'λ y μ deben ser un número, fracción u operación válida (ej. 60/13, 1/2+1/3, 2*3).'
    }
    if (modelo === 'mms' && !servidores) return 'Ingresa el número de servidores.'
    if (modelo === 'mm1k' && !capacidad) return 'Ingresa la capacidad del sistema (N).'
    if (modelo === 'mg1' && !sigma) return 'Ingresa la desviación estándar del tiempo de servicio.'
    if (modelo === 'mg1' && Number.isNaN(parseNumero(sigma))) {
      return 'σ debe ser un número, fracción u operación válida (ej. 60/13, 1/2+1/3, 2*3).'
    }
    // Los costos son opcionales, pero se necesitan los dos para calcular el CTT
    if (Boolean(costoServidor) !== Boolean(costoEspera)) {
      return 'Para calcular costos ingresa ambos: Cs y Cq. Usa 0 en el que no aplique.'
    }
    if (costoServidor && costoEspera) {
      const cs = parseNumero(costoServidor)
      const cq = parseNumero(costoEspera)
      if (Number.isNaN(cs) || Number.isNaN(cq)) {
        return 'Cs y Cq deben ser un número, fracción u operación válida (ej. 60/13, 1/2+1/3, 2*3).'
      }
      if (cs < 0 || cq < 0) return 'Cs y Cq no pueden ser negativos.'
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
        modelo,
        lambda: parseNumero(lambda),
        mu: parseNumero(mu),
        decimales: parseNumero(deci),
        servidores: servidores ? Number(servidores) : undefined,
        capacidad_sistema: capacidad ? Number(capacidad) : undefined,
        tamano_poblacion: tamanoPoblacion ? Number(tamanoPoblacion) : undefined,
        orden_erlang: ordenErlang ? Math.trunc(Number(ordenErlang)) : undefined,
        sigma: sigma ? parseNumero(sigma) : undefined,
        costo_servidor: costoServidor ? parseNumero(costoServidor) : undefined,
        costo_espera: costoEspera ? parseNumero(costoEspera) : undefined,
      }
      onCalcular(await llamarApi(`${API_URL}/api/colas`, payload))
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  function seleccionarModelo(key){
    setModelo(key)
    onCalcular(null)
  }

  return (
    <div className="panel-datos">
      <div className="selector-modelo">
        {modelos.map((m) => (
          <button
            key={m.key}
            type="button"
            className={`chip-modelo ${modelo === m.key ? 'activo' : ''}`}
            onClick={() => seleccionarModelo(m.key)}
          >
            <Mate texto={m.nombre} latex={m.latex} />
          </button>
        ))}
      </div>

      <div className="grid-campos">
        <label className="campo">
          <span><Mate texto="λ" /> — tasa de llegada</span>
          <input
            type="text"
            inputMode="decimal"
            value={lambda}
            onChange={(e) => setLambda(e.target.value)}
            placeholder="ej. 4.5, 60/13 ó 1/2+1/3"
          />
        </label>
        <label className="campo">
          <span><Mate texto="μ" /> — tasa de servicio</span>
          <input
            type="text"
            inputMode="decimal"
            value={mu}
            onChange={(e) => setMu(e.target.value)}
            placeholder="ej. 6, 60/13 ó 2*3"
          />
        </label>

        {(modelo === 'mms' || modelo === 'mmsk' || modelo === 'mmsk_ff') && (
          <label className="campo">
            <span><Mate texto="S" /> — número de servidores</span>
            <input type="number" value={servidores} onChange={(e) => setServidores(e.target.value)} />
          </label>
        )}

        {(modelo === 'mm1k' || modelo === 'mmsk') && (
          <label className="campo">
            <span><Mate texto="K" /> — capacidad del sistema</span>
            <input type="number" value={capacidad} onChange={(e) => setCapacidad(e.target.value)} />
          </label>
        )}

        {(modelo === 'mm1k_ff' || modelo === 'mmsk_ff') && (
          <label className="campo">
            <span><Mate texto="N (k)" /> — tamaño de población</span>
            <input type="number" value={tamanoPoblacion} onChange={(e) => setTamanoPoblacion(e.target.value)} />
          </label>
        )}
        
        {modelo === 'mg1' && (
          <label className="campo">
            <span><Mate texto="σ" /> — desv. estándar del servicio</span>
            <input
              type="text"
              inputMode="decimal"
              value={sigma}
              onChange={(e) => setSigma(e.target.value)}
              placeholder="ej. 0.8, 4/5 ó 1/4+1/4"
            />
          </label>
        )}

        {modelo === 'mek1' && (
          <label className="campo">
            <span><Mate texto="Eₖ" /> — orden Erlang</span>
            <input
              type="number"
              placeholder='Eₖ entero ≥ 1'
              value={ordenErlang}
              onChange={(e) => setOrdenErlang(e.target.value)} 
            />
          </label>
        )}
      </div>

      <div className="bloque-costos">
        <span className="bloque-titulo">Costos — opcional</span>
        <div className="grid-campos">
          <label className="campo">
            <span><Mate texto="Cs" /> — costo del servidor</span>
            <input
              type="text"
              inputMode="decimal"
              value={costoServidor}
              onChange={(e) => setCostoServidor(e.target.value)}
              placeholder="por unidad de tiempo"
            />
          </label>
          <label className="campo">
            <span><Mate texto="Cq" /> — costo de espera / paro</span>
            <input
              type="text"
              inputMode="decimal"
              value={costoEspera}
              onChange={(e) => setCostoEspera(e.target.value)}
              placeholder="por unidad de tiempo"
            />
          </label>
        </div>
      </div>

      <MensajeError mensaje={error} />
      <div className='deci-container'>
        <BotonCalcular cargando={cargando} onClick={calcular}  />
        <label className="campo">
            <span>No. de Decimales</span>
            <input
              type="text"
              inputMode="decimal"
              value={deci}
              onChange={(e) => setDeci(e.target.value)}
            />
        </label>
      </div>
    </div>
  )
}

export default DatosColas
