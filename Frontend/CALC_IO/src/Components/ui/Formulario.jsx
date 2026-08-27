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

export async function llamarApi(endpoint, payload) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => null)
    throw new Error(data?.detail || 'Ocurrió un error al calcular.')
  }
  return res.json()
}
