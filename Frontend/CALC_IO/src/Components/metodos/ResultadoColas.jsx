import { EstadoVacio } from '../ui/Formulario.jsx'
import PasosProcedimiento from '../ui/PasosProcedimiento.jsx'

// data esperado: { modelo, parametros, metricas: {...}, distribucion_probabilidades, pasos }
// metricas trae siempre las mismas claves para todos los modelos; las que no
// aplican al modelo elegido vienen en null y se filtran antes de mostrarse.
const etiquetas = {
  rho: 'ρ — utilización',
  P0: 'P0 — probabilidad de sistema vacío',
  L: 'L — clientes en el sistema',
  Lq: 'Lq — clientes en cola',
  W: 'W — tiempo en el sistema',
  Wq: 'Wq — tiempo en cola',
  lambda_efectiva: 'λ̄ — tasa de llegada efectiva',
  probabilidad_sistema_lleno: 'P(sistema lleno)',
  probabilidad_espera: 'Pw — probabilidad de espera',
  utilizacion_porcentual: 'Utilización (%)',
}

function ResultadoColas({ data }) {
  if (!data) return <EstadoVacio texto="Ingresa los parámetros del modelo y presiona Calcular." />

  const metricas = Object.entries(data.metricas ?? {}).filter(
    ([key, valor]) => key in etiquetas && valor !== null,
  )

  const parametros = Object.entries(data.parametros ?? {}).filter(
    ([key, valor]) => key ==='orden_erlang' && valor !== null,
  )

  return (
    <div className="panel-resultado">
      {data.modelo === 'mek1' && (
        <span className='tarjeta-label' style={{ fontWeight: 'bold'}}>Orden Erlang truncado a {parametros.map(([key, valor]) => valor)}. Eₖ entero ≥ 1</span>
      )}
      <div className="tarjetas-resumen">
        {metricas.map(([key, valor]) => (
          <div className="tarjeta" key={key}>
            <span className="tarjeta-label">{etiquetas[key]}</span>
            <span className="tarjeta-valor">{valor}</span>
          </div>
        ))}
      </div>

      <PasosProcedimiento pasos={data.pasos} />
    </div>
  )
}

export default ResultadoColas