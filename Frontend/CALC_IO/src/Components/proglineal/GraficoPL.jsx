// Plano cartesiano del método gráfico: rectas de las restricciones, región
// factible sombreada, vértices evaluados y la recta de la función objetivo en
// su valor óptimo. El backend manda los segmentos ya recortados a la ventana,
// así que aquí solo se escalan a píxeles.

import Mate from '../ui/Mate.jsx'
import { conSubindices } from '../../utils/latex.js'

const ANCHO = 640
const ALTO = 460
const MARGEN = { arriba: 18, derecha: 18, abajo: 46, izquierda: 62 }

const PALETA = ['#3865f0', '#e0533d', '#12876f', '#a855f7', '#d97706', '#0891b2', '#be123c']

function marcas(maximo) {
  // 5 a 8 divisiones "redondas" para el eje
  const bruto = maximo / 6
  const magnitud = 10 ** Math.floor(Math.log10(bruto || 1))
  const paso = [1, 2, 2.5, 5, 10].map((m) => m * magnitud).find((p) => p >= bruto) ?? magnitud
  const valores = []
  for (let v = 0; v <= maximo + 1e-9; v += paso) valores.push(Number(v.toFixed(6)))
  return valores
}

function GraficoPL({ grafico }) {
  if (!grafico) return null

  const { ventana, restricciones, vertices, poligono, rectas_objetivo: rectasObjetivo, variables } = grafico
  const xMax = ventana.x_max || 10
  const yMax = ventana.y_max || 10

  const anchoPlano = ANCHO - MARGEN.izquierda - MARGEN.derecha
  const altoPlano = ALTO - MARGEN.arriba - MARGEN.abajo
  const px = (x) => MARGEN.izquierda + (x / xMax) * anchoPlano
  const py = (y) => MARGEN.arriba + altoPlano - (y / yMax) * altoPlano

  const marcasX = marcas(xMax)
  const marcasY = marcas(yMax)

  return (
    <div className="grafico-pl">
      <div className="tabla-scroll">
        <svg
          viewBox={`0 0 ${ANCHO} ${ALTO}`}
          className="grafico-pl-svg"
          role="img"
          aria-label="Región factible y rectas de las restricciones"
        >
          {/* Cuadrícula */}
          {marcasX.map((v) => (
            <line key={`gx${v}`} x1={px(v)} y1={py(0)} x2={px(v)} y2={MARGEN.arriba}
              className="grafico-grid" />
          ))}
          {marcasY.map((v) => (
            <line key={`gy${v}`} x1={MARGEN.izquierda} y1={py(v)} x2={ANCHO - MARGEN.derecha} y2={py(v)}
              className="grafico-grid" />
          ))}

          {/* Región factible */}
          {poligono.length > 2 && (
            <polygon
              className="grafico-region"
              points={poligono.map(([x, y]) => `${px(x)},${py(y)}`).join(' ')}
            />
          )}

          {/* Rectas de las restricciones */}
          {restricciones.map((r, i) => r.segmento && (
            <g key={r.id}>
              <line
                x1={px(r.segmento[0][0])} y1={py(r.segmento[0][1])}
                x2={px(r.segmento[1][0])} y2={py(r.segmento[1][1])}
                stroke={PALETA[i % PALETA.length]} strokeWidth="2"
              />
              <text
                x={px(r.segmento[1][0])} y={py(r.segmento[1][1])}
                dx={r.segmento[1][0] >= xMax * 0.98 ? -6 : 6}
                dy={-5}
                textAnchor={r.segmento[1][0] >= xMax * 0.98 ? 'end' : 'start'}
                fill={PALETA[i % PALETA.length]}
                className="grafico-etiqueta-recta"
              >
                {conSubindices(r.id)}
              </text>
            </g>
          ))}

          {/* Recta de la función objetivo en el óptimo */}
          {rectasObjetivo.map((recta) => (
            <line
              key={recta.etiqueta}
              x1={px(recta.segmento[0][0])} y1={py(recta.segmento[0][1])}
              x2={px(recta.segmento[1][0])} y2={py(recta.segmento[1][1])}
              className="grafico-objetivo"
            />
          ))}

          {/* Ejes */}
          <line x1={MARGEN.izquierda} y1={py(0)} x2={ANCHO - MARGEN.derecha} y2={py(0)} className="grafico-eje" />
          <line x1={px(0)} y1={MARGEN.arriba} x2={px(0)} y2={py(0)} className="grafico-eje" />

          {marcasX.map((v) => (
            <g key={`mx${v}`}>
              <line x1={px(v)} y1={py(0)} x2={px(v)} y2={py(0) + 5} className="grafico-eje" />
              <text x={px(v)} y={py(0) + 18} textAnchor="middle" className="grafico-marca">{v}</text>
            </g>
          ))}
          {marcasY.map((v) => (
            <g key={`my${v}`}>
              <line x1={px(0) - 5} y1={py(v)} x2={px(0)} y2={py(v)} className="grafico-eje" />
              <text x={px(0) - 9} y={py(v) + 4} textAnchor="end" className="grafico-marca">{v}</text>
            </g>
          ))}

          <text x={ANCHO - MARGEN.derecha} y={py(0) + 38} textAnchor="end" className="grafico-eje-nombre">
            {conSubindices(variables[0])}
          </text>
          <text x={px(0) - 46} y={MARGEN.arriba + 10} className="grafico-eje-nombre">
            {conSubindices(variables[1])}
          </text>

          {/* Vértices */}
          {vertices.map((v) => (
            <g key={v.punto}>
              <circle
                cx={px(v.x_dec)} cy={py(v.y_dec)} r={v.optimo ? 6 : 4}
                className={v.optimo ? 'grafico-vertice-optimo' : 'grafico-vertice'}
              />
              <text
                x={px(v.x_dec) + 9} y={py(v.y_dec) - 8}
                className={v.optimo ? 'grafico-etiqueta-optimo' : 'grafico-etiqueta-vertice'}
              >
                {conSubindices(v.punto)}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="grafico-leyenda">
        {restricciones.map((r, i) => (
          <span className="grafico-leyenda-item" key={r.id}>
            <span className="grafico-leyenda-linea" style={{ background: PALETA[i % PALETA.length] }} />
            <strong><Mate texto={r.id} /></strong>&nbsp;<Mate texto={r.etiqueta} />
          </span>
        ))}
        {rectasObjetivo.map((recta) => (
          <span className="grafico-leyenda-item" key={recta.etiqueta}>
            <span className="grafico-leyenda-linea grafico-leyenda-linea--objetivo" />
            F.O. en el óptimo: <Mate texto={recta.etiqueta} />
          </span>
        ))}
        {poligono.length > 2 && (
          <span className="grafico-leyenda-item">
            <span className="grafico-leyenda-area" />
            Región factible
          </span>
        )}
      </div>
    </div>
  )
}

export default GraficoPL
