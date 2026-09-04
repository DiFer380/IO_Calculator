import './App.css'

import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import DatosMetodo from './Components/DatosMetodo.jsx'
import Resultados from './Components/Resultados.jsx'
import { metodos } from './Components/metodos/registro.js'

const CLAVE_TEMA = 'calculag-tema'

// El script inline en index.html ya aplicó el tema correcto sobre <html>
// antes de este primer render (para evitar el parpadeo); acá solo lo leemos.
function obtenerTemaInicial() {
  try {
    const actual = document.documentElement.getAttribute('data-theme')
    if (actual === 'light' || actual === 'dark') return actual
  } catch { /* noop */ }
  return 'light'
}

function IconoSol() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  )
}

function IconoLuna() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  )
}

function App() {

  const indiceInicial = metodos.findIndex((m) => m.disponible);

  const [activeMethodIndex, setActiveMethodIndex] = useState(
    indiceInicial !== -1 ? indiceInicial : 0
  )
  const [resultados, setResultados] = useState({})
  const [tema, setTema] = useState(obtenerTemaInicial)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', tema)
    try {
      localStorage.setItem(CLAVE_TEMA, tema)
    } catch { /* localStorage no disponible: el tema no persiste, pero la app sigue funcionando */ }
  }, [tema])

  function seleccionarMetodo(index) {
    setActiveMethodIndex(index)
  }

  function guardarResultado(data) {
    setResultados((prev) => ({ ...prev, [activeMethodIndex]: data }))
  }

  // Anima el cambio de tema con un círculo que se expande desde el botón
  // (View Transitions API). Si el navegador no la soporta, o el usuario
  // pidió menos movimiento, cambia el tema de golpe sin animar.
  function alternarTema(evento) {
    const nuevoTema = tema === 'dark' ? 'light' : 'dark'

    const soportaTransicion = typeof document.startViewTransition === 'function'
    const prefiereMenosMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (!soportaTransicion || prefiereMenosMovimiento) {
      setTema(nuevoTema)
      return
    }

    const boton = evento.currentTarget.getBoundingClientRect()
    const origenX = boton.left + boton.width / 2
    const origenY = boton.top + boton.height / 2
    const radio = Math.hypot(
      Math.max(origenX, window.innerWidth - origenX),
      Math.max(origenY, window.innerHeight - origenY),
    )

    const transicion = document.startViewTransition(() => {
      flushSync(() => setTema(nuevoTema))
      // Por si el efecto que sincroniza el atributo aún no corrió: lo
      // fijamos ya mismo para que la "foto" del tema nuevo salga correcta.
      document.documentElement.setAttribute('data-theme', nuevoTema)
    })

    transicion.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${origenX}px ${origenY}px)`,
            `circle(${radio}px at ${origenX}px ${origenY}px)`,
          ],
        },
        {
          duration: 600,
          easing: 'ease-in-out',
          pseudoElement: '::view-transition-new(root)',
        },
      )
    })
  }

  const metodoActivo = metodos[activeMethodIndex]
  const resultadoActivo = resultados[activeMethodIndex] ?? null
  const {PanelExtra} = metodoActivo

  return (
    <div className="calculadora">
      <nav className="navbar">
        <div className="navbar-brand">
          <img src="/CalcuLag.svg" className='brand-icono' />
          <span className="brand-nombre">Calculag</span>
        </div>
        <span className="navbar-ruta">{metodoActivo.nombre}</span>
        <button
          type="button"
          className="btn-tema"
          onClick={alternarTema}
          title={tema === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          aria-label={tema === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
        >
          {tema === 'dark' ? <IconoSol /> : <IconoLuna />}
        </button>
      </nav>

      <div className="calculadora-container">
        <aside className="sidebar">
          <ul className="lista-metodos">
            {metodos.map((metodo, index) => (
              <li
                key={metodo.key}
                className={`metodo-item
                  ${activeMethodIndex === index ? 'activo' : ''}
                  ${!metodo.disponible ? 'deshabilitado' : ''}`}
                title={metodo.nombre}
                onClick={() => metodo.disponible && seleccionarMetodo(index)}
              >
                <span className="metodo-simbolo">{metodo.simbolo}</span>
                <span className="metodo-nombre">{metodo.nombre}</span>
                {!metodo.disponible && (
                  <span className='metodo-badge'>Estamos trabajando en ello</span>
                )}
              </li>
            ))}
          </ul>
        </aside>

        <main className="calculadora-body">
          <DatosMetodo metodoActivo={activeMethodIndex} onCalcular={guardarResultado} />

          {PanelExtra && <PanelExtra resultado={resultadoActivo} />}

          <Resultados metodoActivo={activeMethodIndex} resultado={resultados[activeMethodIndex] ?? null} />
        </main>
      </div>
    </div>
  )
}

export default App
