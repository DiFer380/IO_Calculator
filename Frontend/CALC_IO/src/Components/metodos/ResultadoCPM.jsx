import { EstadoVacio } from '../ui/Formulario.jsx'
import PasosProcedimiento from '../ui/PasosProcedimiento.jsx'
import GrafoRed from '../cpm/GrafoRed.jsx'

const f = (v) => (v === null || v === undefined ? '—' : v)

function Seccion({ titulo, abierta = false, children }) {
  return (
    <details className="seccion-pl" open={abierta}>
      <summary className="seccion-pl-titulo">{titulo}</summary>
      {children}
    </details>
  )
}

function Tarjeta({ label, valor, destacada }) {
  return (
    <div className={`tarjeta${destacada ? ' tarjeta--destacada' : ''}`}>
      <span className="tarjeta-label">{label}</span>
      <span className="tarjeta-valor tarjeta-valor--texto">{valor}</span>
    </div>
  )
}

function TablaTiempos({ red }) {
  const filas = red.nodos.filter((n) => n.id !== 'Inicio' && n.id !== 'Fin')
  return (
    <div className="tabla-scroll">
      <table className="tabla-resultado">
        <thead>
          <tr><th>Actividad</th><th>Dur.</th><th>IC</th><th>TC</th><th>IL</th><th>TL</th><th>Holgura</th><th>Crítica</th></tr>
        </thead>
        <tbody>
          {filas.map((n) => (
            <tr key={n.id} className={n.critica ? 'fila-critica' : ''}>
              <td>{n.id}</td><td>{n.duracion}</td><td>{n.ic}</td><td>{n.tc}</td>
              <td>{n.il}</td><td>{n.tl}</td><td>{n.holgura}</td><td>{n.critica ? 'Sí' : 'No'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function BloqueRed({ red, prefijo, abierta = true, titulo = 'Diagrama de red' }) {
  return (
    <Seccion titulo={titulo} abierta={abierta}>
      <GrafoRed red={red} prefijo={prefijo} />
      <TablaTiempos red={red} />
      <p className="seccion-pl-pie">
        Ruta crítica: <strong>{red.rutas_criticas.join('  |  ')}</strong>
        {red.actividades_con_holgura.length > 0 && <> · Con holgura: {red.actividades_con_holgura.join(', ')}</>}
      </p>
    </Seccion>
  )
}

function PasosRed({ red }) {
  if (!red.pasos_adelante) return null
  return (
    <Seccion titulo="Procedimiento: pasada hacia adelante y hacia atrás">
      <p className="seccion-pl-descripcion">
        Adelante: IC = máx(TC de los predecesores), TC = IC + d. Atrás: TL = mín(IL de los
        sucesores), IL = TL − d. Holgura H = IL − IC; las actividades con H = 0 forman la ruta crítica.
      </p>
      <span className="bloque-titulo">Hacia adelante</span>
      <PasosProcedimiento pasos={red.pasos_adelante} />
      <span className="bloque-titulo">Hacia atrás</span>
      <PasosProcedimiento pasos={red.pasos_atras} />
    </Seccion>
  )
}

function VistaCPM({ data }) {
  const r = data.red
  return (
    <>
      <div className="banda-estado estado-ok">
        <span>Duración del proyecto: <strong>{r.duracion}</strong></span>
        <span>Ruta crítica: <strong>{r.rutas_criticas.join('  |  ')}</strong></span>
      </div>
      <div className="tarjetas-resumen">
        <Tarjeta label="Duración mínima" valor={r.duracion} destacada />
        <Tarjeta label="Rutas críticas" valor={r.rutas_criticas.length} />
        <Tarjeta label="Actividades críticas" valor={r.actividades_criticas.join(', ')} />
        <Tarjeta label="Con holgura" valor={r.actividades_con_holgura.join(', ') || '—'} />
      </div>
      <BloqueRed red={r} prefijo="cpm" />
      <PasosRed red={r} />
    </>
  )
}

function VistaPERT({ data }) {
  const p = data.probabilidad
  return (
    <>
      <div className="banda-estado estado-ok">
        <span>Duración esperada: <strong>{data.duracion_esperada}</strong></span>
        <span>Ruta crítica: <strong>{data.ruta_critica}</strong></span>
      </div>
      <div className="tarjetas-resumen">
        <Tarjeta label="Duración esperada (M)" valor={data.duracion_esperada} destacada />
        <Tarjeta label="Varianza ruta crítica" valor={data.varianza_total} />
        <Tarjeta label="Desviación estándar" valor={data.desviacion_total} />
        {p && <Tarjeta label={`P(terminar ≤ ${p.plazo})`} valor={`${p.p_cumplir} (Z = ${f(p.z)})`} destacada />}
      </div>

      <Seccion titulo="Estimaciones por actividad" abierta>
        <p className="seccion-pl-descripcion">μ = (to + 4·tm + tp) / 6 · σ² = ((tp − to) / 6)² · σ = √σ²</p>
        <div className="tabla-scroll">
          <table className="tabla-resultado">
            <thead>
              <tr><th>Actividad</th><th>Precedentes</th><th>to</th><th>tm</th><th>tp</th><th>Media (μ)</th><th>Varianza (σ²)</th><th>Desv. (σ)</th></tr>
            </thead>
            <tbody>
              {data.tabla.map((a) => (
                <tr key={a.id} className={data.red.actividades_criticas.includes(a.id) ? 'fila-critica' : ''}>
                  <td>{a.id}</td><td>{a.predecesores.join(', ') || '-'}</td>
                  <td>{a.to}</td><td>{a.tm}</td><td>{a.tp}</td>
                  <td>{a.media}</td><td>{a.varianza}</td><td>{a.desviacion}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Seccion>

      <BloqueRed red={data.red} prefijo="pert" />

      {data.rutas.length > 1 && (
        <p className="nota-resultado">
          Hay {data.rutas.length} rutas críticas empatadas; se usa la de mayor varianza ({data.ruta_critica}).
        </p>
      )}

      {p && (
        <Seccion titulo="Índice Z y probabilidad" abierta>
          <PasosProcedimiento pasos={p.pasos} />
          <p className="seccion-pl-conclusion">
            Hay {p.p_cumplir} de probabilidad de terminar en {p.plazo} o menos, y {p.p_no_cumplir} de no lograrlo.
          </p>
        </Seccion>
      )}
      <PasosRed red={data.red} />
    </>
  )
}

function VistaCompresion({ data }) {
  const normal = data.estados[0]
  const limite = data.estados[data.estados.length - 1]
  const optimo = data.estados[data.indice_optimo]
  const filas = [
    { nombre: 'Red normal', e: normal },
    { nombre: data.plazo !== null ? `Red límite (${data.plazo} días)` : 'Red límite', e: limite },
  ]
  if (data.indice_optimo !== 0 && data.indice_optimo !== data.estados.length - 1) {
    filas.push({ nombre: 'Costo total mínimo', e: optimo })
  }

  return (
    <>
      <div className={`banda-estado ${data.alcanzable ? 'estado-ok' : 'estado-alerta'}`}>
        <span>{data.conclusion}</span>
      </div>
      <div className="tarjetas-resumen">
        <Tarjeta label="Red normal" valor={`${normal.duracion} días · ${normal.costo_total}`} />
        <Tarjeta label="Red límite" valor={`${limite.duracion} días · ${limite.costo_total}`} destacada />
        <Tarjeta label="Menor costo total" valor={`${optimo.duracion} días · ${optimo.costo_total}`} />
        <Tarjeta label="Σ costo normal / límite" valor={`${data.suma_costo_normal} / ${data.suma_costo_limite}`} />
      </div>

      <Seccion titulo="Costos y pendientes" abierta>
        <p className="seccion-pl-descripcion">Pendiente = (costo límite − costo normal) / (duración normal − duración límite).</p>
        <div className="tabla-scroll">
          <table className="tabla-resultado">
            <thead>
              <tr><th>Act.</th><th>Sigue a</th><th>Dur. normal</th><th>Costo normal</th><th>Dur. límite</th><th>Costo límite</th><th>Reducción</th><th>Costo extra</th><th>Pendiente</th></tr>
            </thead>
            <tbody>
              {data.tabla.map((a) => (
                <tr key={a.id}>
                  <td>{a.id}</td><td>{a.predecesores.join(', ') || '-'}</td>
                  <td>{a.duracion_normal}</td><td>{a.costo_normal}</td>
                  <td>{a.duracion_limite}</td><td>{a.costo_limite}</td>
                  <td>{a.reduccion_max}</td><td>{f(a.costo_adicional)}</td><td>{f(a.pendiente)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Seccion>

      <Seccion titulo="Comparación de costos" abierta>
        <div className="tabla-scroll">
          <table className="tabla-resultado">
            <thead>
              <tr><th>Red</th><th>Duración</th><th>Costo directo</th><th>Costo indirecto</th><th>Multa</th><th>Costo total</th></tr>
            </thead>
            <tbody>
              {filas.map(({ nombre, e }) => (
                <tr key={nombre}>
                  <td>{nombre}</td><td>{e.duracion}</td><td>{e.costo_directo}</td>
                  <td>{e.costo_indirecto}</td><td>{e.multa}</td><td><strong>{e.costo_total}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="seccion-pl-pie">Costo total = directo + indirecto · duración + multa · días de retraso.</p>
      </Seccion>

      <Seccion titulo="Pasos de compresión" abierta>
        <p className="seccion-pl-descripcion">
          En cada paso se acorta 1 día la ruta crítica con el menor costo extra; si hay varias rutas
          críticas se comprimen todas a la vez con la combinación más barata.
        </p>
        <div className="tabla-scroll">
          <table className="tabla-resultado">
            <thead>
              <tr><th>Paso</th><th>Acción</th><th>Duración</th><th>Directo</th><th>Indirecto</th><th>Multa</th><th>Total</th><th>Rutas críticas</th></tr>
            </thead>
            <tbody>
              {data.estados.map((e, i) => (
                <tr key={e.numero} className={i === data.indice_optimo ? 'fila-optima' : ''}>
                  <td>{e.numero}</td><td className="celda-nota">{e.accion}</td><td>{e.duracion}</td>
                  <td>{e.costo_directo}</td><td>{e.costo_indirecto}</td><td>{e.multa}</td>
                  <td><strong>{e.costo_total}</strong></td><td className="celda-nota">{e.rutas_criticas.join(' | ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Seccion>

      <BloqueRed red={data.red_normal} prefijo="rn" titulo={`Red normal (${normal.duracion} días)`} />
      <BloqueRed red={data.red_limite} prefijo="rl" titulo={`Red límite (${limite.duracion} días)`} />
      {data.indice_optimo !== 0 && data.indice_optimo !== data.estados.length - 1 && (
        <BloqueRed red={data.red_optima} prefijo="ro" abierta={false} titulo={`Red de menor costo total (${optimo.duracion} días)`} />
      )}
    </>
  )
}

function ResultadoCPM({ data }) {
  if (!data) return <EstadoVacio texto="Llena la tabla de actividades y presiona Calcular." />
  return (
    <div className="panel-resultado">
      {data.modo === 'cpm' && <VistaCPM data={data} />}
      {data.modo === 'pert' && <VistaPERT data={data} />}
      {data.modo === 'compresion' && <VistaCompresion data={data} />}
    </div>
  )
}

export default ResultadoCPM
