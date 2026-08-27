import { EstadoVacio } from '../ui/Formulario.jsx'
import PasosProcedimiento from '../ui/PasosProcedimiento.jsx'

// data esperado: { rho, l, lq, w, wq, p0, ... } — el backend devuelve solo
// las métricas que aplican al modelo elegido; se listan las que existan.
const etiquetas = {
  rho: 'ρ — utilización',
  l: 'L — clientes en el sistema',
  lq: 'Lq — clientes en cola',
  w: 'W — tiempo en el sistema',
  wq: 'Wq — tiempo en cola',
  p0: 'P0 — probabilidad de sistema vacío',
  pn: 'Pn — probabilidad de rechazo (N)',
}

function ResultadoColas({ data }) {
  if (!data) return <EstadoVacio texto="Ingresa los parámetros del modelo y presiona Calcular." />

  const metricas = Object.entries(data).filter(([key]) => key in etiquetas)

  return (
    <div className="panel-resultado">
      <div className="tarjetas-resumen">
        {metricas.map(([key, valor]) => (
          <div className="tarjeta" key={key}>
            <span className="tarjeta-label">{etiquetas[key]}</span>
            <span className="tarjeta-valor">{typeof valor === 'number' ? valor.toFixed(4) : valor}</span>
          </div>
        ))}
      </div>

      <PasosProcedimiento pasos={data.pasos} />
    </div>
  )
}

export default ResultadoColas
