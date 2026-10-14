/**
 * Traductor de las expresiones matemáticas que el backend manda como texto
 * plano ("Lq = λ² / (μ(μ - λ))", "F(Z) ← F(Z) − 3·F(A1)", "50X1 + 80X2 ≤ 12")
 * al LaTeX que dibuja KaTeX, para no seguir mostrando notación en ASCII.
 *
 * `segmentar()` parte la cadena en trozos de prosa y trozos de matemática, así
 * que la misma función sirve para una fórmula pura y para una frase con
 * símbolos sueltos ("Hay restricciones ≥ o =, así que ..."). Cada trozo
 * matemático se analiza con un parser descendente recursivo:
 *
 *     expresión → relación → suma → producto → potencia → átomo
 *
 * No se busca cubrir LaTeX entero, solo lo que realmente produce el backend:
 * fracciones, potencias, sumatorias, factoriales, subíndices y delimitadores.
 */

const MACRON = '\u0304'

const GRIEGAS = {
  'α': '\\alpha', 'β': '\\beta', 'γ': '\\gamma', 'δ': '\\delta', 'ε': '\\varepsilon',
  'ζ': '\\zeta', 'η': '\\eta', 'θ': '\\theta', 'κ': '\\kappa', 'λ': '\\lambda',
  'μ': '\\mu', 'ν': '\\nu', 'ξ': '\\xi', 'π': '\\pi', 'ρ': '\\rho',
  'σ': '\\sigma', 'τ': '\\tau', 'φ': '\\varphi', 'χ': '\\chi', 'ψ': '\\psi',
  'ω': '\\omega', 'Γ': '\\Gamma', 'Δ': '\\Delta', 'Θ': '\\Theta', 'Λ': '\\Lambda',
  'Ξ': '\\Xi', 'Π': '\\Pi', 'Φ': '\\Phi', 'Ψ': '\\Psi', 'Ω': '\\Omega',
}

const RELACIONES = {
  '=': '=', '<': '\\lt', '>': '\\gt', '≤': '\\le', '≥': '\\ge', '≠': '\\neq',
  '≈': '\\approx', '≡': '\\equiv', '→': '\\rightarrow', '←': '\\leftarrow',
  '↔': '\\leftrightarrow', '⇄': '\\rightleftarrows', '⇒': '\\Rightarrow',
  '∈': '\\in', '∉': '\\notin',
}

const ADITIVOS = { '+': '+', '-': '-', '−': '-', '–': '-', '±': '\\pm', '∓': '\\mp' }

const MULTIPLICATIVOS = {
  '·': '\\cdot', '*': '\\cdot', '×': '\\times', '∩': '\\cap', '∪': '\\cup',
}

const SUPERINDICES = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7',
  '⁸': '8', '⁹': '9', 'ⁿ': 'n', 'ⁱ': 'i', '⁺': '+', '⁻': '-', '⁽': '(', '⁾': ')',
  'ˢ': 's',
}

const SUBINDICES = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7',
  '₈': '8', '₉': '9', 'ₙ': 'n', 'ₖ': 'k', 'ᵢ': 'i', 'ⱼ': 'j', 'ₛ': 's', 'ₐ': 'a',
  'ₑ': 'e', 'ₒ': 'o', 'ₓ': 'x', 'ₚ': 'p', 'ₜ': 't', '₊': '+', '₋': '-',
}

const SIMBOLOS_SUELTOS = { '∞': '\\infty', '∅': '\\emptyset', '∂': '\\partial', '∫': '\\int' }

// Palabras del español que, escritas con mayúscula inicial, se confundirían con
// una variable de dos letras (Se → S_e). Siempre se tratan como texto.
const PALABRAS_CORTAS = new Set([
  'se', 'el', 'la', 'en', 'de', 'un', 'no', 'ni', 'si', 'lo', 'al', 'es', 'ya',
  'su', 'mi', 'tu', 'le', 'me', 'te', 'he', 'ha', 'va', 'yo', 'os', 'da', 've',
])

// Cuántas palabras seguidas convierten un paréntesis en un comentario en prosa
// ("(el elemento pivote ya vale 1)") en vez de en parte de la fórmula
// ("(no negatividad)").
const MAX_PALABRAS_EN_FORMULA = 4

function escaparTexto(bruto) {
  return bruto.replace(/[\\{}$&#%_^~]/g, (c) => `\\${c}`)
}

function esIdentificadorMatematico(base) {
  if (PALABRAS_CORTAS.has(base.toLowerCase())) return false
  if (base.length === 1) return true
  if (/^[A-Z][A-Za-z]$/.test(base)) return true   // Lq, Wq, Pn, Cs, PN
  if (/^[A-Z]{2,3}$/.test(base)) return true      // CTS, CTQ, CTT
  if (/^[A-Z](max|min)$/.test(base)) return true
  return false
}

function latexDeIdentificador(base, indice) {
  // "MA1" es la M de la Gran M multiplicando a la artificial A1.
  if (indice && /^M[A-Z]$/.test(base)) return `M ${base[1]}_{${indice}}`
  let cuerpo
  if (base.length === 1) cuerpo = base
  else if (/^[A-Z](max|min)$/.test(base)) cuerpo = `${base[0]}_{\\${base.slice(1)}}`
  else if (indice) cuerpo = `\\mathrm{${base}}`
  else if (/^[A-Z][A-Za-z]$/.test(base)) cuerpo = `${base[0]}_{${base[1]}}`
  else cuerpo = `\\mathrm{${base}}`
  return indice ? `${cuerpo}_{${indice}}` : cuerpo
}

// --------------------------------------------------------------------------
// Tokenizado
// --------------------------------------------------------------------------

function tokenizar(texto) {
  const tokens = []
  let i = 0
  let profundidad = 0

  const anterior = () => tokens[tokens.length - 1]

  while (i < texto.length) {
    const c = texto[i]

    if (/\s/.test(c)) { i++; continue }

    const ini = i
    const empujar = (token) => {
      tokens.push({
        ...token,
        ini,
        fin: i,
        profundidad,
        espacioAntes: ini > 0 && /\s/.test(texto[ini - 1]),
        espacioDespues: /\s/.test(texto[i] ?? ''),
      })
    }

    // Rango "0..S-1"
    if (c === '.' && texto[i + 1] === '.') {
      i += 2
      empujar({ tipo: 'ldots', latex: '\\ldots' })
      continue
    }
    if (c === '…') { i++; empujar({ tipo: 'ldots', latex: '\\ldots' }); continue }

    if (/[0-9]/.test(c)) {
      while (i < texto.length && /[0-9]/.test(texto[i])) i++
      if (texto[i] === '.' && /[0-9]/.test(texto[i + 1] ?? '')) {
        i++
        while (i < texto.length && /[0-9]/.test(texto[i])) i++
      }
      empujar({ tipo: 'numero', latex: texto.slice(ini, i) })
      continue
    }

    if (SUPERINDICES[c]) {
      let contenido = ''
      while (i < texto.length && SUPERINDICES[texto[i]]) { contenido += SUPERINDICES[texto[i]]; i++ }
      empujar({ tipo: 'sup', latex: contenido })
      continue
    }

    if (SUBINDICES[c]) {
      let contenido = ''
      while (i < texto.length && SUBINDICES[texto[i]]) { contenido += SUBINDICES[texto[i]]; i++ }
      empujar({ tipo: 'sub', latex: contenido })
      continue
    }

    if (GRIEGAS[c] || SIMBOLOS_SUELTOS[c]) {
      i++
      let latex = GRIEGAS[c] ?? SIMBOLOS_SUELTOS[c]
      if (texto[i] === MACRON) { latex = `\\bar{${latex}}`; i++ }
      empujar({ tipo: 'id', latex })
      continue
    }

    if (c === '√') { i++; empujar({ tipo: 'raiz' }); continue }

    if (c === '*' && ['id', 'sub', 'sup'].includes(anterior()?.tipo) && anterior().fin === i) {
      i++
      empujar({ tipo: 'sup', latex: '*' })
      continue
    }

    if (c === 'Σ' || c === '∑') { i++; empujar({ tipo: 'suma', latex: '\\sum' }); continue }

    if (/[\p{L}]/u.test(c)) {
      let j = i
      // Se corta en cualquier símbolo aunque sea una letra: ni las griegas
      // (Sμ son dos factores) ni los modificadores de índice (Eₖ) forman parte
      // del nombre.
      while (j < texto.length && /[\p{L}\u0304]/u.test(texto[j])
             && !SUPERINDICES[texto[j]] && !SUBINDICES[texto[j]]
             && !GRIEGAS[texto[j]] && !SIMBOLOS_SUELTOS[texto[j]]
             && texto[j] !== 'Σ' && texto[j] !== '∑') j++
      const letras = texto.slice(i, j)
      i = j
      // Dígitos o subíndices pegados al nombre: X1, x₁, r₀, Eₖ
      let indice = ''
      while (i < texto.length && (/[0-9]/.test(texto[i]) || SUBINDICES[texto[i]])) {
        indice += SUBINDICES[texto[i]] ?? texto[i]
        i++
      }
      const conMacron = letras.includes(MACRON)
      const base = letras.replaceAll(MACRON, '')
      if (!indice && !conMacron && !esIdentificadorMatematico(base)) {
        empujar({ tipo: 'palabra', crudo: base })
      } else {
        let latex = latexDeIdentificador(base, indice)
        if (conMacron) latex = `\\overline{${latex}}`
        empujar({ tipo: 'id', latex })
      }
      continue
    }

    if (c === '(') { i++; empujar({ tipo: 'abre', latex: '\\left(', cierre: '\\right)' }); profundidad++; continue }
    if (c === '[') { i++; empujar({ tipo: 'abre', latex: '\\left[', cierre: '\\right]' }); profundidad++; continue }
    if (c === ')' || c === ']') {
      profundidad = Math.max(0, profundidad - 1)
      i++
      empujar({ tipo: 'cierra', latex: c === ')' ? '\\right)' : '\\right]' })
      continue
    }
    if (c === '{') { i++; empujar({ tipo: 'llave', latex: '\\{' }); continue }
    if (c === '}') { i++; empujar({ tipo: 'cierrallave', latex: '\\}' }); continue }

    if (c === '^') { i++; empujar({ tipo: 'circunflejo' }); continue }
    if (c === '_') { i++; empujar({ tipo: 'guionbajo' }); continue }

    if (c === '/') { i++; empujar({ tipo: 'div' }); continue }
    if (c === '÷') { i++; empujar({ tipo: 'entre' }); continue }
    if (MULTIPLICATIVOS[c]) { i++; empujar({ tipo: 'mult', latex: MULTIPLICATIVOS[c] }); continue }
    if (ADITIVOS[c]) { i++; empujar({ tipo: 'adit', latex: ADITIVOS[c] }); continue }
    if (RELACIONES[c]) { i++; empujar({ tipo: 'rel', latex: RELACIONES[c] }); continue }

    if (c === '!') {
      // Factorial solo si va pegado a lo que factoriza: "n!", "(N-n)!"
      const prev = anterior()
      const pegado = prev && prev.fin === i && ['numero', 'id', 'cierra', 'sup'].includes(prev.tipo)
      i++
      if (pegado) empujar({ tipo: 'factorial' })
      else empujar({ tipo: 'punt', crudo: '!' })
      continue
    }

    if (c === ',' || c === ';') { i++; empujar({ tipo: 'coma', latex: c }); continue }
    if (c === '%') { i++; empujar({ tipo: 'porcentaje', latex: '\\%' }); continue }

    i++
    empujar({ tipo: 'punt', crudo: c })
  }

  return fusionarPalabras(tokens, texto)
}

// "no negatividad" son dos tokens seguidos: se unen para que dentro de una
// fórmula salgan como un solo \text y no pegados ("nonegatividad").
function fusionarPalabras(tokens, texto) {
  const salida = []
  for (const token of tokens) {
    const previo = salida[salida.length - 1]
    if (token.tipo === 'palabra' && previo?.tipo === 'palabra' && !/\S/.test(texto.slice(previo.fin, token.ini))) {
      previo.crudo = texto.slice(previo.ini, token.fin)
      previo.fin = token.fin
      previo.espacioDespues = token.espacioDespues
    } else {
      salida.push(token)
    }
  }
  for (const token of salida) {
    if (token.tipo !== 'palabra') continue
    const relleno = (token.espacioAntes ? ' ' : '') + escaparTexto(token.crudo) + (token.espacioDespues ? ' ' : '')
    token.latex = `\\text{${relleno}}`
  }
  return salida
}

// --------------------------------------------------------------------------
// Parser
// --------------------------------------------------------------------------

const INICIOS_DE_ATOMO = new Set(['numero', 'id', 'palabra', 'suma', 'raiz', 'abre', 'llave', 'ldots', 'porcentaje'])

function analizar(tokens) {
  let pos = 0
  const actual = () => tokens[pos]
  const tipo = () => tokens[pos]?.tipo

  function esInicioDeAtomo(token) {
    return Boolean(token) && INICIOS_DE_ATOMO.has(token.tipo)
  }

  function grupoIndice() {
    const token = actual()
    if (!token) return ''
    if (token.tipo === 'llave') {
      pos++
      const dentro = expresion()
      if (tipo() === 'cierrallave') pos++
      return dentro
    }
    if (token.tipo === 'abre') {
      pos++
      const dentro = expresion()
      if (tipo() === 'cierra') pos++
      return dentro
    }
    if (token.tipo === 'adit') { pos++; return token.latex + grupoIndice() }
    if (token.tipo === 'numero' || token.tipo === 'id') { pos++; return token.latex }
    return atomo().tex
  }

  function indices() {
    let salida = ''
    for (;;) {
      const token = actual()
      if (!token) break
      if (token.tipo === 'factorial') { pos++; salida += '!' }
      else if (token.tipo === 'sup') { pos++; salida += `^{${token.latex}}` }
      else if (token.tipo === 'sub') { pos++; salida += `_{${token.latex}}` }
      else if (token.tipo === 'circunflejo') { pos++; salida += `^{${grupoIndice()}}` }
      else if (token.tipo === 'guionbajo') { pos++; salida += `_{${grupoIndice()}}` }
      else break
    }
    return salida
  }

  // Cada átomo devuelve { tex, interior }: `interior` es el contenido sin los
  // paréntesis, y solo viene cuando el átomo es exactamente un grupo. Sirve
  // para escribir \frac{a}{b} en vez de \frac{(a)}{(b)}.
  function atomo() {
    const token = actual()
    if (!token) return { tex: '', interior: null }
    switch (token.tipo) {
      case 'numero':
      case 'id':
      case 'palabra':
      case 'ldots':
      case 'porcentaje':
        pos++
        return { tex: token.latex, interior: null }
      case 'suma': {
        pos++
        let tex = '\\sum' + indices()
        if (esInicioDeAtomo(actual())) tex += ' ' + producto().tex
        return { tex, interior: null }
      }
      case 'raiz': {
        pos++
        const radicando = potencia()
        return { tex: `\\sqrt{${radicando.interior ?? radicando.tex}}`, interior: null }
      }
      case 'abre': {
        pos++
        const dentro = expresion()
        let cierre = token.cierre
        if (tipo() === 'cierra') { cierre = actual().latex; pos++ }
        return { tex: `${token.latex}${dentro}${cierre}`, interior: dentro }
      }
      case 'llave': {
        pos++
        const dentro = expresion()
        if (tipo() === 'cierrallave') pos++
        return { tex: `\\{${dentro}\\}`, interior: dentro }
      }
      default:
        pos++
        return { tex: token.latex ?? escaparTexto(token.crudo ?? ''), interior: null }
    }
  }

  function potencia() {
    const base = atomo()
    const sufijo = indices()
    if (!sufijo) return base
    return { tex: base.tex + sufijo, interior: null }
  }

  function producto() {
    const primero = potencia()
    let tex = primero.tex
    let interior = primero.interior
    for (;;) {
      const token = actual()
      if (!token) break
      if (token.tipo === 'mult') {
        pos++
        tex += ` ${token.latex} ${potencia().tex}`
        interior = null
      } else if (token.tipo === 'entre') {
        pos++
        return { tex: `${tex} \\div ${producto().tex}`, interior: null }
      } else if (token.tipo === 'div') {
        pos++
        const divisor = potencia()
        tex = `\\frac{${interior ?? tex}}{${divisor.interior ?? divisor.tex}}`
        interior = null
      } else if (esInicioDeAtomo(token)) {
        tex += ` ${potencia().tex}`
        interior = null
      } else break
    }
    return { tex, interior }
  }

  function suma() {
    let salida = ''
    if (tipo() === 'adit') { salida += actual().latex; pos++ }
    salida += producto().tex
    for (;;) {
      if (tipo() !== 'adit') break
      const token = actual()
      pos++
      salida += ` ${token.latex} ${producto().tex}`
    }
    return salida
  }

  function relacion() {
    let salida = suma()
    for (;;) {
      if (tipo() !== 'rel') break
      const token = actual()
      pos++
      salida += ` ${token.latex} ${suma()}`
    }
    return salida
  }

  function expresion() {
    let salida = relacion()
    for (;;) {
      if (tipo() !== 'coma') break
      pos++
      salida += `, ${relacion()}`
    }
    return salida
  }

  let latex = ''
  while (pos < tokens.length) {
    const antes = pos
    latex += expresion()
    if (pos === antes) {
      const token = tokens[pos]
      latex += token.latex ?? escaparTexto(token.crudo ?? '')
      pos++
    }
  }
  return latex.trim()
}

// --------------------------------------------------------------------------
// Segmentación prosa / matemática
// --------------------------------------------------------------------------

// Marca cada paréntesis como "parte de la fórmula" o "comentario en prosa"
// según cuántas palabras lleve dentro, y devuelve para cada token el grupo que
// lo contiene.
function analizarGrupos(tokens) {
  const grupos = []
  const pila = []
  const grupoDe = new Array(tokens.length).fill(-1)

  tokens.forEach((token, indice) => {
    if (token.tipo === 'cierra' && pila.length) {
      const grupo = pila.pop()
      grupoDe[indice] = grupo
      return
    }
    grupoDe[indice] = pila.length ? pila[pila.length - 1] : -1
    if (token.tipo === 'abre') {
      grupos.push({ palabras: 0 })
      pila.push(grupos.length - 1)
      grupoDe[indice] = grupos.length - 1
    } else if (token.tipo === 'palabra') {
      for (const abierto of pila) {
        grupos[abierto].palabras += token.crudo.trim().split(/\s+/).length
      }
    }
  })

  return {
    esProsa: (indice) => {
      const grupo = grupoDe[indice]
      return grupo >= 0 && grupos[grupo].palabras > MAX_PALABRAS_EN_FORMULA
    },
  }
}

const OPERADORES_SUELTOS = new Set(['rel', 'adit', 'mult', 'div', 'coma'])

// Letras que en español son palabra ("y", "o", "a") y no una variable.
const CONECTORES = new Set(['a', 'e', 'o', 'u', 'y'])

function clasificar(tokens) {
  const { esProsa } = analizarGrupos(tokens)
  const marcas = tokens.map((token, indice) => {
    switch (token.tipo) {
      case 'punt':
        return false
      case 'palabra':
        return token.profundidad > 0 && !esProsa(indice)
      case 'coma':
        return !esProsa(indice)
      case 'abre':
      case 'cierra':
        return !esProsa(indice)
      default:
        return true
    }
  })

  // Un operador (y una letra suelta que en español es palabra) solo es
  // matemática si tiene matemática de los dos lados: así el "=" de
  // "Razón = R ÷ coeficiente", la coma de "12, se cumple" o la "y" de
  // "la Gran M y las Dos Fases" se quedan en la frase en vez de arrastrar
  // media oración a KaTeX.
  for (let vuelta = 0; vuelta < tokens.length; vuelta++) {
    let cambio = false
    tokens.forEach((token, indice) => {
      if (!marcas[indice]) return
      const conector = token.tipo === 'id' && CONECTORES.has(token.latex)
      if (!conector && !OPERADORES_SUELTOS.has(token.tipo)) return
      const izquierda = indice > 0 ? marcas[indice - 1] : null
      const derecha = indice < tokens.length - 1 ? marcas[indice + 1] : null
      const apoyada = conector
        ? izquierda === true && derecha === true
        : (izquierda ?? derecha) === true && (derecha ?? izquierda) === true
      if (!apoyada) { marcas[indice] = false; cambio = true }
    })
    if (!cambio) break
  }

  return marcas
}

// Lo que convierte a una tanda en notación: un nombre de variable, un símbolo
// o una operación. Un número pelado no cuenta —"Sobraron 1 unidades",
// "Restricción 1", "(60, 30)"— porque es un dato, no una fórmula, y componerlo
// con KaTeX solo lo saca de la tipografía de su párrafo.
const SENALES_DE_NOTACION = [
  'id', 'suma', 'raiz', 'rel', 'adit', 'mult', 'div', 'entre', 'sup', 'sub', 'ldots',
]

function vaciaDeMatematica(tokens) {
  if (tokens.length === 1) {
    const unico = tokens[0]
    if (unico.tipo === 'palabra') return true
    if (unico.tipo === 'id' && CONECTORES.has(unico.latex)) return true
  }
  return !tokens.some((t) => SENALES_DE_NOTACION.includes(t.tipo))
}

/**
 * Parte `texto` en trozos consecutivos:
 *   { mate: false, texto }  → se pinta tal cual
 *   { mate: true, latex }   → se pinta con KaTeX
 */
export function segmentar(texto) {
  if (texto === null || texto === undefined) return []
  const cadena = String(texto)
  if (!cadena.trim()) return cadena ? [{ mate: false, texto: cadena }] : []

  let tokens
  let marcas
  try {
    tokens = tokenizar(cadena)
    marcas = clasificar(tokens)
  } catch {
    return [{ mate: false, texto: cadena }]
  }
  if (!tokens.length) return [{ mate: false, texto: cadena }]

  // Tandas de tokens del mismo tipo (matemática / prosa)
  const tandas = []
  tokens.forEach((token, indice) => {
    const ultima = tandas[tandas.length - 1]
    const previo = tokens[indice - 1]
    const separados = previo
      && token.profundidad === 0 && previo.profundidad === 0
      && /\s\s/.test(cadena.slice(previo.fin, token.ini))
    if (ultima && ultima.mate === marcas[indice] && !(marcas[indice] && separados)) {
      ultima.tokens.push(token)
    } else {
      tandas.push({ mate: marcas[indice], tokens: [token] })
    }
  })

  for (const tanda of tandas) {
    if (tanda.mate && vaciaDeMatematica(tanda.tokens)) tanda.mate = false
  }

  const segmentos = []
  let cursor = 0
  const agregarTexto = (valor) => {
    if (!valor) return
    const ultimo = segmentos[segmentos.length - 1]
    if (ultimo && !ultimo.mate) ultimo.texto += valor
    else segmentos.push({ mate: false, texto: valor })
  }

  for (const tanda of tandas) {
    const inicio = tanda.tokens[0].ini
    const fin = tanda.tokens[tanda.tokens.length - 1].fin
    agregarTexto(cadena.slice(cursor, inicio))
    if (tanda.mate) {
      let latex = ''
      try {
        latex = analizar(tanda.tokens)
      } catch {
        latex = ''
      }
      if (latex) segmentos.push({ mate: true, latex, texto: cadena.slice(inicio, fin) })
      else agregarTexto(cadena.slice(inicio, fin))
    } else {
      agregarTexto(cadena.slice(inicio, fin))
    }
    cursor = fin
  }
  agregarTexto(cadena.slice(cursor))

  return segmentos
}

/** Traduce toda la cadena a LaTeX, sin separar la prosa (para fórmulas puras). */
export function aLatex(texto) {
  if (texto === null || texto === undefined) return ''
  try {
    return analizar(tokenizar(String(texto)))
  } catch {
    return ''
  }
}

/**
 * Pasa los índices pegados al nombre a subíndices Unicode: "X1" → "X₁".
 * Es el recambio de KaTeX dentro de un <text> de SVG, donde no se puede
 * insertar HTML.
 */
const DIGITOS_SUBINDICE = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉']

export function conSubindices(texto) {
  if (texto === null || texto === undefined) return ''
  return String(texto).replace(
    /([A-Za-z])([0-9]+)/g,
    (_, letra, digitos) => letra + [...digitos].map((d) => DIGITOS_SUBINDICE[Number(d)]).join(''),
  )
}

/** ¿La cadena tiene algo que valga la pena dibujar como matemática? */
export function tieneMatematica(texto) {
  return segmentar(texto).some((s) => s.mate)
}
