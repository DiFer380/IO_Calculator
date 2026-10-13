import { useState } from 'react'
import { MensajeError, BotonCalcular, llamarApi, parseNumero } from '../ui/Formulario.jsx'
import Mate from '../ui/Mate.jsx'
import { API_URL } from '../../utils/Api.js'

const modelos = [
  { key: 'mm1', nombre: 'M/M/1', ayuda: 'Un servidor; llegadas Poisson; servicio exponencial; fuente y cola infinitas.' },
  { key: 'mms', nombre: 'M/M/S', ayuda: 'Varios servidores; llegadas Poisson; servicio exponencial; sin límite de capacidad.' },
  { key: 'mm1k', nombre: 'M/M/1/k', ayuda: 'Un servidor; capacidad finita del sistema (K); fuente infinita.' },
  { key: 'mmsk', nombre: 'M/M/S/K', ayuda: 'Varios servidores; capacidad finita del sistema (K); fuente infinita.' },
  { key: 'mm1k_ff', nombre: 'M/M/1/K_FF', ayuda: 'Un servidor; fuente finita de clientes potenciales (N); población finita.' },
  { key: 'mmsk_ff', nombre: 'M/M/S/K_FF', ayuda: 'Varios servidores; fuente finita (N); población finita.' },
  { key: 'mg1', nombre: 'M/G/1', ayuda: 'Un servidor; tiempo de servicio general; necesitas la desviación estándar σ.' },
  { key: 'md1', nombre: 'M/D/1', ayuda: 'Un servidor; servicio determinístico, con tiempo de servicio fijo.' },
  { key: 'mek1', nombre: 'M/Ek/1', ayuda: 'Un servidor; servicio Erlang; necesitas el orden Ek.' },
  { key: 'mds', nombre: 'M/D/s', ayuda: 'Varios servidores; servicio determinístico. (equivale a M/D/1 con λ < μ)' },
  { key: 'meks', nombre: 'M/Ek/s', ayuda: 'Varios servidores; servicio Erlang; necesitas S y el orden Ek. Usa la fórmula del curso (Pollaczek-Khintchine con ρ = λ/(Sμ)).' },
  { key: 'mmss', nombre: 'M/M/S/S', ayuda: 'Varios servidores sin sala de espera (capacidad = S); se pierden los clientes que llegan con todos ocupados (pérdida de Erlang).' },
  { key: 'mgs', nombre: 'M/G/s', ayuda: 'Varios servidores; servicio general; necesitas σ. Aproximación (Allen-Cunneen), no hay fórmula cerrada exacta.' },
  { key: 'gg1', nombre: 'G/G/1', ayuda: 'Un servidor; llegadas y servicio generales; necesitas σₐ (entre llegadas) y σ (servicio). Aproximación de Kingman / Allen-Cunneen.' },
  { key: 'ggs', nombre: 'G/G/s', ayuda: 'Varios servidores; llegadas y servicio generales; necesitas σₐ y σ. Aproximación de Allen-Cunneen.' },
  { key: 'gd1', nombre: 'G/D/1', ayuda: 'Un servidor; servicio determinístico; llegadas generales, necesitas σₐ. Aproximación.' },
  { key: 'gds', nombre: 'G/D/s', ayuda: 'Varios servidores; servicio determinístico; llegadas generales, necesitas σₐ. Aproximación.' },
]

const TIPOS_COSTO = [
  {
    valor: 'sistema',
    etiqueta: 'Costo por permanencia en el sistema',
    ayuda: 'El costo de espera (Cq) se aplica a todos los clientes en el sistema (Ls), estén en cola o siendo atendidos. Útil cuando "esperar" y "ser atendido" cuestan lo mismo (ej. máquinas paradas).',
  },
  {
    valor: 'detallado',
    etiqueta: 'Costo detallado con pérdidas',
    ayuda: 'Separa el costo de espera en cola (Cw·Lq) del costo de capacidad (Ccap·S), y añade un costo por cliente rechazado (Cp·λp). Requiere un modelo con capacidad finita, donde existan clientes perdidos.',
  },
]


// Modelos que piden S, σ (servicio) y σₐ (entre llegadas)
const CON_S = ['mms', 'mmsk', 'mmsk_ff', 'mds', 'meks', 'mmss', 'mgs', 'ggs', 'gds']
const CON_SIGMA = ['mg1', 'mgs', 'gg1', 'ggs']
const CON_SIGMA_A = ['gg1', 'ggs', 'gd1', 'gds']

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
  const [sigmaLlegadas, setSigmaLlegadas] = useState('')
  const [tipoCostos, setTipoCostos] = useState("sistema")
  const [costoServidor, setCostoServidor] = useState('')
  const [costoEspera, setCostoEspera] = useState('')
  const [costoPerdida, setCostoPerdida] = useState('')
  const [costoOtros, setCostoOtros] = useState('')
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)

  const esCapacidadFinita = ["mm1k", "mmsk", "mmss"].includes(modelo);

  function validar() {
    if (!lambda || !mu) return 'Ingresa la tasa de llegada (λ) y la tasa de servicio (μ).'
    if (Number.isNaN(parseNumero(lambda)) || Number.isNaN(parseNumero(mu))) {
      return 'λ y μ deben ser un número, fracción u operación válida (ej. 60/13, 1/2+1/3, 2*3).'
    }
    if (CON_S.includes(modelo) && !servidores) {
      return 'Ingresa el número de servidores (S).'
    }
    if (CON_S.includes(modelo) && Number(servidores) < 1) {
      return 'El número de servidores (S) debe ser un entero ≥ 1.'
    }
    if (['mm1k', 'mmsk'].includes(modelo) && !capacidad) {
      return 'Ingresa la capacidad del sistema (K).'
    }
    if (['mm1k', 'mmsk'].includes(modelo) && Number(capacidad) < 1) {
      return 'La capacidad del sistema (K) debe ser un entero ≥ 1.'
    }
    if (modelo === 'mmsk' && servidores && capacidad && Number(servidores) >= Number(capacidad)) {
      return 'El modelo M/M/S/K requiere que S < K.'
    }
    if (['mm1k_ff', 'mmsk_ff'].includes(modelo) && !tamanoPoblacion) {
      return 'Ingresa el tamaño de la población (N).'
    }
    if (['mm1k_ff', 'mmsk_ff'].includes(modelo) && Number(tamanoPoblacion) < 1) {
      return 'El tamaño de la población (N) debe ser un entero ≥ 1.'
    }
    if (modelo === 'mmsk_ff' && servidores && tamanoPoblacion && Number(servidores) > Number(tamanoPoblacion)) {
      return 'El modelo M/M/S/K con fuente finita requiere que S ≤ N.'
    }
    if (CON_SIGMA_A.includes(modelo) && !sigmaLlegadas) {
      return 'Ingresa la desviación estándar del tiempo entre llegadas (σₐ).'
    }
    if (CON_SIGMA_A.includes(modelo) && (Number.isNaN(parseNumero(sigmaLlegadas)) || parseNumero(sigmaLlegadas) < 0)) {
      return 'σₐ debe ser un número, fracción u operación válida y no negativo.'
    }
    if (['mek1', 'meks'].includes(modelo) && !ordenErlang) {
      return 'Ingresa el orden Erlang (k).'
    }
    if (['mek1', 'meks'].includes(modelo) && Number(ordenErlang) < 1) {
      return 'El orden Erlang (k) debe ser un entero ≥ 1.'
    }
    if (CON_SIGMA.includes(modelo) && !sigma) {
      return 'Ingresa la desviación estándar del tiempo de servicio (σ).'
    }
    if (CON_SIGMA.includes(modelo) && Number.isNaN(parseNumero(sigma))) {
      return 'σ debe ser un número, fracción u operación válida (ej. 60/13, 1/2+1/3, 2*3).'
    }
    if (CON_SIGMA.includes(modelo) && parseNumero(sigma) < 0) {
      return 'σ no puede ser negativo.'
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
    if (tipoCostos === 'detallado' && costoPerdida) {
      const cp = parseNumero(costoPerdida)
      if (Number.isNaN(cp)) return 'Cp debe ser un número, fracción u operación válida (ej. 60/13, 1/2+1/3, 2*3).'
      if (cp < 0) return 'Cp no puede ser negativo.'
    }
    if (tipoCostos === 'detallado' && costoOtros) {
      const co = parseNumero(costoOtros)
      if (Number.isNaN(co)) return 'Co debe ser un número, fracción u operación válida (ej. 60/13, 1/2+1/3, 2*3).'
      if (co < 0) return 'Co no puede ser negativo.'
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
        sigma_llegadas: sigmaLlegadas ? parseNumero(sigmaLlegadas) : undefined,
        tipo_costos: tipoCostos,
        costo_servidor: costoServidor ? parseNumero(costoServidor) : undefined,
        costo_espera: costoEspera ? parseNumero(costoEspera) : undefined,
        costo_perdida: tipoCostos === 'detallado' && costoPerdida ? parseNumero(costoPerdida) : undefined,
        costo_otros: tipoCostos === 'detallado' && costoOtros ? parseNumero(costoOtros) : undefined,
      }
      onCalcular(await llamarApi(`${API_URL}/api/colas`, payload))
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  function seleccionarModelo(key) {
    setModelo(key)
    onCalcular(null)
  }

  const modeloActivo = modelos.find((m) => m.key === modelo) ?? modelos[0]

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
            {m.nombre}
          </button>
        ))}
      </div>

      <div className="modelo-info" aria-live="polite">
        <span className="modelo-info__titulo">{modeloActivo.nombre}</span>
        <p className="modelo-info__texto">{modeloActivo.ayuda}</p>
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

        {CON_S.includes(modelo) && (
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

        {CON_SIGMA_A.includes(modelo) && (
          <label className="campo">
            <span><Mate texto="σₐ" /> — desv. estándar entre llegadas</span>
            <input
              type="text"
              inputMode="decimal"
              value={sigmaLlegadas}
              onChange={(e) => setSigmaLlegadas(e.target.value)}
              placeholder="ej. 0.5, 1/4 ó 1/2+1/4"
            />
          </label>
        )}

        {CON_SIGMA.includes(modelo) && (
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

        {(modelo === 'mek1' || modelo === 'meks') && (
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

        <label className="campo">
          <span>Tipo de costos a calcular</span>
          <select
            value={tipoCostos}
            onChange={(e) => setTipoCostos(e.target.value)}
          >
            {TIPOS_COSTO.map((t) => (
              <option
                key={t.valor}
                value={t.valor}
                disabled={t.valor === 'detallado' && !esCapacidadFinita}
              >
                {t.etiqueta}
                {t.valor === 'detallado' && !esCapacidadFinita ? ' (requiere capacidad finita)' : ''}
              </option>
            ))}
          </select>
        </label>

        <br />
        <div className="costos-info" aria-live="polite">
          <p className="modelo-info__texto">
            {TIPOS_COSTO.find((t) => t.valor === tipoCostos)?.ayuda}
          </p>
        </div>

        <div className="grid-campos">
          <label className="campo">
            <span><Mate texto={tipoCostos === 'detallado' ? 'C_{cap}' : 'Cs'} /> — costo del servidor</span>
            <input
              type="text"
              inputMode="decimal"
              value={costoServidor}
              onChange={(e) => setCostoServidor(e.target.value)}
              placeholder="por unidad de tiempo"
            />
          </label>

          <label className="campo">
            <span>
              <Mate texto={tipoCostos === 'detallado' ? 'C_w' : 'Cq'} /> — costo de
              espera{tipoCostos === 'detallado' ? ' en cola' : ' / paro'}
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={costoEspera}
              onChange={(e) => setCostoEspera(e.target.value)}
              placeholder="por unidad de tiempo"
            />
          </label>

          {tipoCostos === 'detallado' && (
            <>
              <label className="campo">
                <span><Mate texto="C_p" /> — costo por pérdida de clientes</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={costoPerdida}
                  onChange={(e) => setCostoPerdida(e.target.value)}
                  placeholder="por cliente rechazado"
                  disabled={!esCapacidadFinita}
                />
              </label>

              <label className="campo">
                <span><Mate texto="C_o" /> — otros costos (opcional)</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={costoOtros}
                  onChange={(e) => setCostoOtros(e.target.value)}
                  placeholder="por unidad de tiempo"
                />
              </label>
            </>
          )}
        </div>
      </div>

      <MensajeError mensaje={error} />
      <div className='deci-container'>
        <BotonCalcular cargando={cargando} onClick={calcular} />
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
