import { useState } from 'react'
import { EstadoVacio } from '../ui/Formulario.jsx'

const fmt = (valor) => typeof valor === 'number' ? valor.toLocaleString('es-GT', { maximumFractionDigits: 8 }) : String(valor)
const claveCelda = ([i, j]) => `${i},${j}`

function Matriz({ asignacion, basicas = [], costos = [], etiquetas, ficticio = null, ciclo = [] }) {
  if (!asignacion?.length) return null
  const base = new Set(basicas.map(claveCelda))
  const degeneradas = new Set()
  const signos = new Map(ciclo.map(({ celda, signo }) => [claveCelda(celda), signo]))
  const esOrigenFicticio = ficticio?.tipo === 'origen'
  const esDestinoFicticio = ficticio?.tipo === 'destino'
  return <div className="tabla-scroll transporte-matriz-scroll"><table className="tabla-resultado transporte-matriz">
    <thead><tr><th>Origen / destino</th>{asignacion[0].map((_, j) => <th className={esDestinoFicticio && j === asignacion[0].length - 1 ? 'es-ficticio' : ''} key={j}>{etiquetas?.destinos?.[j] ?? `Destino ${j + 1}`}</th>)}<th>Oferta</th></tr></thead>
    <tbody>{asignacion.map((fila, i) => <tr key={i}>
      <th className={`celda-id ${esOrigenFicticio && i === asignacion.length - 1 ? 'es-ficticio' : ''}`}>{etiquetas?.origenes?.[i] ?? `Origen ${i + 1}`}</th>
      {fila.map((valor, j) => {
        const key = `${i},${j}`
        const basica = base.has(key)
        const contenido = basica ? (valor === 0 && !degeneradas.has(key) ? '0*' : `[${fmt(valor)}]`) : '—'
        return <td key={j} className={`${basica ? 'celda-asignada' : ''} ${signos.has(key) ? `ciclo-${signos.get(key) === '+' ? 'mas' : 'menos'}` : ''}`}>
          <span>{contenido}</span><small>c={fmt(costos[i]?.[j] ?? 0)}{signos.has(key) ? ` ${signos.get(key)}` : ''}</small>
        </td>
      })}<td>{fmt(fila.reduce((a, b) => a + b, 0))}</td>
    </tr>)}
    <tr><th>Demanda</th>{asignacion[0].map((_, j) => <td key={j}>{fmt(asignacion.reduce((s, fila) => s + fila[j], 0))}</td>)}<td /></tr></tbody>
  </table><p className="transporte-leyenda">[x] representa una celda básica; 0* es básica degenerada; — no pertenece a la base. Se muestra el costo unitario como c.</p></div>
}

function Navegacion({ indice, cantidad, cambiar }) {
  return <div className="transporte-nav"><button type="button" onClick={() => cambiar(Math.max(0, indice - 1))} disabled={indice <= 0}>Anterior</button>
    <span>Paso {cantidad ? indice + 1 : 0} de {cantidad}</span>
    <button type="button" onClick={() => cambiar(Math.min(cantidad - 1, indice + 1))} disabled={indice >= cantidad - 1}>Siguiente</button></div>
}

function ResultadoTransporte({ data }) {
  const [ui, setUI] = useState({ data: null, pestana: 'resumen', paso: 0, iteracion: 0 })
  if (!data) return <EstadoVacio texto="Ingresa costos, oferta y demanda, luego calcula para ver el procedimiento completo." />

  const estado = ui.data === data ? ui : { data, pestana: 'resumen', paso: 0, iteracion: 0 }
  const { pestana, paso, iteracion } = estado
  function actualizarUI(cambios) {
    setUI((anterior) => ({ ...(anterior.data === data ? anterior : { data, pestana: 'resumen', paso: 0, iteracion: 0 }), ...cambios, data }))
  }

  const inicial = data.inicial
  const opt = data.optimizacion
  const final = data.solucion_final
  const pasoActual = inicial.pasos[paso]
  const asignacionPaso = inicial.asignacion.map((fila) => fila.map(() => 0))
  const basicasPaso = []
  inicial.pasos.slice(0, paso + 1).forEach((p) => {
    const [i, j] = p.celda
    asignacionPaso[i][j] = p.cantidad
    basicasPaso.push([i, j])
  })
  if (paso === inicial.pasos.length - 1) basicasPaso.push(...inicial.celdas_degeneradas)
  const itActual = opt?.iteraciones?.[iteracion]
  const ficticio = data.balanceo.ficticio
  const pestañas = [
    ['resumen', 'Resumen'], ['balanceo', 'Balanceo'], ['inicial', 'Solución inicial'],
    ...(opt ? [['optimizacion', 'Optimización']] : []), ['final', 'Solución final'],
  ]

  return <div className="panel-resultado resultado-transporte">
    <nav className="transporte-tabs" aria-label="Secciones de resultados">{pestañas.map(([id, nombre]) =>
      <button key={id} type="button" className={pestana === id ? 'activo' : ''} onClick={() => actualizarUI({ pestana: id })}>{nombre}</button>)}</nav>

    {pestana === 'resumen' && <section className="transporte-seccion">
      <div className="tarjetas-resumen">
        <div className="tarjeta"><span className="tarjeta-label">Costo inicial</span><span className="tarjeta-valor">{fmt(data.comparacion.costo_inicial)}</span></div>
        <div className="tarjeta"><span className="tarjeta-label">Costo final</span><span className="tarjeta-valor">{fmt(data.comparacion.costo_final)}</span></div>
        <div className="tarjeta"><span className="tarjeta-label">Mejora</span><span className="tarjeta-valor">{fmt(data.comparacion.mejora)}</span></div>
      </div>
      <h3>Envíos de la solución final</h3>
      <div className="tabla-scroll"><table className="tabla-resultado"><thead><tr><th>Origen</th><th>Destino</th><th>Cantidad</th><th>Costo unitario</th><th>Subtotal</th></tr></thead><tbody>
        {final.envios.map((envio, i) => <tr key={i}><td>{data.etiquetas.origenes[envio.origen]}</td><td>{data.etiquetas.destinos[envio.destino]}</td><td>{fmt(envio.cantidad)}</td><td>{fmt(envio.costo_unitario)}</td><td>{fmt(envio.subtotal)}</td></tr>)}
      </tbody></table></div>
      {data.advertencias.length > 0 && <aside className="transporte-advertencias"><h3>Advertencias</h3><ul>{data.advertencias.map((aviso, i) => <li key={i}>{aviso}</li>)}</ul></aside>}
    </section>}

    {pestana === 'balanceo' && <section className="transporte-seccion"><h3>{data.balanceo.balanceado ? 'Problema balanceado' : 'Problema balanceado con ficticio'}</h3>
      {ficticio && <p>{ficticio.tipo === 'destino' ? 'Se añadió capacidad ociosa como destino ficticio.' : 'Se añadió demanda insatisfecha como origen ficticio.'} Cantidad: {fmt(ficticio.cantidad)}.</p>}
      <div className="tabla-scroll transporte-matriz-scroll"><table className="tabla-resultado transporte-matriz"><thead><tr><th>Origen / destino</th>{data.balanceo.costos[0].map((_, j) => <th key={j}>{data.etiquetas.destinos[j]}</th>)}</tr></thead><tbody>{data.balanceo.costos.map((fila, i) => <tr key={i}><th>{data.etiquetas.origenes[i]}</th>{fila.map((costo, j) => <td key={j}>c={fmt(costo)}</td>)}</tr>)}</tbody></table></div>
      <p>Oferta balanceada: [{data.balanceo.oferta.map(fmt).join(', ')}] · Demanda balanceada: [{data.balanceo.demanda.map(fmt).join(', ')}]</p>
    </section>}

    {pestana === 'inicial' && <section className="transporte-seccion"><h3>Solución inicial: {inicial.metodo.replaceAll('_', ' ')}</h3>
      <Navegacion indice={paso} cantidad={inicial.pasos.length} cambiar={(valor) => actualizarUI({ paso: valor })} />
      {pasoActual && <article className="transporte-paso"><strong>{pasoActual.descripcion}</strong><p>Celda ({pasoActual.celda[0] + 1}, {pasoActual.celda[1] + 1}) · cantidad {fmt(pasoActual.cantidad)} · elimina: {pasoActual.elimina}</p>
        {'costo' in pasoActual && <p>Costo unitario: {fmt(pasoActual.costo)}{pasoActual.empate ? ` · empate: ${JSON.stringify(pasoActual.empate)}` : ''}</p>}
        {'penalizacion_maxima' in pasoActual && <>{!pasoActual.cierre && <><p>Penalizaciones por fila: {Object.entries(pasoActual.penalizaciones_filas).map(([i, v]) => `F${Number(i) + 1}: ${fmt(v)}`).join(' · ') || '—'}</p><p>Penalizaciones por columna: {Object.entries(pasoActual.penalizaciones_columnas).map(([j, v]) => `C${Number(j) + 1}: ${fmt(v)}`).join(' · ') || '—'}</p><p>Penalización máxima: {fmt(pasoActual.penalizacion_maxima)}{pasoActual.linea ? ` · línea elegida: ${pasoActual.linea.tipo} ${pasoActual.linea.indice + 1}` : ''}</p></>} {pasoActual.cierre && <p>Cierre de la última línea activa; se asigna por menor costo.</p>}</>}
        <p>Oferta restante: [{pasoActual.oferta_restante.map(fmt).join(', ')}] · Demanda restante: [{pasoActual.demanda_restante.map(fmt).join(', ')}]</p></article>}
      <h4>Matriz después del paso {paso + 1}</h4><Matriz asignacion={asignacionPaso} basicas={basicasPaso} costos={data.balanceo.costos} etiquetas={data.etiquetas} ficticio={ficticio} />
      <strong>Costo inicial: {fmt(inicial.costo_total)}</strong>
    </section>}

    {pestana === 'optimizacion' && opt && <section className="transporte-seccion"><h3>Optimización: {opt.metodo.replaceAll('_', ' ')}</h3>
      <Navegacion indice={iteracion} cantidad={opt.iteraciones.length} cambiar={(valor) => actualizarUI({ iteracion: valor })} />
      {itActual && <><p>Iteración {itActual.n} · costo {fmt(itActual.costo_total)}{itActual.es_optima ? ' · solución óptima' : ''}</p>
        {itActual.u && <p>u = [{itActual.u.map(fmt).join(', ')}] · v = [{itActual.v.map(fmt).join(', ')}]</p>}
        {itActual.celda_entrante && <p>Entra ({itActual.celda_entrante[0] + 1}, {itActual.celda_entrante[1] + 1}) · θ = {fmt(itActual.theta)} · sale ({itActual.celda_saliente[0] + 1}, {itActual.celda_saliente[1] + 1}) · siguiente costo {fmt(itActual.costo_siguiente)}</p>}
        <Matriz asignacion={itActual.asignacion} basicas={itActual.basicas} costos={data.balanceo.costos} etiquetas={data.etiquetas} ficticio={ficticio} ciclo={itActual.ciclo ?? []} />
        {itActual.costos_reducidos && <div className="tabla-scroll"><table className="tabla-resultado"><caption>Costos reducidos Δ (solo celdas no básicas)</caption><tbody>{itActual.costos_reducidos.map((fila, i) => <tr key={i}>{fila.map((v, j) => <td key={j}>{v === null ? 'Básica' : fmt(v)}</td>)}</tr>)}</tbody></table></div>}
        {itActual.evaluaciones && <details><summary>Evaluaciones Stepping Stone ({itActual.evaluaciones.length})</summary><div className="tabla-scroll"><table className="tabla-resultado"><thead><tr><th>Celda</th><th>Índice</th><th>Ciclo</th></tr></thead><tbody>{itActual.evaluaciones.map((ev, i) => <tr key={i}><td>({ev.celda[0] + 1}, {ev.celda[1] + 1})</td><td>{fmt(ev.indice)}</td><td>{ev.ciclo.map((c) => `(${c.celda[0] + 1},${c.celda[1] + 1})${c.signo}`).join(' · ')}</td></tr>)}</tbody></table></div></details>}
      </>}
      {opt.soluciones_multiples && <p>Óptimos alternativos en celdas: {opt.celdas_alternativas.map((c) => `(${c[0] + 1}, ${c[1] + 1})`).join(', ')}.</p>}
    </section>}

    {pestana === 'final' && <section className="transporte-seccion"><h3>Solución final</h3><Matriz asignacion={final.asignacion} basicas={final.basicas} costos={data.balanceo.costos} etiquetas={data.etiquetas} ficticio={ficticio} />
      <strong>Costo total: {fmt(final.costo_total)}</strong></section>}
  </div>
}

export default ResultadoTransporte
