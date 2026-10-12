import { EstadoVacio } from '../ui/Formulario.jsx'
import PasosProcedimiento from '../ui/PasosProcedimiento.jsx'

const formato = (valor) => Number(valor).toLocaleString('es-GT', { maximumFractionDigits: 10 })
const porcentaje = (valor) => `${(valor * 100).toFixed(2)}%`

function TablaMatriz({ matriz, filas = [], columnas = [], titulo }) {
  if (!matriz?.length) return null
  return <div className="tabla-scroll">
    {titulo && <p className="bloque-titulo">{titulo}</p>}
    <table className="tabla-resultado">
      <thead><tr><th>{filas.length || columnas.length ? 'Desde / hacia' : ''}</th>
        {matriz[0].map((_, j) => <th key={j}>{columnas[j] ?? `Columna ${j + 1}`}</th>)}
      </tr></thead>
      <tbody>{matriz.map((fila, i) => <tr key={i}>
        <th className="celda-id">{filas[i] ?? (filas.length ? `Fila ${i + 1}` : '')}</th>
        {fila.map((valor, j) => <td key={j}>{formato(valor)}</td>)}
      </tr>)}</tbody>
    </table>
  </div>
}

function ResultadoSinAbsorbentes({ data }) {
  const { estados, modo, meses, matriz_final, distribucion_final, historico } = data
  if (modo === 'matriz') return <>
    <h4>Probabilidades de transición después de {meses} {meses === 1 ? 'mes' : 'meses'}</h4>
    <p>La fila indica el estado inicial y la columna el estado de destino.</p>
    <TablaMatriz matriz={matriz_final} filas={estados} columnas={estados} titulo={`Matriz P^${meses}`} />
  </>

  return <>
    <div className="tarjetas-resumen">
      {estados.map((nombre, i) => <div className="tarjeta" key={i}>
        <span className="tarjeta-label">{nombre}</span>
        <span className="tarjeta-valor">{porcentaje(distribucion_final[i])}</span>
      </div>)}
    </div>
    <div className="tabla-scroll">
      <p className="bloque-titulo">Evolución de la distribución por mes</p>
      <table className="tabla-resultado">
        <thead><tr><th>Mes</th>{estados.map((nombre, i) => <th key={i}>{nombre}</th>)}</tr></thead>
        <tbody>{historico.map((fila, i) => <tr key={i}>
          <th>{i}</th>{fila.map((valor, j) => <td key={j}>{porcentaje(valor)}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
  </>
}

function ResultadoConAbsorbentes({ data }) {
  const transitorios = data.estados_transitorios
  const absorbentes = data.estados_absorbentes
  return <>
    <div className="tarjetas-resumen">
      {data.tiempos_esperados.map(({ estado, tiempo }) => <div className="tarjeta" key={`tiempo-${estado}`}>
        <span className="tarjeta-label">Tiempo esperado desde {estado}</span>
        <span className="tarjeta-valor">{formato(tiempo)} unidades de tiempo</span>
      </div>)}
      {transitorios.map((estado, i) => absorbentes.map((destino, j) => <div className="tarjeta" key={`probabilidad-${estado}-${destino}`}>
        <span className="tarjeta-label">Probabilidad de {destino} desde {estado}</span>
        <span className="tarjeta-valor">{porcentaje(data.probabilidades_absorcion[i][j])}</span>
      </div>))}
      <div className="tarjeta">
        <span className="tarjeta-label">Suma de tiempos esperados</span>
        <span className="tarjeta-valor">{formato(data.tiempo_total)} unidades de tiempo</span>
      </div>
    </div>

    <TablaMatriz matriz={data.matriz_fundamental} filas={transitorios} columnas={transitorios} titulo="N = (I - Q)⁻¹ · Matriz fundamental" />
    <TablaMatriz matriz={data.probabilidades_absorcion} filas={transitorios} columnas={absorbentes} titulo="B = N · R · Probabilidades de absorción" />
  </>
}

function ResultadoMarkov({ data }) {
  if (!data) return <EstadoVacio texto="Ingresa la matriz de transición para ver los resultados y el procedimiento." />

  const pasos = data.modelo === 'markov_con_ea'
    ? data.pasos.map((paso) => paso.titulo === 'Identificación de estados absorbentes'
      ? {
          ...paso,
          resultado_lineas: [
            `Q = ${JSON.stringify(data.Q)}`,
            `R = ${JSON.stringify(data.R)}`,
            `0 = ${JSON.stringify(data.bloque_inferior_izquierdo)}`,
            `I = ${JSON.stringify(data.identidad_absorbentes)}`,
          ],
        }
      : paso)
    : data.pasos

  return <div className="panel-resultado">
    {data.modelo === 'markov_con_ea'
      ? <ResultadoConAbsorbentes data={data} />
      : <ResultadoSinAbsorbentes data={data} />}
    <PasosProcedimiento pasos={pasos} mostrarMatrices />
    {data.advertencias?.length > 0 && <aside className="modelo-info">
      {data.advertencias.map((aviso, i) => <p className="modelo-info__texto" key={i}>{aviso}</p>)}
    </aside>}
  </div>
}

export default ResultadoMarkov
