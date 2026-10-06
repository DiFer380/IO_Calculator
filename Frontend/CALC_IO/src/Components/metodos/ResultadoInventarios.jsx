import { EstadoVacio } from '../ui/Formulario.jsx'

function GraficaCosto({ puntos }) {
  if (!puntos?.length) return null
  const w=560,h=220,p=32, xs=puntos.map(x=>x.Q), ys=puntos.map(x=>x.CT)
  const xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys)
  const px=x=>p+(x-xmin)/(xmax-xmin||1)*(w-p*2), py=y=>h-p-(y-ymin)/(ymax-ymin||1)*(h-p*2)
  return <div className="grafico-pl"><h4>Curva de costo total</h4><svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Curva de costo total según Q" className="grafico-pl-svg"><line x1={p} y1={h-p} x2={w-p} y2={h-p} className="grafico-eje"/><line x1={p} y1={p} x2={p} y2={h-p} className="grafico-eje"/><polyline fill="none" stroke="var(--accent)" strokeWidth="3" points={puntos.map(x=>`${px(x.Q)},${py(x.CT)}`).join(' ')}/><text x={w/2} y={h-5} textAnchor="middle" className="grafico-eje-nombre">Q</text><text x={8} y={p} className="grafico-eje-nombre">CT</text></svg></div>
}
function Tabla({ filas }) {
  if (!filas?.length) return null
  const columnas=Object.keys(filas[0])
  return <div className="tabla-inventarios"><table><thead><tr>{columnas.map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{filas.map((fila,i)=><tr key={i}>{columnas.map(k=><td key={k}>{typeof fila[k]==='number'?fila[k].toLocaleString('es-GT',{maximumFractionDigits:8}):String(fila[k]??'—')}</td>)}</tr>)}</tbody></table></div>
}
function GraficaPareto({ filas }) {
  if(!filas?.length) return null
  const w=560,h=230,p=36, max=Math.max(...filas.map(x=>x.valor_anual),1)
  const ancho=(w-p*2)/filas.length
  return <div className="grafico-pl"><h4>Diagrama de Pareto</h4><svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Diagrama de Pareto ABC" className="grafico-pl-svg">
    <line x1={p} y1={h-p} x2={w-p} y2={h-p} className="grafico-eje"/>
    {filas.map((f,i)=>{const bh=(f.valor_anual/max)*(h-p*2);const cx=p+ancho*(i+.5);return <g key={f.nombre}><rect x={cx-ancho*.32} y={h-p-bh} width={ancho*.64} height={bh} fill="var(--accent)" opacity=".72"/><text x={cx} y={h-p+16} textAnchor="middle" className="grafico-marca">{f.nombre}</text><circle cx={cx} cy={h-p-(f.acumulado/100)*(h-p*2)} r="3.5" fill="var(--text)"/></g>})}
    <polyline fill="none" stroke="var(--text)" strokeWidth="2" points={filas.map((f,i)=>`${p+ancho*(i+.5)},${h-p-(f.acumulado/100)*(h-p*2)}`).join(' ')}/>
  </svg></div>
}
function ResultadoInventarios({ data }) {
  if(!data) return <EstadoVacio texto="Ingresa los datos para calcular el modelo de inventarios."/>
  return <div className="resultado-inventarios">
    <h4>{data.modelo}</h4>
    <dl>{Object.entries(data.resultados||{}).map(([k,v])=><div className="resultado-inventarios__dato" key={k}><dt>{k}</dt><dd>{typeof v==='number'?v.toLocaleString('es-GT',{maximumFractionDigits:12}):String(v)}</dd></div>)}</dl>
    {data.pasos?.length>0&&<section><h4>Procedimiento</h4><ol>{data.pasos.map((p,i)=><li key={i}><strong>{p.titulo}</strong><div>{p.formula}</div><small>{p.sustitucion} = {p.valor}</small></li>)}</ol></section>}
    <Tabla filas={data.tabla}/>{data.modelo==='abc'&&<GraficaPareto filas={data.tabla}/>}<GraficaCosto puntos={data.curva_costo}/>
    {data.advertencias?.length>0&&<aside className="modelo-info">{data.advertencias.map((a,i)=><p className="modelo-info__texto" key={i}>{a}</p>)}</aside>}
  </div>
}
export default ResultadoInventarios
