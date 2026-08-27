import { EstadoVacio } from '../ui/Formulario.jsx'

function ResultadoProgLineal({ data }) {
  if (!data) return <EstadoVacio texto="Define la función objetivo y las restricciones, luego presiona Calcular." />

  const { valores, z_optimo, iteraciones, estado } = data

  if (estado && estado !== 'optimo') {
    return (
      <div className="panel-resultado">
        <p className="mensaje-error">
          {estado === 'no_acotado' ? 'El problema no tiene solución acotada.' : 'El problema no tiene solución factible.'}
        </p>
      </div>
    )
  }

  return (
    <div className="panel-resultado">
      <div className="tarjetas-resumen">
        <div className="tarjeta">
          <span className="tarjeta-label">Z óptimo</span>
          <span className="tarjeta-valor">{z_optimo}</span>
        </div>
        {Object.entries(valores || {}).map(([variable, valor]) => (
          <div className="tarjeta" key={variable}>
            <span className="tarjeta-label">{variable}</span>
            <span className="tarjeta-valor">{valor}</span>
          </div>
        ))}
      </div>

      {iteraciones && iteraciones.length > 0 && (
        <div className="tabla-scroll">
          <p className="bloque-titulo">Tabla simplex — iteración final</p>
          <table className="tabla-resultado">
            <thead>
              <tr>
                {Object.keys(iteraciones[iteraciones.length - 1][0]).map((col) => (
                  <th key={col}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {iteraciones[iteraciones.length - 1].map((fila, i) => (
                <tr key={i}>
                  {Object.values(fila).map((valor, j) => (
                    <td key={j}>{valor}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default ResultadoProgLineal
