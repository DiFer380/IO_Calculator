import { useMemo } from 'react'
import katex from 'katex'
import { segmentar } from '../../utils/latex.js'

// Las mismas fórmulas se repiten en cada fila de cada tabla, así que se guarda
// el HTML ya generado por KaTeX en lugar de recalcularlo en cada render.
const cache = new Map()

function aHtml(latex, grande) {
  const clave = `${grande ? 'D' : 'T'}|${latex}`
  if (cache.has(clave)) return cache.get(clave)
  let html
  try {
    html = katex.renderToString(grande ? `\\displaystyle ${latex}` : latex, {
      throwOnError: true,
      strict: false,
      trust: false,
    })
  } catch {
    html = null
  }
  cache.set(clave, html)
  return html
}

/**
 * Dibuja una expresión del backend con KaTeX.
 *
 * Acepta lo mismo que `segmentar()`: una fórmula ("Lq = λ² / (μ(μ - λ))") o una
 * frase con matemática adentro ("Sobraron 5/2 unidades"). Si KaTeX no logra
 * componer un trozo se muestra el texto original, nunca se pierde el dato.
 *
 * Con la prop `latex` se pasa la expresión ya escrita a mano, para la notación
 * que no se puede deducir del texto (la de Kendall: en "M/M/1" la barra no es
 * una división).
 */
function Mate({ texto, latex, grande = false, className }) {
  const partes = useMemo(
    () => (latex ? [{ mate: true, latex, texto: texto ?? latex }] : segmentar(texto)),
    [texto, latex],
  )

  if (!partes.length) return null

  return (
    <span className={className ? `mate ${className}` : 'mate'}>
      {partes.map((parte, indice) => {
        if (!parte.mate) return <span key={indice}>{parte.texto}</span>
        const html = aHtml(parte.latex, grande)
        if (!html) return <span key={indice}>{parte.texto}</span>
        return (
          <span
            key={indice}
            className="mate-formula"
            // eslint-disable-next-line react/no-danger -- HTML generado por KaTeX con trust:false
            dangerouslySetInnerHTML={{ __html: html }}
          />
        )
      })}
    </span>
  )
}

export default Mate
