import { EstadoVacio } from '../ui/Formulario.jsx'

function ResultadoTransporte({ data }) {
  if (!data) return <EstadoVacio texto="Completa la matriz de costos, oferta y demanda, luego presiona Calcular." />

  const { asignacion, costo_total, optimizado } = data

  return (
    <div className="panel-resultado">
      <div className="tarjetas-resumen">
        <div className="tarjeta">
          <span className="tarjeta-label">Costo total</span>
          <span className="tarjeta-valor">{costo_total}</span>
        </div>
        <div className="tarjeta">
          <span className="tarjeta-label">Estado</span>
          <span className="tarjeta-valor tarjeta-valor--texto">{optimizado ? 'Óptimo' : 'Solución inicial'}</span>
        </div>
      </div>

      <div className="tabla-scroll">
        <table className="tabla-resultado tabla-transporte">
          <thead>
            <tr>
              <th></th>
              {asignacion[0].map((_, j) => (
                <th key={j}>D{j + 1}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {asignacion.map((fila, i) => (
              <tr key={i}>
                <td className="celda-id">O{i + 1}</td>
                {fila.map((valor, j) => (
                  <td key={j} className={valor > 0 ? 'celda-asignada' : ''}>
                    {valor}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ResultadoTransporte
