import Mate from '../ui/Mate.jsx'
import TablaSimplex from './TablaSimplex.jsx'

// Una iteración completa del simplex: la tabla de partida, el criterio que se
// aplicó, todas las razones (incluidas las descartadas y por qué), el elemento
// pivote y las operaciones de renglón que se ejecutaron.
function IteracionPL({ iteracion }) {
  const {
    numero, tabla, criterio, regla_bland: reglaBland, entra, coeficiente_entrante: coefEntrante,
    razones, sale, elemento_pivote: pivote,
    explicacion_fila: explicacionFila, operaciones, conclusion,
  } = iteracion

  return (
    <div className="iteracion-pl">
      <div className="iteracion-encabezado">
        <span className="iteracion-numero">Iteración {numero}</span>
        {sale && (
          <span className="iteracion-resumen">
            entra <strong><Mate texto={entra} /></strong> · sale <strong><Mate texto={sale} /></strong>
            {' '}· pivote <strong><Mate texto={pivote} forzar /></strong>
          </span>
        )}
      </div>

      <TablaSimplex tabla={tabla} entra={entra} sale={sale} />

      <div className="iteracion-paso">
        <span className="iteracion-paso-titulo">1. Columna pivote (variable que entra)</span>
        <p><Mate texto={criterio} /></p>
        <p>
          El coeficiente elegido es <Mate className="expresion" texto={coefEntrante} forzar />, en la
          columna de <strong><Mate texto={entra} /></strong>.
        </p>
        {reglaBland && (
          <p className="iteracion-aviso">
            A partir de esta iteración se usa la regla de Bland (primera columna elegible)
            para garantizar que el algoritmo termine: el problema es degenerado y la regla
            del coeficiente mayor podría ciclar.
          </p>
        )}
      </div>

      <div className="iteracion-paso">
        <span className="iteracion-paso-titulo">2. Fila pivote (variable que sale)</span>
        <p>
          Razón = <Mate texto="R" /> ÷ coeficiente de la columna pivote. La fila objetivo
          no participa.
        </p>
        <div className="tabla-scroll">
          <table className="tabla-resultado tabla-razones">
            <thead>
              <tr>
                <th>Fila</th>
                <th><Mate texto="R" /></th>
                <th>Coef. de <Mate texto={entra} /></th>
                <th>Razón</th>
                <th>Observación</th>
              </tr>
            </thead>
            <tbody>
              {razones.map((r) => (
                <tr key={r.fila} className={sale === r.fila ? 'fila-pivote' : undefined}>
                  <td><Mate texto={r.fila} /></td>
                  <td><Mate texto={r.numerador} forzar /></td>
                  <td><Mate texto={r.denominador} forzar /></td>
                  <td>
                    {r.razon === null || r.razon === undefined ? '—' : <Mate texto={r.razon} forzar />}
                  </td>
                  <td className="celda-nota">
                    {r.nota || (sale === r.fila ? 'Razón mínima → sale de la base' : '')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {explicacionFila && <p><Mate texto={explicacionFila} /></p>}
        {conclusion && <p className="iteracion-aviso"><Mate texto={conclusion} /></p>}
      </div>

      {operaciones && operaciones.length > 0 && (
        <div className="iteracion-paso">
          <span className="iteracion-paso-titulo">
            3. Pivoteo — elemento pivote <Mate texto={pivote} forzar />
          </span>
          <p>
            Se vuelve 1 el elemento pivote y 0 el resto de su columna. <Mate texto={entra} />{' '}
            reemplaza a <Mate texto={sale} /> en la columna de básicas.
          </p>
          <ul className="lista-operaciones">
            {operaciones.map((op, i) => (
              <li key={i}><Mate className="expresion" texto={op} /></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default IteracionPL
