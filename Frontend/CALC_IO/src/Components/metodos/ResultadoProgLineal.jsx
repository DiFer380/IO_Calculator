import { EstadoVacio } from '../ui/Formulario.jsx'
import Mate from '../ui/Mate.jsx'
import GraficoPL from '../proglineal/GraficoPL.jsx'
import IteracionPL from '../proglineal/IteracionPL.jsx'
import TablaSimplex from '../proglineal/TablaSimplex.jsx'

const CLASE_ESTADO = {
  optimo: 'estado-ok',
  no_acotado: 'estado-alerta',
  infactible: 'estado-alerta',
  ciclado: 'estado-alerta',
}

function Seccion({ titulo, descripcion, children, abierta = true }) {
  return (
    <details className="seccion-pl" open={abierta}>
      <summary className="seccion-pl-titulo">{titulo}</summary>
      {descripcion && <p className="seccion-pl-descripcion"><Mate texto={descripcion} /></p>}
      {children}
    </details>
  )
}

function BloqueModelo({ modelo, normalizacion }) {
  return (
    <>
      <div className="modelo-pl">
        <p className="modelo-pl-linea">
          <span>f.o.</span><Mate className="expresion" texto={modelo.objetivo} grande />
        </p>
        {modelo.restricciones.map((r, i) => (
          <p className="modelo-pl-linea" key={i}>
            <span>{i === 0 ? 'S.a.' : ''}</span><Mate className="expresion" texto={r} grande />
          </p>
        ))}
        <p className="modelo-pl-linea">
          <span></span><Mate className="expresion" texto={modelo.no_negatividad} grande />
        </p>
      </div>
      {normalizacion.length > 0 && (
        <div className="aviso-pl">
          <strong>Lados derechos negativos corregidos:</strong>
          <ul>
            {normalizacion.map((n) => (
              <li key={n.restriccion}>
                Restricción {n.restriccion}: <Mate className="expresion" texto={n.antes} /> →{' '}
                <Mate className="expresion" texto={n.despues} />. {n.motivo}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}

function BloqueEstandar({ estandar }) {
  return (
    <>
      <p className="seccion-pl-descripcion"><Mate texto={estandar.explicacion} /></p>
      <div className="tabla-scroll">
        <table className="tabla-resultado">
          <thead>
            <tr><th>#</th><th>Restricción</th><th>Se agrega</th><th>Ecuación resultante</th><th>Básica inicial</th></tr>
          </thead>
          <tbody>
            {estandar.restricciones.map((r) => (
              <tr key={r.numero}>
                <td>{r.numero}</td>
                <td><Mate texto={r.original} /></td>
                <td className="celda-nota">
                  {r.agregadas.map((a, i) => (
                    <span key={a.variable}>
                      {i > 0 && ', '}
                      <Mate texto={`${a.signo} ${a.variable}`} /> ({a.tipo_texto})
                    </span>
                  ))}
                </td>
                <td><Mate texto={r.ecuacion} /></td>
                <td><Mate texto={r.basica_inicial} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="seccion-pl-pie">
        Variables del problema:{' '}
        {estandar.columnas.map((c, i) => (
          <span key={c.variable}>
            {i > 0 && ' · '}
            <Mate texto={c.variable} /> ({c.tipo_texto})
          </span>
        ))}
      </p>
    </>
  )
}

function BloqueGrafico({ grafico }) {
  return (
    <>
      <GraficoPL grafico={grafico} />

      <span className="bloque-titulo">Paso 1 — Rectas y semiplanos</span>
      <div className="tabla-scroll">
        <table className="tabla-resultado">
          <thead>
            <tr>
              <th>#</th><th>Restricción</th><th>Recta</th>
              <th>Corte eje <Mate texto={grafico.variables[0]} /></th>
              <th>Corte eje <Mate texto={grafico.variables[1]} /></th>
              <th>Semiplano</th>
            </tr>
          </thead>
          <tbody>
            {grafico.restricciones.map((r) => (
              <tr key={r.id}>
                <td><Mate texto={r.id} /></td>
                <td><Mate texto={r.etiqueta} /></td>
                <td><Mate texto={r.ecuacion_recta} /></td>
                <td>{r.corte_eje_x ? <Mate texto={r.corte_eje_x.texto} /> : '—'}</td>
                <td>{r.corte_eje_y ? <Mate texto={r.corte_eje_y.texto} /> : '—'}</td>
                <td className="celda-nota"><Mate texto={r.prueba_origen.explicacion} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <span className="bloque-titulo">Paso 2 — Puntos de intersección y su factibilidad</span>
      <div className="tabla-scroll">
        <table className="tabla-resultado">
          <thead>
            <tr><th>Punto</th><th>Se obtiene de</th><th>¿Factible?</th><th>Por qué</th></tr>
          </thead>
          <tbody>
            {grafico.candidatos.map((c) => (
              <tr key={`${c.x}|${c.y}`} className={c.factible ? 'fila-factible' : 'fila-descartada'}>
                <td><Mate texto={c.punto} /></td>
                <td className="celda-nota"><Mate texto={c.origen} /></td>
                <td>{c.factible ? 'Sí' : 'No'}</td>
                <td className="celda-nota">
                  {c.factible
                    ? 'Cumple todas las restricciones y la no negatividad.'
                    : c.fallas.map((falla, i) => (
                      <span key={i}>{i > 0 && ' · '}<Mate texto={falla} /></span>
                    ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {grafico.vertices.length > 0 && (
        <>
          <span className="bloque-titulo">Paso 3 — Evaluación de Z en cada vértice</span>
          <div className="tabla-scroll">
            <table className="tabla-resultado">
              <thead>
                <tr><th>Vértice</th><th>Sustitución</th><th><Mate texto="Z" /></th></tr>
              </thead>
              <tbody>
                {grafico.vertices.map((v) => (
                  <tr key={v.punto} className={v.optimo ? 'fila-optima' : undefined}>
                    <td><Mate texto={v.punto} /></td>
                    <td><Mate texto={v.sustitucion} /></td>
                    <td><strong><Mate texto={v.z} /></strong>{v.optimo ? ' ← óptimo' : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {grafico.direccion_no_acotada && (
        <div className="aviso-pl aviso-pl--alerta">
          <strong>Región no acotada.</strong> <Mate texto={grafico.direccion_no_acotada.explicacion} />
        </div>
      )}
      <p className="seccion-pl-conclusion"><Mate texto={grafico.conclusion} /></p>
    </>
  )
}

function BloqueFase({ fase }) {
  return (
    <div className="fase-pl">
      <h4 className="fase-pl-titulo">{fase.nombre}</h4>
      <p className="seccion-pl-descripcion"><Mate texto={fase.descripcion} /></p>

      {fase.transicion && (
        <div className="aviso-pl">
          <strong>Paso a la Fase 2:</strong> se eliminan las columnas{' '}
          {fase.transicion.columnas_eliminadas.map((columna, i) => (
            <span key={columna}>{i > 0 && ', '}<Mate texto={columna} /></span>
          ))}.
          {fase.transicion.notas.map((n, i) => <div key={i}><Mate texto={n} /></div>)}
          {fase.transicion.operaciones.length > 0 && (
            <ul className="lista-operaciones">
              {fase.transicion.operaciones.map((op, i) => (
                <li key={i}><Mate className="expresion" texto={op} /></li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="fila-objetivo-pl">
        <p>
          <span>Función objetivo:</span>{' '}
          <Mate className="expresion" texto={fase.fila_objetivo.original} grande />
        </p>
        <p>
          <span>Despejada e igualada a cero:</span>{' '}
          <Mate className="expresion" texto={fase.fila_objetivo.despejada} grande />
        </p>
        <p className="seccion-pl-pie"><Mate texto={fase.fila_objetivo.explicacion} /></p>
      </div>

      {fase.tabla_sin_canonizar && (
        <TablaSimplex
          tabla={fase.tabla_sin_canonizar}
          titulo="Tabla inicial (antes de canonizar)"
        />
      )}

      {fase.canonizacion.necesaria ? (
        <div className="iteracion-paso">
          <span className="iteracion-paso-titulo">Canonización de la fila objetivo</span>
          <p><Mate texto={fase.canonizacion.explicacion} /></p>
          <ul className="lista-operaciones">
            {fase.canonizacion.operaciones.map((op, i) => (
              <li key={i}><Mate className="expresion" texto={op} /></li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="seccion-pl-pie"><Mate texto={fase.canonizacion.explicacion} /></p>
      )}

      <TablaSimplex tabla={fase.tabla_inicial} titulo="Tabla de arranque" nota={fase.nota_comparacion} />

      {fase.iteraciones.map((it) => <IteracionPL key={it.numero} iteracion={it} />)}

      <TablaSimplex tabla={fase.tabla_final} titulo="Tabla final de esta fase" />

      {fase.r0 !== undefined && (
        <p className={`seccion-pl-conclusion ${fase.factible ? '' : 'seccion-pl-conclusion--alerta'}`}>
          <Mate texto={`r₀ = ${fase.r0}`} />. <Mate texto={fase.conclusion} />
        </p>
      )}
    </div>
  )
}

function ResultadoProgLineal({ data }) {
  if (!data) {
    return <EstadoVacio texto="Define la función objetivo y las restricciones, elige el método y presiona Calcular." />
  }

  const { solucion, seleccion, modelo, normalizacion, forma_estandar: estandar, grafico, fases, comprobacion, resumen } = data

  return (
    <div className="panel-resultado panel-pl">
      <div className={`banda-estado ${CLASE_ESTADO[data.estado] ?? ''}`}>
        <strong><Mate texto={solucion.estado_texto} /></strong>
        <span>{data.metodo_nombre}</span>
      </div>

      <div className="tarjetas-resumen">
        {resumen.filter((f) => !f.secundario).map((fila) => (
          <div className={`tarjeta ${fila.destacado ? 'tarjeta--destacada' : ''}`} key={fila.etiqueta}>
            <span className="tarjeta-label"><Mate texto={fila.etiqueta} /></span>
            <Mate
              className={`tarjeta-valor ${typeof fila.valor === 'string' && fila.valor.length > 12 ? 'tarjeta-valor--texto' : ''}`}
              texto={fila.valor}
            />
            {fila.decimal !== undefined && String(fila.decimal) !== fila.valor && (
              <span className="tarjeta-decimal"><Mate texto={`≈ ${fila.decimal}`} /></span>
            )}
          </div>
        ))}
      </div>

      {solucion.estado === 'optimo' && (
        <p className="seccion-pl-conclusion"><Mate texto={solucion.interpretacion} /></p>
      )}
      {data.notas?.map((nota, i) => (
        <div className="aviso-pl aviso-pl--alerta" key={i}><Mate texto={nota} /></div>
      ))}

      <Seccion
        titulo={`Método utilizado — ${data.metodo_nombre}`}
        descripcion={data.cuando_se_usa}
        abierta={false}
      >
        <p className="seccion-pl-descripcion"><Mate texto={seleccion.explicacion} /></p>
        <div className="tabla-scroll">
          <table className="tabla-resultado">
            <thead><tr><th>Método</th><th>¿Aplica?</th><th>Motivo</th></tr></thead>
            <tbody>
              {seleccion.metodos.map((m) => (
                <tr key={m.clave} className={m.clave === seleccion.usado ? 'fila-optima' : undefined}>
                  <td>{m.nombre}{m.clave === seleccion.usado ? ' ←' : ''}</td>
                  <td>{m.aplica ? 'Sí' : 'No'}</td>
                  <td className="celda-nota"><Mate texto={m.motivo} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Seccion>

      <Seccion titulo="1. Planteamiento del modelo">
        <BloqueModelo modelo={modelo} normalizacion={normalizacion} />
      </Seccion>

      <Seccion titulo="2. Conversión a forma estándar">
        <BloqueEstandar estandar={estandar} />
      </Seccion>

      {grafico && (
        <Seccion titulo="3. Resolución gráfica">
          <BloqueGrafico grafico={grafico} />
        </Seccion>
      )}

      {fases.length > 0 && (
        <Seccion titulo="3. Procedimiento paso a paso">
          {fases.map((fase) => <BloqueFase key={fase.nombre} fase={fase} />)}
          <p className="seccion-pl-conclusion"><Mate texto={data.conclusion} /></p>
        </Seccion>
      )}

      {solucion.estado === 'optimo' && (
        <Seccion titulo="4. Solución final">
          <div className="tabla-scroll">
            <table className="tabla-resultado">
              <thead><tr><th>Variable</th><th>Tipo</th><th>Valor</th><th>Interpretación</th></tr></thead>
              <tbody>
                {solucion.variables.map((v) => (
                  <tr key={v.variable}>
                    <td><strong><Mate texto={v.variable} /></strong></td>
                    <td>decisión</td>
                    <td><Mate texto={v.valor} /></td>
                    <td className="celda-nota">{v.basica ? 'Variable básica' : 'No básica → vale 0'}</td>
                  </tr>
                ))}
                {solucion.auxiliares.map((a) => (
                  <tr key={a.variable}>
                    <td><Mate texto={a.variable} /></td>
                    <td>{a.tipo_texto}</td>
                    <td><Mate texto={a.valor} /></td>
                    <td className="celda-nota"><Mate texto={a.interpretacion} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Seccion>
      )}

      {comprobacion && (
        <Seccion titulo="5. Comprobación en el modelo original">
          <div className="tabla-scroll">
            <table className="tabla-resultado">
              <thead><tr><th>Qué se verifica</th><th>Sustitución</th><th>Resultado</th><th></th></tr></thead>
              <tbody>
                {comprobacion.filas.map((f, i) => (
                  <tr key={i} className={f.cumple ? undefined : 'fila-descartada'}>
                    <td><Mate texto={f.descripcion} /></td>
                    <td><Mate texto={f.sustitucion} /></td>
                    <td><Mate texto={f.resultado} /></td>
                    <td>{f.cumple ? '✓' : '✗'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={`seccion-pl-conclusion ${comprobacion.todo_correcto ? '' : 'seccion-pl-conclusion--alerta'}`}>
            {comprobacion.todo_correcto
              ? 'La solución cumple la función objetivo y todas las restricciones originales.'
              : 'Hay verificaciones que no se cumplen; revisa el planteamiento.'}
          </p>
        </Seccion>
      )}
    </div>
  )
}

export default ResultadoProgLineal
