import { EstadoVacio } from '../ui/Formulario.jsx'

function ResultadoMarkov({ data }) {
  if (!data) return <EstadoVacio texto="Define la matriz de transición y el vector inicial, luego presiona Calcular." />

  const { estados, distribucion_final, historico, estado_estable } = data

  return (
    <div className="panel-resultado">
      <div className="tarjetas-resumen">
        {estados.map((nombre, i) => (
          <div className="tarjeta" key={nombre}>
            <span className="tarjeta-label">{nombre}</span>
            <span className="tarjeta-valor">{(distribucion_final[i] * 100).toFixed(2)}%</span>
          </div>
        ))}
      </div>

      {estado_estable && (
        <p className="nota-resultado">
          El sistema converge a un estado estable de{' '}
          {estados.map((n, i) => `${n}: ${(estado_estable[i] * 100).toFixed(2)}%`).join(', ')}.
        </p>
      )}

      {historico && historico.length > 0 && (
        <div className="tabla-scroll">
          <p className="bloque-titulo">Evolución por paso</p>
          <table className="tabla-resultado">
            <thead>
              <tr>
                <th>Paso</th>
                {estados.map((n) => (
                  <th key={n}>{n}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {historico.map((fila, i) => (
                <tr key={i}>
                  <td>{i}</td>
                  {fila.map((valor, j) => (
                    <td key={j}>{(valor * 100).toFixed(2)}%</td>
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

export default ResultadoMarkov
