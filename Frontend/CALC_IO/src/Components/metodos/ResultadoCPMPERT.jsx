import { EstadoVacio } from '../ui/Formulario.jsx'

function ResultadoCPMPERT({ data }) {
  if (!data) return <EstadoVacio texto="Ingresa las actividades y presiona Calcular." />

  const { actividades, ruta_critica, duracion_total, desviacion_estandar } = data

  return (
    <div className="panel-resultado">
      <div className="tarjetas-resumen">
        <div className="tarjeta">
          <span className="tarjeta-label">Duración total</span>
          <span className="tarjeta-valor">{duracion_total}</span>
        </div>
        <div className="tarjeta">
          <span className="tarjeta-label">Ruta crítica</span>
          <span className="tarjeta-valor tarjeta-valor--texto">{ruta_critica.join(' → ')}</span>
        </div>
        {desviacion_estandar != null && (
          <div className="tarjeta">
            <span className="tarjeta-label">Desv. estándar</span>
            <span className="tarjeta-valor">{desviacion_estandar.toFixed(3)}</span>
          </div>
        )}
      </div>

      <div className="tabla-scroll">
        <table className="tabla-resultado">
          <thead>
            <tr>
              <th>ID</th>
              <th>ES</th>
              <th>EF</th>
              <th>LS</th>
              <th>LF</th>
              <th>Holgura</th>
            </tr>
          </thead>
          <tbody>
            {actividades.map((a) => (
              <tr key={a.id} className={a.critica ? 'fila-critica' : ''}>
                <td>{a.id}</td>
                <td>{a.es}</td>
                <td>{a.ef}</td>
                <td>{a.ls}</td>
                <td>{a.lf}</td>
                <td>{a.holgura}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ResultadoCPMPERT
