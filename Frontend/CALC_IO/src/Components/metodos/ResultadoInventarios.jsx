import { useState } from 'react'
import { EstadoVacio } from '../ui/Formulario.jsx'
import Mate from '../ui/Mate.jsx'
import { aLatex, conSubindices } from '../../utils/latex.js'

const NOMBRES = {
  eoq: 'EOQ sin faltantes', eoq_faltantes: 'EOQ con faltantes', eop: 'Producción sin déficit',
  eop_deficit: 'Producción con déficit', eoq_descuentos: 'Descuentos por cantidad',
  abc: 'Clasificación ABC', probabilistico: 'Inventario probabilístico',
}
const UNIDADES = { dia: 'días', semana: 'semanas', quincena: 'quincenas', mes: 'meses', anio: 'años' }
const ETIQUETAS = {
  Q: 'Cantidad óptima Q*', N: 'Número de pedidos N', t: 'Tiempo del ciclo t', t1: 't₁', t2: 't₂', t3: 't₃', t4: 't₄',
  NR: 'Nivel de reorden NR', CT: 'Costo total CT', Cv: 'Costo variable Cv',
  CT_correcta: 'Costo total CT', Cv_correcta: 'Costo variable Cv',
  IM: 'Inventario máximo IM', S: 'S*', faltante: 'Faltante máximo',
  faltante_max: 'Faltante máximo', C1: 'Costo unitario C1', Z: 'Valor Z', IS: 'Inventario de seguridad B',
  PR: 'Punto de reorden R', Ip: 'Inventario promedio Ip', Imax: 'Inventario máximo Imax',
  costo_IS: 'Costo de mantener B', sigma: 'Desviación estándar σ', D: 'Demanda promedio D̄', L: 'Tiempo de entrega L', valor_total: 'Valor total', umbral_a: 'Umbral A (%)', umbral_b: 'Umbral B (%)',
}
// Con datos históricos (σ sale de los consumos) se usa la notación de la inga en Manríquez.
const MANRIQUEZ = { Q: 'Lote Qo', IS: 'Inventario de seguridad I.S. (β)', PR: 'Punto de reorden P.R.', costo_IS: 'Costo de mantener β' }
const TIEMPOS = ['t', 't1', 't2', 't3', 't4', 'L']
const SINGULAR = { dia: 'día', semana: 'semana', quincena: 'quincena', mes: 'mes', anio: 'año' }
const CANTIDADES = ['Q', 'S', 'IM', 'faltante', 'faltante_max', 'NR', 'IS', 'PR', 'Ip', 'Imax', 'sigma']
const COSTOS = ['CT', 'Cv', 'costo_IS']
// Unidad de cada resultado según la unidad de tiempo que eligió el usuario.
function unidadDe(k, modelo, u) {
  k = k.replace('_correcta', '')
  const por = SINGULAR[u] ? `/${SINGULAR[u]}` : ''
  if (TIEMPOS.includes(k)) return UNIDADES[u] ?? ''
  if (CANTIDADES.includes(k)) return 'unidades'
  if (k === 'D') return `unidades${por}`
  if (k === 'N' && modelo === 'probabilistico') return 'pedidos/año'
  if (k === 'N') return `${['eop', 'eop_deficit'].includes(modelo) ? 'corridas' : 'pedidos'}${por}`
  if (COSTOS.includes(k)) return por ? `¤ por ${SINGULAR[u]}` : '¤'
  if (k === 'C1') return '¤ por unidad'
  if (k === 'valor_total') return '¤'
  if (k === 'umbral_a' || k === 'umbral_b') return '%'
  return ''
}
// En el procedimiento la magnitud sale del lado izquierdo de la fórmula ("Q* = ...").
const SIMBOLOS = {
  Q: 'Q', 'Q*': 'Q', Qo: 'Q', "Q'": 'Q', "Q''": 'Q', 'S*': 'S', IM: 'IM', Ip: 'Ip', Imax: 'Imax', NR: 'NR', R: 'PR', 'P.R.': 'PR', B: 'IS', 'β': 'IS', 'σ': 'sigma',
  N: 'N', t: 't', 't*': 't', t1: 't1', t2: 't2', 't2*': 't2', t3: 't3', t4: 't4', L: 'L', CT: 'CT', Cv: 'Cv', 'Cm·B': 'costo_IS', 'Cm·β': 'costo_IS',
  'arg min CT por intervalo': 'CT', 'D̄': 'D',
}
// '¤' al inicio marca dinero: la moneda va como prefijo del valor (Q154,242.64, $85).
const partir = (unidad, moneda) => unidad.startsWith('¤') ? [moneda, unidad.slice(1).trim()] : ['', unidad]
function unidadPaso(p, modelo, u) {
  const lhs = p.formula.split('=')[0].trim()
  if (lhs === 'D anual') return 'unidades/año'
  if (lhs === 'n.s.') return '%'
  if (lhs === 'C3') return SINGULAR[u] ? `¤ por unidad por ${SINGULAR[u]}` : '¤ por unidad'
  if (lhs === 'F') return modelo === 'probabilistico' ? 'faltantes/año' : 'unidades'
  if (lhs === 'N' && modelo === 'probabilistico') return 'pedidos/año'
  return SIMBOLOS[lhs] ? unidadDe(SIMBOLOS[lhs], modelo, u) : ''
}
const ZONAS = { A: '#3fa34d', B: '#e0a63d', C: 'var(--critica)' }
const num = (v, d = 4) => typeof v === 'number' ? v.toLocaleString('es-GT', { maximumFractionDigits: d }) : String(v ?? '—')

function marco(xs, ys, w = 560, h = 240, m = { l: 64, r: 16, t: 28, b: 34 }) {
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)], [y0, y1] = [Math.min(...ys), Math.max(...ys)]
  const px = x => m.l + (x - x0) / (x1 - x0 || 1) * (w - m.l - m.r)
  const py = y => h - m.b - (y - y0) / (y1 - y0 || 1) * (h - m.t - m.b)
  const marcas = (a, b) => Array.from({ length: 5 }, (_, i) => a + (b - a) * i / 4)
  return { w, h, m, px, py, xt: marcas(x0, x1), yt: marcas(y0, y1) }
}
function Ejes({ f, x, y, fmtY = v => num(v, 2), fmtX = v => num(v, 3) }) {
  return <g>
    {f.yt.map(v => <g key={'y' + v}><line x1={f.m.l} x2={f.w - f.m.r} y1={f.py(v)} y2={f.py(v)} className="grafico-grid" /><text x={f.m.l - 6} y={f.py(v) + 3} textAnchor="end" className="grafico-marca">{fmtY(v)}</text></g>)}
    {f.xt.map((v, i) => <text key={'x' + v} x={f.px(v)} y={f.h - f.m.b + 14} textAnchor="middle" className="grafico-marca">{fmtX(v, i)}</text>)}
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
const SEGMENTOS = { eoq_faltantes: ['t1', 't2'], eop: ['t1', 't2'], eop_deficit: ['t4', 't1', 't2', 't3'] }
const COLOR_L = '#e0a63d'
function nivel(pts, x) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [[xa, ya], [xb, yb]] = [pts[i], pts[i + 1]]
    if (xb > xa && x >= xa && x <= xb) return ya + (yb - ya) * (x - xa) / (xb - xa)
  }
  return 0
}
function GraficaInventario({ modelo, r, unidad }) {
  const ciclo = perfil(modelo, r)
  if (!ciclo) return null
  const T = ciclo.at(-1)[0], pts = []
  for (let k = 0; k < 3; k++) ciclo.forEach(([x, y]) => pts.push([x + k * T, y]))
  const lineas = [
    ...(modelo === 'eoq' ? [['Q* = Imax', r.Q], ['Q*/2 (promedio)', r.Q / 2]] : []),
    ['IM', r.IM], ['Imax', r.Imax], ['Ip', r.Ip], ['NR', r.NR], // Si L > t hay lotes en tránsito: P.R. es posición de inventario y queda sobre la curva de existencias.
    [r.sigma !== undefined ? 'P.R.' : 'R', r.Imax === undefined || r.PR <= r.Imax ? r.PR : undefined], [r.sigma !== undefined ? 'β' : 'B', r.IS],
    ['Faltante máx.', modelo === 'eoq_faltantes' ? -r.faltante : modelo === 'eop_deficit' ? -r.S : undefined],
  ].filter(([, v]) => v !== undefined && v !== 0)
  // Cada lote llega en k·t; el pedido sale L antes, cuando el inventario baja al nivel de reorden.
  const pedidos = r.L > 0 ? [1, 2, 3].map(k => k * T).filter(a => a - r.L >= 0).map(a => ({ a, o: a - r.L, y: nivel(pts, a - r.L) })) : []
  const f = marco(pts.map(p => p[0]), [0, ...pts.map(p => p[1]), ...lineas.map(l => l[1])], 560, 280, { l: 64, r: 40, t: 28, b: 60 })
  f.xt = [0, T, 2 * T, 3 * T]
  const fila = f.h - f.m.b + 30
  const claves = SEGMENTOS[modelo] ?? []
  const segmentos = claves.map((k, i) => { const a = claves.slice(0, i).reduce((s, c) => s + r[c], 0); return [k, a, a + r[k]] })
  return <div className="grafico-pl"><h4>Nivel de inventario en el tiempo</h4>
    <svg viewBox={`0 0 ${f.w} ${f.h}`} role="img" aria-label="Nivel de inventario a lo largo de tres ciclos" className="grafico-pl-svg">
      <defs><marker id="flecha-L" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill={COLOR_L} /></marker></defs>
      <Ejes f={f} x={`Tiempo (${UNIDADES[unidad] ?? 'unidad de D'})`} y="Inventario" fmtX={(v, i) => i === 0 ? '0' : `${i > 1 ? i : ''}t = ${num(v, 3)}`} />
      {f.xt.slice(1).map(v => <line key={'c' + v} x1={f.px(v)} x2={f.px(v)} y1={f.m.t} y2={f.h - f.m.b} className="grafico-grid" />)}
      <line x1={f.m.l} x2={f.w - f.m.r} y1={f.py(0)} y2={f.py(0)} stroke="var(--text)" strokeWidth="1.5" />
      {lineas.map(([k, v], i) => <g key={k}><line x1={f.m.l} x2={f.w - f.m.r} y1={f.py(v)} y2={f.py(v)} stroke="var(--text-muted)" strokeDasharray="6 4" /><text x={i % 2 ? f.m.l + 4 : f.w - f.m.r - 2} y={f.py(v) - 4} textAnchor={i % 2 ? 'start' : 'end'} className="grafico-etiqueta-vertice">{k} = {num(v, 2)}</text></g>)}
      <polyline fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" points={pts.map(([x, y]) => `${f.px(x)},${f.py(y)}`).join(' ')} />
      {pts.map(([x, y], i) => <circle key={i} cx={f.px(x)} cy={f.py(y)} r="6" fill="transparent"><title>{`t = ${num(x)} · inventario = ${num(y)}`}</title></circle>)}
      {pedidos.map(({ a, o, y }) => <g key={a}>
        <line x1={f.px(o)} x2={f.px(o)} y1={f.py(y)} y2={f.py(0)} stroke={COLOR_L} strokeDasharray="3 3" />
        <line x1={f.px(o)} x2={f.px(a)} y1={f.py(y)} y2={f.py(y)} stroke={COLOR_L} strokeWidth="1.5" markerEnd="url(#flecha-L)" />
        <text x={(f.px(o) + f.px(a)) / 2} y={f.py(y) + 13} textAnchor="middle" className="grafico-etiqueta-vertice" fill={COLOR_L}>L</text>
        <circle cx={f.px(o)} cy={f.py(y)} r="4" fill={COLOR_L}><title>{`Pedido en t = ${num(o)} (inventario = ${num(y)}); llega en t = ${num(a)} tras L = ${num(r.L)}`}</title></circle>
      </g>)}
      {segmentos.map(([k, a, b]) => <g key={k} className="grafico-marca">
        <path d={`M${f.px(a)},${fila - 4} V${fila} H${f.px(b)} V${fila - 4}`} fill="none" stroke="var(--text-muted)" />
        <text x={(f.px(a) + f.px(b)) / 2} y={fila + 11} textAnchor="middle" className="grafico-marca">{conSubindices(k)}<title>{`${conSubindices(k)} = ${num(r[k])}`}</title></text>
      </g>)}
    </svg>
    <Leyenda items={[['var(--accent)', 'Nivel de inventario'], ['var(--text-muted)', 'Niveles de referencia', true], ...(pedidos.length ? [[COLOR_L, `Pedido y tiempo de entrega L = ${num(r.L, 4)}${UNIDADES[unidad] ? ' ' + UNIDADES[unidad] : ''}`]] : [])]} />
    {r.L >= T && <p className="modelo-info__texto">L ≥ t: cada pedido se lanza {Math.floor(r.L / T)} ciclo(s) antes de que llegue el lote.</p>}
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

const celda = v => typeof v === 'number' ? v.toLocaleString('es-GT', { maximumFractionDigits: 8 }) : String(v ?? '∞')

function Tabla({ filas, totales }) {
  if (!filas?.length) return null
  const columnas = Object.keys(filas[0])
  return <div className="tabla-inventarios"><table><thead><tr>{columnas.map(k => <th key={k}><Mate texto={k} /></th>)}</tr></thead><tbody>{filas.map((fila, i) => <tr key={i}>{columnas.map(k => <td key={k}>{celda(fila[k])}</td>)}</tr>)}</tbody>
    {totales && <tfoot><tr>{columnas.map(k => <td key={k}>{k in totales ? celda(totales[k]) : ''}</td>)}</tr></tfoot>}</table></div>
}

// Mismo formato que la tabla de la presentación: zona en celdas combinadas y fila de total.
function TablaABC({ filas, total, moneda }) {
  const dinero = v => `${moneda} ${v.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const pct = v => `${v.toLocaleString('es-GT', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}%`
  let acumulado = 0
  return <div className="tabla-inventarios tabla-abc"><table>
    <thead><tr><th>Código</th><th>Valor total</th><th>% participación</th><th>% acumulado</th><th>Clasificación</th></tr></thead>
    <tbody>{filas.map((f, i) => {
      const parte = f.valor_anual * 100 / total
      acumulado += parte
      const inicio = i === 0 || filas[i - 1].zona !== f.zona
      return <tr key={i}><td>{f.nombre}</td><td>{dinero(f.valor_anual)}</td><td>{pct(parte)}</td><td>{pct(acumulado)}</td>
        {inicio && <td className="tabla-abc__zona" style={{ background: ZONAS[f.zona] }} rowSpan={filas.filter(g => g.zona === f.zona).length}>{f.zona}</td>}</tr>
    })}</tbody>
    <tfoot><tr><td /><td>{dinero(total)}</td><td>100%</td><td /><td /></tr></tfoot>
  </table></div>
}

function Paso({ p, unidad = '', moneda }) {
  const [pre, post] = partir(unidad, moneda)
  const valor = `${pre && `\\text{${pre === '$' ? '\\$' : pre}}`}${p.valor}${post === '%' ? '\\%' : post && `\\;\\text{${post}}`}`
  const sustitucion = p.sustitucion_latex ?? aLatex(p.sustitucion)
  return <li className="paso-inventario"><span className="paso-inventario__titulo"><Mate texto={p.titulo} /></span>
    <div className="paso-inventario__formula">{p.formula_latex ? <Mate latex={p.formula_latex} grande /> : <Mate texto={p.formula} grande />}</div>
    {p.lineas ? <div className="paso-inventario__formula paso-inventario__lineas">{p.lineas.map((l, i) => <Mate latex={l} key={i} />)}</div>
    : <div className="paso-inventario__formula">{sustitucion ? <Mate latex={`${sustitucion} = ${valor}`} texto={`${p.sustitucion} = ${pre}${p.valor} ${post}`} grande={Boolean(p.sustitucion_latex)} /> : <Mate texto={`${p.sustitucion} = ${pre}${p.valor} ${post}`} />}</div>}
    {p.detalle && <p className="modelo-info__texto">{p.detalle}</p>}</li>
}

function ProcedimientoDescuentos({ pasos, tabla, optimo, moneda }) {
  const uni = p => unidadPaso(p, 'eoq_descuentos', 'anio')
  const [ver, setVer] = useState(() => new Set([optimo]))
  const alternar = i => setVer(v => { const n = new Set(v); n.has(i) ? n.delete(i) : n.add(i); return n })
  const rango = f => `${f.minimo} \\le Q${f.maximo == null ? "" : ` \\le ${f.maximo}`}`
  return <section><h4>Procedimiento</h4>
    <div className="procedimiento-checks">{tabla.map((f, i) => <label key={i}><input type="checkbox" checked={ver.has(i)} onChange={() => alternar(i)} />
      <Mate latex={`\\text{Intervalo ${i + 1}: } ${rango(f)}`} />{i === optimo && <em> (óptimo)</em>}</label>)}</div>
    {tabla.map((f, i) => ver.has(i) && <div className="procedimiento-grupo" key={i}>
      <h5><Mate latex={`\\text{Intervalo ${i + 1}: } ${rango(f)},\\; C_1 = ${num(f.C1)}`} />{i === optimo && ' — óptimo'}</h5>
      <ol>{pasos.filter(p => p.grupo === i).map((p, j) => <Paso p={p} unidad={uni(p)} moneda={moneda} key={j} />)}</ol></div>)}
    <ol>{pasos.filter(p => p.grupo == null).map((p, j) => <Paso p={p} unidad={uni(p)} moneda={moneda} key={j} />)}</ol>
  </section>
}

// Donde el formulario de clase difiere del correcto, el backend marca cada costo con su versión.
const VERSIONES = [['clase', 'Fórmula de clase'], ['correcta', 'Fórmula correcta']]

function ResultadoInventarios({ data }) {
  const [version, setVersion] = useState('clase')
  if (!data) return <EstadoVacio texto="Ingresa los datos para calcular el modelo de inventarios." />
  const r = data.resultados || {}
  const nombres = data.modelo !== 'probabilistico' ? ETIQUETAS : { ...ETIQUETAS, Q: 'Cantidad de pedido Q', ...(r.sigma !== undefined && MANRIQUEZ) }
  // Descuentos trabaja con i anual, así que todo queda por año.
  const u = data.unidad_tiempo ?? (data.modelo === 'eoq_descuentos' ? 'anio' : null), moneda = data.moneda ?? 'Q'
  const doble = data.pasos?.some(p => p.version)
  const versionDe = k => !doble ? null : k.endsWith('_correcta') ? 'correcta' : ['Cv', 'CT'].includes(k) ? 'clase' : null
  const visible = v => !v || v === version
  const conUnidad = (k, v) => { const [pre, post] = partir(unidadDe(k, data.modelo, u), moneda); return `${pre}${num(v, 12)}${post && ' ' + post}` }
  return <div className="resultado-inventarios">
    <h4>{NOMBRES[data.modelo] ?? data.modelo}</h4>
    {doble && <div className="modo-toggle">{VERSIONES.map(([v, texto]) => <label key={v} className={version === v ? 'activo' : ''}>
      <input type="radio" name="version-formula" checked={version === v} onChange={() => setVersion(v)} />{texto}</label>)}</div>}
    <dl>{Object.entries(r).filter(([k, v]) => typeof v !== 'object' && visible(versionDe(k))).map(([k, v]) => <div className="resultado-inventarios__dato" key={k}>
      <dt><Mate texto={nombres[k] ?? k} /></dt><dd>{conUnidad(k, v)}{data.dias?.[k] !== undefined ? ` = ${num(data.dias[k], 2)} días` : ''}</dd></div>)}</dl>
    {r.resumen_zonas && <Tabla filas={Object.entries(r.resumen_zonas).map(([zona, z]) => ({ zona, artículos: z.items, '% artículos': z.porcentaje_items, valor: z.valor, '% valor': z.porcentaje_valor }))}
      totales={{ zona: 'Total', artículos: data.tabla.length, '% artículos': 100, valor: r.valor_total, '% valor': 100 }} />}
    {data.advertencias?.length > 0 && <aside className="modelo-info">{data.advertencias.map((a, i) => <p className="modelo-info__texto" key={i}><Mate texto={a} /></p>)}</aside>}
    <GraficaInventario modelo={data.modelo} r={r} unidad={data.unidad_tiempo} />
    <GraficaCosto puntos={data.curva_costo} qOpt={r.Q} />
    {data.modelo === 'abc' && <GraficaPareto filas={data.tabla} umbrales={[r.umbral_a, r.umbral_b]} />}
    {data.modelo === 'abc' ? <TablaABC filas={data.tabla} total={r.valor_total} moneda={moneda} /> : <Tabla filas={data.tabla} />}
    {data.modelo === 'eoq_descuentos' && data.tabla ? <ProcedimientoDescuentos key={data.tabla.map(f => f.CT).join()} pasos={data.pasos} tabla={data.tabla} optimo={data.optimo ?? 0} moneda={moneda} />
    : data.pasos?.length > 0 && <section><h4>Procedimiento</h4><ol>{data.pasos.filter(p => visible(p.version)).map((p, i) => <Paso p={p} unidad={unidadPaso(p, data.modelo, u)} moneda={moneda} key={i} />)}</ol></section>}
  </div>
}
export default ResultadoInventarios
