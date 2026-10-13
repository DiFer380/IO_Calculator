// Red "actividad en el nodo" como en el curso: cada círculo es una actividad,
// con IC | TC arriba e IL | TL abajo. La ruta crítica va en rojo.
const COL = 140
const FILA = 114
const R = 27
const PAD = 46

function trazo(a, b, saltos) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const largo = Math.hypot(dx, dy) || 1
  const ux = dx / largo
  const uy = dy / largo
  const ini = { x: a.x + ux * R, y: a.y + uy * R }
  const fin = { x: b.x - ux * (R + 4), y: b.y - uy * (R + 4) }
  if (saltos <= 1) return `M${ini.x},${ini.y} L${fin.x},${fin.y}`
  // Las flechas que se saltan columnas se curvan para no atravesar nodos
  const desvio = -(saltos - 1) * 30
  const cx = (ini.x + fin.x) / 2 - uy * desvio
  const cy = (ini.y + fin.y) / 2 + ux * desvio
  return `M${ini.x},${ini.y} Q${cx},${cy} ${fin.x},${fin.y}`
}

function GrafoRed({ red, prefijo = 'g' }) {
  if (!red?.nodos?.length) return null
  const { nodos, aristas } = red

  const maxNivel = Math.max(...nodos.map((n) => n.nivel))
  const maxFilas = Math.max(...nodos.map((n) => n.en_nivel))
  const ancho = PAD * 2 + maxNivel * COL
  const alto = (maxFilas - 1) * FILA + 2 * (R + 52)

  const pos = {}
  const porId = {}
  nodos.forEach((n) => {
    pos[n.id] = { x: PAD + n.nivel * COL, y: alto / 2 + (n.orden - (n.en_nivel - 1) / 2) * FILA }
    porId[n.id] = n
  })

  const ordenadas = [...aristas].sort((a, b) => Number(a.critica) - Number(b.critica))

  return (
    <div className="red-wrap">
      <svg className="red-svg" viewBox={`0 0 ${ancho} ${alto}`} width={ancho} height={alto} role="img"
           aria-label="Diagrama de red del proyecto">
        <defs>
          <marker id={`${prefijo}-f`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" className="red-flecha" />
          </marker>
          <marker id={`${prefijo}-fc`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" className="red-flecha red-flecha--critica" />
          </marker>
        </defs>

        {ordenadas.map((e, i) => (
          <path
            key={i}
            d={trazo(pos[e.de], pos[e.a], porId[e.a].nivel - porId[e.de].nivel)}
            className={`red-arista${e.critica ? ' red-arista--critica' : ''}`}
            markerEnd={`url(#${prefijo}-${e.critica ? 'fc' : 'f'})`}
          />
        ))}

        {nodos.map((n) => {
          const { x, y } = pos[n.id]
          return (
            <g key={n.id}>
              <title>{`${n.id}: holgura ${n.holgura}`}</title>
              <circle cx={x} cy={y} r={R} className={`red-nodo${n.critica ? ' red-nodo--critico' : ''}`} />
              <text x={x} y={y + (n.duracion > 0 ? -2 : 4)} className="red-id"
                    style={{ fontSize: n.id.length > 3 ? 10 : 13 }}>{n.id}</text>
              {n.duracion > 0 && <text x={x} y={y + 12} className="red-dur">{n.duracion}</text>}
              {/* Cruz de tiempos: IC | TC arriba, IL | TL abajo */}
              <rect x={x - 32} y={y - R - 40} width="64" height="34" rx="3" className="red-cruz-fondo" />
              <line x1={x} y1={y - R - 40} x2={x} y2={y - R - 6} className="red-cruz" />
              <line x1={x - 32} y1={y - R - 23} x2={x + 32} y2={y - R - 23} className="red-cruz" />
              <text x={x - 16} y={y - R - 27} className="red-tiempos">{n.ic}</text>
              <text x={x + 16} y={y - R - 27} className="red-tiempos">{n.tc}</text>
              <text x={x - 16} y={y - R - 10} className="red-tiempos">{n.il}</text>
              <text x={x + 16} y={y - R - 10} className="red-tiempos">{n.tl}</text>
            </g>
          )
        })}
      </svg>
      <div className="grafico-leyenda">
        <span className="grafico-leyenda-item"><span className="red-leyenda red-leyenda--critica" />Ruta crítica (H = 0)</span>
        <span className="grafico-leyenda-item"><span className="red-leyenda" />Con holgura</span>
        <span className="grafico-leyenda-item">Cruz: IC | TC arriba, IL | TL abajo · Dentro del círculo: actividad y duración</span>
      </div>
    </div>
  )
}

export default GrafoRed