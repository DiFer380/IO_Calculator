import { useMemo } from 'react'
import katex from 'katex'
import { aLatex, segmentar } from '../../utils/latex.js'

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
 * Con la prop `latex` se pasa la expresión ya escrita a mano. Con `forzar` se
 * compone la cadena entera aunque no se le vea nada de notación: es para las
 * celdas de una tabla simplex, donde un "0" tiene que verse igual que el −3/2
 * de la fila de al lado.
 */
function Mate({ texto, latex, forzar = false, grande = false, className }) {
  const partes = useMemo(() => {
    if (latex) return [{ mate: true, latex, texto: texto ?? latex }]
    if (!forzar) return segmentar(texto)
    const compuesta = aLatex(texto)
    return compuesta ? [{ mate: true, latex: compuesta, texto }] : segmentar(texto)
  }, [texto, latex, forzar])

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
