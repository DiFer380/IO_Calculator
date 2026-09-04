export function MensajeError({ mensaje }) {
  if (!mensaje) return null
  return <p className="mensaje-error">{mensaje}</p>
}

export function BotonCalcular({ cargando, onClick, children = 'Calcular' }) {
  return (
    <button type="button" className="btn-calcular" onClick={onClick} disabled={cargando}>
      {cargando ? 'Calculando…' : children}
    </button>
  )
}

export function EstadoVacio({ texto }) {
  return <div className="resultado-vacio">{texto}</div>
}

//aceptar números normales, decimales, fracciones (60/13) y expresiones
//combinando + - * / y paréntesis (ej. 1/2 + 1/3, 2*3, (1+2)/4)
export function parseNumero(valor) {
  if (typeof valor === 'number') return valor
  const texto = String(valor).trim()
  if (!texto) return NaN
  // solo se permiten dígitos, punto decimal, espacios, operadores y paréntesis
  if (!/^[0-9.\s+\-*/()]+$/.test(texto)) return NaN

  try {
    const resultado = evaluarExpresion(texto)
    return Number.isFinite(resultado) ? resultado : NaN
  } catch {
    return NaN
  }
}

// Parser recursivo descendente: expresión -> término (['+'|'-'] término)*
//                                término   -> factor (['*'|'/'] factor)*
//                                factor    -> número | '(' expresión ')' | ('+'|'-') factor
function evaluarExpresion(texto) {
  let pos = 0

  function espacios() {
    while (texto[pos] === ' ') pos++
  }

  function numero() {
    espacios()
    const inicio = pos
    while (pos < texto.length && /[0-9.]/.test(texto[pos])) pos++
    if (pos === inicio) throw new Error('número esperado')
    const n = Number(texto.slice(inicio, pos))
    if (Number.isNaN(n)) throw new Error('número inválido')
    return n
  }

  function factor() {
    espacios()
    if (texto[pos] === '+') { pos++; return factor() }
    if (texto[pos] === '-') { pos++; return -factor() }
    if (texto[pos] === '(') {
      pos++
      const valor = expresion()
      espacios()
      if (texto[pos] !== ')') throw new Error('paréntesis sin cerrar')
      pos++
      return valor
    }
    return numero()
  }

  function termino() {
    let valor = factor()
    espacios()
    while (texto[pos] === '*' || texto[pos] === '/') {
      const op = texto[pos]
      pos++
      const siguiente = factor()
      if (op === '*') valor *= siguiente
      else {
        if (siguiente === 0) throw new Error('división por cero')
        valor /= siguiente
      }
      espacios()
    }
    return valor
  }

  function expresion() {
    let valor = termino()
    espacios()
    while (texto[pos] === '+' || texto[pos] === '-') {
      const op = texto[pos]
      pos++
      const siguiente = termino()
      valor = op === '+' ? valor + siguiente : valor - siguiente
      espacios()
    }
    return valor
  }

  const resultado = expresion()
  espacios()
  if (pos !== texto.length) throw new Error('texto sobrante')
  return resultado
}

export async function llamarApi(endpoint, payload) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => null)
    if (data?.detail instanceof Object) throw new Error(data?.detail[0].msg || 'Ocurrió un error al calcular.')
    throw new Error(data?.detail || 'Ocurrió un error al calcular.')
  }
  return res.json()
}
