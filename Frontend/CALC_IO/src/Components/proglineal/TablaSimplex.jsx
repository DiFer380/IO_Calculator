import Mate from '../ui/Mate.jsx'

// Dibuja una tabla simplex ya serializada por el backend. Resalta la fila
// objetivo y, si se le pasan, la columna y la fila pivote de esa iteración.
function TablaSimplex({ tabla, titulo, entra, sale, nota }) {
  if (!tabla) return null

  const columnaPivote = entra ? tabla.encabezados.indexOf(entra) : -1

  return (
    <div className="tabla-simplex-bloque">
      {titulo && <span className="tabla-simplex-titulo">{titulo}</span>}
      <div className="tabla-scroll">
        <table className="tabla-resultado tabla-simplex">
          <thead>
            <tr>
              {tabla.encabezados.map((encabezado, i) => (
                <th key={encabezado} className={i === columnaPivote ? 'col-pivote' : undefined}>
                  <Mate texto={encabezado} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tabla.filas.map((fila) => {
              const esFilaPivote = sale && fila.basica === sale
              return (
                <tr
                  key={fila.basica}
                  className={[
                    fila.tipo === 'objetivo' ? 'fila-z' : '',
                    esFilaPivote ? 'fila-pivote' : '',
                  ].filter(Boolean).join(' ')}
                >
                  <th scope="row" className="celda-basica"><Mate texto={fila.basica} /></th>
                  {fila.celdas.map((celda, i) => (
                    <td key={i} className={i + 1 === columnaPivote ? 'col-pivote' : undefined}>
                      <Mate texto={celda} forzar />
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {nota && <p className="tabla-simplex-nota">{nota}</p>}
    </div>
  )
}

export default TablaSimplex
