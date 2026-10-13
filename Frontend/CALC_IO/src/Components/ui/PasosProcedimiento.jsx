import { Fragment } from 'react'
import Mate from './Mate.jsx'

function validarMatriz(matriz) {
  return Array.isArray(matriz) && matriz.length > 0 &&
    matriz.every((fila) => Array.isArray(fila) && fila.length === matriz[0].length &&
      fila.every((valor) => typeof valor === 'number' && Number.isFinite(valor)))
}

function contenidoConMatrices(texto, clase) {
  if (typeof texto !== 'string') return <Mate className={clase} texto={texto} grande />
  const partes = []
  let inicioTexto = 0
  let indice = 0

  for (let inicio = texto.indexOf('[['); inicio !== -1; inicio = texto.indexOf('[[', indice)) {
    let profundidad = 0
    let fin = -1
    for (let cursor = inicio; cursor < texto.length; cursor += 1) {
      if (texto[cursor] === '[') profundidad += 1
      if (texto[cursor] === ']') profundidad -= 1
      if (profundidad === 0) { fin = cursor + 1; break }
    }
    if (fin === -1) break
    indice = fin
    let matriz
    try { matriz = JSON.parse(texto.slice(inicio, fin)) } catch { continue }
    if (!validarMatriz(matriz)) continue

    let prefijo = texto.slice(inicioTexto, inicio)
    if (prefijo.endsWith('(')) prefijo = prefijo.slice(0, -1)
    if (prefijo) partes.push({ texto: prefijo, matriz: null })
    let finMatriz = fin
    if (texto[finMatriz] === ')') finMatriz += 1
    const exponente = texto.slice(finMatriz).startsWith('⁻¹') ? '^{-1}' : ''
    if (exponente) finMatriz += 2
    partes.push({ texto: texto.slice(inicio, fin), matriz, exponente })
    inicioTexto = finMatriz
  }
  if (partes.length === 0) return <Mate className={clase} texto={texto} grande />
  if (inicioTexto < texto.length) partes.push({ texto: texto.slice(inicioTexto), matriz: null })

  return <span className={clase}>{partes.map((parte, i) => <Fragment key={i}>
    {parte.matriz
      ? <Mate latex={`\\begin{bmatrix}${parte.matriz.map((fila) => fila.join(' & ')).join(' \\\\ ')}\\end{bmatrix}${parte.exponente}`} grande />
      : <Mate texto={parte.texto} grande />}
  </Fragment>)}</span>
}

function PasosProcedimiento({ pasos, mostrarMatrices = false }) {
  if (!pasos || pasos.length === 0) return null

  return (
    <div className="pasos-procedimiento">
      <span className="bloque-titulo">Procedimiento</span>
      <ol className="lista-pasos">
        {pasos.map((paso, index) => (
          <li className="paso-item" key={index}>
            <span className="paso-numero">{index + 1}</span>
            <div className="paso-contenido">
              <span className="paso-titulo">{paso.titulo}</span>
              <Mate className="paso-formula" texto={paso.formula} grande />
              {(paso.lineas || (paso.titulo === 'Tiempo esperado en cada estado transitorio' && paso.sustitucion?.includes(';')
                ? paso.sustitucion.split(';').map((linea) => linea.trim())
                : null))
                ? <div className="paso-sustitucion">{(paso.lineas || paso.sustitucion.split(';').map((linea) => linea.trim())).map((linea, i) => <div key={i}>{mostrarMatrices
                  ? contenidoConMatrices(linea, '')
                  : <Mate texto={linea} grande />}</div>)}</div>
                : paso.sustitucion && (mostrarMatrices
                  ? contenidoConMatrices(paso.sustitucion, 'paso-sustitucion')
                  : <Mate className="paso-sustitucion" texto={paso.sustitucion} grande />)}
              {paso.resultado_lineas
                ? <div className="paso-resultado">{paso.resultado_lineas.map((linea, i) => <div className="paso-matriz-linea" key={i}>{mostrarMatrices
                  ? contenidoConMatrices(linea, '')
                  : <Mate texto={linea} grande />}</div>)}</div>
                : mostrarMatrices
                ? contenidoConMatrices(paso.resultado, 'paso-resultado')
                : <Mate className="paso-resultado" texto={paso.resultado} grande />}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

export default PasosProcedimiento
