import { EstadoVacio } from '../ui/Formulario.jsx'
import Mate from '../ui/Mate.jsx'

const NOMBRES = {
  eoq: 'EOQ sin faltantes', eoq_faltantes: 'EOQ con faltantes', eop: 'Producción sin déficit',
  eop_deficit: 'Producción con déficit', eoq_descuentos: 'Descuentos por cantidad',
  abc: 'Clasificación ABC', probabilistico: 'Inventario probabilístico',
}
const UNIDADES = { dia: 'días', semana: 'semanas', quincena: 'quincenas', mes: 'meses', anio: 'años' }
const ETIQUETAS = {
  Q: 'Cantidad óptima Q*', N: 'Número de pedidos N', t: 'Tiempo del ciclo t', t1: 't₁', t2: 't₂', t3: 't₃', t4: 't₄',
  NR: 'Nivel de reorden NR', CT: 'Costo total CT', CT_clase: 'CT según formulario de clase', Cv: 'Costo variable Cv',
  Cv_clase: 'Cv según formulario de clase', IM: 'Inventario máximo IM', S: 'S*', faltante: 'Faltante máximo',
  faltante_max: 'Faltante máximo', C1: 'Costo unitario C1', Z: 'Valor Z', IS: 'Inventario de seguridad IS',
  PR: 'Punto de reorden PR', Ip: 'Inventario promedio Ip', Imax: 'Inventario máximo Imax',
  costo_IS: 'Costo de mantener IS', valor_total: 'Valor total', umbral_a: 'Umbral A (%)', umbral_b: 'Umbral B (%)',
}
const TIEMPOS = ['t', 't1', 't2', 't3', 't4']
const ZONAS = { A: '#3fa34d', B: '#e0a63d', C: 'var(--critica)' }
const num = (v, d = 4) => typeof v === 'number' ? v.toLocaleString('es-GT', { maximumFractionDigits: d }) : String(v ?? '—')

function marco(xs, ys, w = 560, h = 240, m = { l: 64, r: 16, t: 28, b: 34 }) {
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)], [y0, y1] = [Math.min(...ys), Math.max(...ys)]
  const px = x => m.l + (x - x0) / (x1 - x0 || 1) * (w - m.l - m.r)
  const py = y => h - m.b - (y - y0) / (y1 - y0 || 1) * (h - m.t - m.b)
  const marcas = (a, b) => Array.from({ length: 5 }, (_, i) => a + (b - a) * i / 4)
  return { w, h, m, px, py, xt: marcas(x0, x1), yt: marcas(y0, y1) }
}
function Ejes({ f, x, y, fmtY = v => num(v, 2) }) {
  return <g>
    {f.yt.map(v => <g key={'y' + v}><line x1={f.m.l} x2={f.w - f.m.r} y1={f.py(v)} y2={f.py(v)} className="grafico-grid" /><text x={f.m.l - 6} y={f.py(v) + 3} textAnchor="end" className="grafico-marca">{fmtY(v)}</text></g>)}
    {f.xt.map(v => <text key={'x' + v} x={f.px(v)} y={f.h - f.m.b + 14} textAnchor="middle" className="grafico-marca">{num(v, 3)}</text>)}
    <line x1={f.m.l} y1={f.h - f.m.b} x2={f.w - f.m.r} y2={f.h - f.m.b} className="grafico-eje" />
    <line x1={f.m.l} y1={f.m.t} x2={f.m.l} y2={f.h - f.m.b} className="grafico-eje" />
    <text x={f.w / 2} y={f.h - 4} textAnchor="middle" className="grafico-eje-nombre">{x}</text>
    <text x={4} y={14} className="grafico-eje-nombre">{y}</text>
  </g>
}
function Leyenda({ items }) {
  return <div className="grafico-leyenda">{items.map(([color, texto, rayas]) => <span className="grafico-leyenda-item" key={texto}>
    <svg width="22" height="8"><line x1="0" y1="4" x2="22" y2="4" stroke={color} strokeWidth="2.5" strokeDasharray={rayas ? '5 3' : undefined} /></svg>{texto}</span>)}</div>
}

function GraficaCosto({ puntos, qOpt }) {
  if (!puntos?.length) return null
  const series = [['ordenar', 'Costo de ordenar', 'var(--accent)'], ['mantener', 'Costo de mantener', 'var(--text-muted)'], ['faltante', 'Costo de faltante', 'var(--critica)']]
    .filter(([k]) => puntos[0][k] !== undefined)
  const total = p => series.reduce((s, [k]) => s + p[k], 0)
  const f = marco(puntos.map(p => p.Q), [0, ...puntos.map(total)])
  const linea = fn => puntos.map(p => `${f.px(p.Q)},${f.py(fn(p))}`).join(' ')
  const opt = puntos.reduce((a, b) => Math.abs(b.Q - qOpt) < Math.abs(a.Q - qOpt) ? b : a)
  return <div className="grafico-pl"><h4>Costos según Q</h4>
    <svg viewBox={`0 0 ${f.w} ${f.h}`} role="img" aria-label="Costos de inventario según la cantidad Q" className="grafico-pl-svg">
      <Ejes f={f} x="Q" y="Costo" />
      {series.map(([k, , c]) => <polyline key={k} fill="none" stroke={c} strokeWidth="2" points={linea(p => p[k])} />)}
      <polyline fill="none" stroke="var(--text)" strokeWidth="2.5" points={linea(total)} />
      <line x1={f.px(opt.Q)} x2={f.px(opt.Q)} y1={f.m.t} y2={f.h - f.m.b} className="grafico-objetivo" />
      <circle cx={f.px(opt.Q)} cy={f.py(total(opt))} r="5" className="grafico-vertice-optimo"><title>{`Q* = ${num(opt.Q)} · costo = ${num(total(opt))}`}</title></circle>
      <text x={f.px(opt.Q) + 6} y={f.m.t + 12} className="grafico-etiqueta-optimo">Q* = {num(opt.Q, 2)}</text>
      {puntos.map(p => <rect key={p.Q} x={f.px(p.Q) - 4} y={f.m.t} width="8" height={f.h - f.m.t - f.m.b} fill="transparent"><title>{`Q = ${num(p.Q)}\n${series.map(([k, n]) => `${n}: ${num(p[k])}`).join('\n')}\nTotal sin C1·D: ${num(total(p))}`}</title></rect>)}
    </svg>
    <Leyenda items={[...series.map(([, n, c]) => [c, n]), ['var(--text)', 'Costo total (sin compra C1·D)']]} />
  </div>
}

function perfil(modelo, r) {
  const { Q, IM, S, t, t1, t2, t3, t4 } = r
  if (modelo === 'eoq') return [[0, Q], [t, 0]]
  if (modelo === 'eoq_faltantes') return [[0, S], [t1, 0], [t, -(Q - S)]]
  if (modelo === 'eop') return [[0, 0], [t1, IM], [t, 0]]
  if (modelo === 'eop_deficit') return [[0, -S], [t4, 0], [t4 + t1, IM], [t4 + t1 + t2, 0], [t, -S]]
  if (modelo === 'probabilistico' && r.Imax !== undefined) return [[0, r.Imax], [r.t, r.IS]]
  return null
}
function GraficaInventario({ modelo, r, unidad }) {
  const ciclo = perfil(modelo, r)
  if (!ciclo) return null
  const T = ciclo.at(-1)[0], pts = []
  for (let k = 0; k < 3; k++) ciclo.forEach(([x, y]) => pts.push([x + k * T, y]))
  const lineas = [['IM', r.IM], ['Imax', r.Imax], ['NR', r.NR], ['PR', r.PR], ['IS', r.IS]].filter(([, v]) => v !== undefined && v > 0)
  const f = marco(pts.map(p => p[0]), [0, ...pts.map(p => p[1]), ...lineas.map(l => l[1])])
  return <div className="grafico-pl"><h4>Nivel de inventario en el tiempo</h4>
    <svg viewBox={`0 0 ${f.w} ${f.h}`} role="img" aria-label="Nivel de inventario a lo largo de tres ciclos" className="grafico-pl-svg">
      <Ejes f={f} x={`Tiempo (${UNIDADES[unidad] ?? 'unidad de D'})`} y="Inventario" />
      <line x1={f.m.l} x2={f.w - f.m.r} y1={f.py(0)} y2={f.py(0)} stroke="var(--text)" strokeWidth="1.5" />
      {lineas.map(([k, v]) => <g key={k}><line x1={f.m.l} x2={f.w - f.m.r} y1={f.py(v)} y2={f.py(v)} stroke="var(--text-muted)" strokeDasharray="6 4" /><text x={f.w - f.m.r - 2} y={f.py(v) - 4} textAnchor="end" className="grafico-etiqueta-vertice">{k} = {num(v, 2)}</text></g>)}
      <polyline fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" points={pts.map(([x, y]) => `${f.px(x)},${f.py(y)}`).join(' ')} />
      {pts.map(([x, y], i) => <circle key={i} cx={f.px(x)} cy={f.py(y)} r="6" fill="transparent"><title>{`t = ${num(x)} · inventario = ${num(y)}`}</title></circle>)}
    </svg>
    {pts.some(p => p[1] < 0) && <p className="modelo-info__texto">Debajo de 0 está el faltante (inventario negativo).</p>}
  </div>
}

function GraficaPareto({ filas, umbrales }) {
  if (!filas?.length) return null
  const f = marco([0, filas.length], [0, 100])
  const ancho = (f.w - f.m.l - f.m.r) / filas.length, hueco = Math.min(2, ancho * 0.2)
  return <div className="grafico-pl"><h4>Clasificación ABC</h4>
    <svg viewBox={`0 0 ${f.w} ${f.h}`} role="img" aria-label="Porcentaje acumulado de participación por artículo y zona" className="grafico-pl-svg">
      {f.yt.map(v => <g key={v}><line x1={f.m.l} x2={f.w - f.m.r} y1={f.py(v)} y2={f.py(v)} className="grafico-grid" /><text x={f.m.l - 6} y={f.py(v) + 3} textAnchor="end" className="grafico-marca">{v}%</text></g>)}
      {umbrales.map(u => <line key={u} x1={f.m.l} x2={f.w - f.m.r} y1={f.py(u)} y2={f.py(u)} stroke="var(--text-muted)" strokeDasharray="6 4" />)}
      {filas.map((fila, i) => <g key={i}>
        <rect x={f.m.l + ancho * i + hueco / 2} y={f.py(fila.acumulado)} width={ancho - hueco} height={f.py(0) - f.py(fila.acumulado)} rx="3" fill={ZONAS[fila.zona]}>
          <title>{`${fila.nombre} · zona ${fila.zona}\nparticipación ${num(fila.porcentaje, 3)}% · acumulado ${num(fila.acumulado, 3)}%`}</title></rect>
        {ancho > 18 && <text x={f.m.l + ancho * (i + .5)} y={f.py(fila.acumulado) - 4} textAnchor="middle" className="grafico-marca">{fila.zona}</text>}
        <text x={f.m.l + ancho * (i + .5)} y={f.h - f.m.b + 14} textAnchor="middle" className="grafico-marca">{String(fila.nombre).slice(0, Math.max(2, Math.floor(ancho / 7)))}</text>
      </g>)}
      <line x1={f.m.l} y1={f.py(0)} x2={f.w - f.m.r} y2={f.py(0)} className="grafico-eje" />
      <text x={f.w / 2} y={f.h - 4} textAnchor="middle" className="grafico-eje-nombre">Producto</text>
      <text x={4} y={14} className="grafico-eje-nombre">% acumulado</text>
    </svg>
    <Leyenda items={[[ZONAS.A, 'Zona A'], [ZONAS.B, 'Zona B'], [ZONAS.C, 'Zona C'], ['var(--text-muted)', 'Umbrales', true]]} />
  </div>
}

function Tabla({ filas }) {
  if (!filas?.length) return null
  const columnas = Object.keys(filas[0])
  return <div className="tabla-inventarios"><table><thead><tr>{columnas.map(k => <th key={k}><Mate texto={k} /></th>)}</tr></thead><tbody>{filas.map((fila, i) => <tr key={i}>{columnas.map(k => <td key={k}>{typeof fila[k] === 'number' ? fila[k].toLocaleString('es-GT', { maximumFractionDigits: 8 }) : String(fila[k] ?? '∞')}</td>)}</tr>)}</tbody></table></div>
}

function ResultadoInventarios({ data }) {
  if (!data) return <EstadoVacio texto="Ingresa los datos para calcular el modelo de inventarios." />
  const r = data.resultados || {}, unidad = UNIDADES[data.unidad_tiempo]
  return <div className="resultado-inventarios">
    <h4>{NOMBRES[data.modelo] ?? data.modelo}</h4>
    <dl>{Object.entries(r).filter(([, v]) => typeof v !== 'object').map(([k, v]) => <div className="resultado-inventarios__dato" key={k}>
      <dt><Mate texto={ETIQUETAS[k] ?? k} /></dt><dd>{num(v, 12)}{TIEMPOS.includes(k) && unidad ? ` ${unidad}` : ''}</dd></div>)}</dl>
    {r.resumen_zonas && <Tabla filas={Object.entries(r.resumen_zonas).map(([zona, z]) => ({ zona, artículos: z.items, '% artículos': z.porcentaje_items, valor: z.valor, '% valor': z.porcentaje_valor }))} />}
    {data.advertencias?.length > 0 && <aside className="modelo-info">{data.advertencias.map((a, i) => <p className="modelo-info__texto" key={i}><Mate texto={a} /></p>)}</aside>}
    <GraficaInventario modelo={data.modelo} r={r} unidad={data.unidad_tiempo} />
    <GraficaCosto puntos={data.curva_costo} qOpt={r.Q} />
    {data.modelo === 'abc' && <GraficaPareto filas={data.tabla} umbrales={[r.umbral_a, r.umbral_b]} />}
    <Tabla filas={data.tabla} />
    {data.pasos?.length > 0 && <section><h4>Procedimiento</h4><ol>{data.pasos.map((p, i) => <li key={i}><strong><Mate texto={p.titulo} /></strong><div><Mate texto={p.formula} grande /></div><small><Mate texto={`${p.sustitucion} = ${p.valor}`} /></small></li>)}</ol></section>}
  </div>
}
export default ResultadoInventarios
