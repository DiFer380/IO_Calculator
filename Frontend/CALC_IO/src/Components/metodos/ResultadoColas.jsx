import { EstadoVacio } from '../ui/Formulario.jsx'
import Mate from '../ui/Mate.jsx'
import PasosProcedimiento from '../ui/PasosProcedimiento.jsx'

// data esperado: { modelo, parametros, metricas: {...}, distribucion_probabilidades, pasos }
// metricas trae siempre las mismas claves para todos los modelos; las que no
// aplican al modelo elegido vienen en null y se filtran antes de mostrarse.
// Cada etiqueta se parte en el símbolo (se dibuja con KaTeX) y su descripción.
const etiquetas = {
  rho: ['ρ', 'utilización'],
  P0: ['P0', 'probabilidad de sistema vacío'],
  L: ['L', 'clientes en el sistema'],
  Lq: ['Lq', 'clientes en cola'],
  W: ['W', 'tiempo en el sistema'],
  Wq: ['Wq', 'tiempo en cola'],
  lambda_efectiva: ['λ̄', 'tasa de llegada efectiva'],
  probabilidad_sistema_lleno: ['P', 'probabilidad de sistema lleno'],
  probabilidad_espera: ['Pw', 'probabilidad de espera'],
  utilizacion_porcentual: ['ρ %', 'utilización porcentual'],
}

// Los costos son opcionales: vienen en null cuando el problema no los incluye.
// Las claves de "costo unitario/servicio/ociosos/espera" pertenecen al modo
// "sistema"; las de "espera_cola/capacidad/perdida/otros" al modo "detallado".
const etiquetasCostos = {
  costo_unitario_total: ['Ct', 'costo unitario total'],
  servidores_ocupados: ['Ls - Lq', 'servidores ocupados'],
  servidores_ociosos: ['S - Ls + Lq', 'servidores ociosos'],
  costo_total_servicio: ['CTS', 'costo total de servicio'],
  costo_total_ociosos: ['CTS̄', 'costo total de ociosos'],
  costo_total_espera: ['CTQ', 'costo total de espera'],
  costo_espera_cola: ['C_w · Lq', 'costo de espera en cola'],
  costo_capacidad: ['C_{cap}', 'costo de capacidad (servidores)'],
  lambda_perdida: ['λ_p', 'tasa de clientes perdidos'],
  costo_total_perdida: ['C_p · λ_p', 'costo por clientes perdidos'],
  costo_otros: ['C_o', 'otros costos del sistema'],
  costo_total: ['CTT', 'costo total'],
}

function Tarjeta({ etiqueta, valor, destacada }) {
  const [simbolo, descripcion] = etiqueta
  return (
    <div className={`tarjeta ${destacada ? 'tarjeta--destacada' : ''}`}>
      <span className="tarjeta-label">
        <Mate texto={simbolo} />
        {descripcion && <span className="tarjeta-descripcion"> — {descripcion}</span>}
      </span>
      <span className="tarjeta-valor">{valor}</span>
    </div>
  )
}

function ResultadoColas({ data }) {
  if (!data) return <EstadoVacio texto="Ingresa los parámetros del modelo y presiona Calcular." />

  const metricas = Object.entries(data.metricas ?? {}).filter(
    ([key, valor]) => key in etiquetas && valor !== null,
  )

  const costos = Object.entries(data.costos ?? {}).filter(
    ([key, valor]) => key in etiquetasCostos && valor !== null,
  )

  const parametros = Object.entries(data.parametros ?? {}).filter(
    ([key, valor]) => key === 'orden_erlang' && valor !== null,
  )

  return (
    <div className="panel-resultado" key={JSON.stringify(data)}>
      {(data.modelo === 'mek1' || data.modelo === 'meks') && (
        <span className="tarjeta-label" style={{ fontWeight: 'bold' }}>
          Orden Erlang truncado a {parametros.map(([, valor]) => valor)}.{' '}
          <Mate texto="Eₖ" /> entero <Mate texto="≥ 1" />
        </span>
      )}
      <div className="tarjetas-resumen">
        {metricas.map(([key, valor]) => (
          <Tarjeta key={key} etiqueta={etiquetas[key]} valor={valor} />
        ))}
      </div>

      {costos.length > 0 && (
        <div className="bloque-costos-resultado">
          <span className="bloque-titulo">Costos</span>
          <div className="tarjetas-resumen">
            {costos.map(([key, valor]) => (
              <Tarjeta
                key={key}
                etiqueta={etiquetasCostos[key]}
                valor={valor}
                destacada={key === 'costo_total'}
              />
            ))}
          </div>
        </div>
      )}

      <PasosProcedimiento pasos={data.pasos} />
    </div>
  )
}

export default ResultadoColas
