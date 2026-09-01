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

//aceptar normales, decimales o escribirlos como fracción
export function parseNumero(valor) {
  if (typeof valor === 'number') return valor
  const texto = String(valor).trim()
  if (!texto) return NaN

  const partes = texto.split('/')
  if (partes.length === 2) {
    const numerador = Number(partes[0])
    const denominador = Number(partes[1])
    if (Number.isNaN(numerador) || Number.isNaN(denominador) || denominador === 0) return NaN
    return numerador / denominador
  }
  if (partes.length > 2) return NaN

  return Number(texto)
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
