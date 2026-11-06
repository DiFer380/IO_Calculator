import './App.css'

import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import DatosMetodo from './Components/DatosMetodo.jsx'
import Resultados from './Components/Resultados.jsx'
import Equipo from './Components/Equipo.jsx'
import Footer from './Components/Footer.jsx'
import { metodos } from './Components/metodos/registro.js'
import Buscador from './Components/buscador/Buscador.jsx'


const CLAVE_TEMA = 'calculag-tema'

function obtenerPaginaDesdeHash() {
  return window.location.hash === '#equipo' ? 'equipo' : 'calculadora'
}

function obtenerTemaInicial() {
  try {
    const actual = document.documentElement.getAttribute('data-theme')
    if (actual === 'light' || actual === 'dark') return actual
  } catch { /* noop */ }
  return 'light'
}

function IconoSol() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2.25a.75.75 0 0 1 .75.75v2.25a.75.75 0 0 1-1.5 0V3a.75.75 0 0 1 .75-.75ZM7.5 12a4.5 4.5 0 1 1 9 0 4.5 4.5 0 0 1-9 0ZM18.894 6.166a.75.75 0 0 0-1.06-1.06l-1.591 1.59a.75.75 0 1 0 1.06 1.061l1.591-1.59ZM21.75 12a.75.75 0 0 1-.75.75h-2.25a.75.75 0 0 1 0-1.5H21a.75.75 0 0 1 .75.75ZM17.834 18.894a.75.75 0 0 0 1.06-1.06l-1.59-1.591a.75.75 0 0 0-1.061 1.06l1.59 1.591ZM12 18a.75.75 0 0 1 .75.75V21a.75.75 0 0 1-1.5 0v-2.25A.75.75 0 0 1 12 18ZM7.758 17.303a.75.75 0 0 0-1.061-1.06l-1.591 1.59a.75.75 0 0 0 1.06 1.061l1.591-1.59ZM6 12a.75.75 0 0 1-.75.75H3a.75.75 0 0 1 0-1.5h2.25A.75.75 0 0 1 6 12ZM6.697 7.757a.75.75 0 0 0 1.06-1.06l-1.59-1.591a.75.75 0 0 0-1.061 1.06l1.59 1.591Z"
      />
    </svg>
  )
}

function IconoLuna() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M9.528 1.718a.75.75 0 0 1 .162.819A8.97 8.97 0 0 0 9 6a9 9 0 0 0 9 9 8.97 8.97 0 0 0 3.463-.69.75.75 0 0 1 .981.98 10.503 10.503 0 0 1-9.694 6.46c-5.799 0-10.5-4.7-10.5-10.5 0-4.368 2.667-8.112 6.46-9.694a.75.75 0 0 1 .818.162Z"
      />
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
  const [pagina, setPagina] = useState(obtenerPaginaDesdeHash)

  useEffect(() => {
    function alCambiarHash() {
      setPagina(obtenerPaginaDesdeHash())
    }
    window.addEventListener('hashchange', alCambiarHash)
    return () => window.removeEventListener('hashchange', alCambiarHash)
  }, [])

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

  useEffect(() => {
    if (window.location.pathname !== '/') {
      window.location.replace('/' + window.location.hash)
    }
  }, [])

  const metodoActivo = metodos[activeMethodIndex]
  const resultadoActivo = resultados[activeMethodIndex] ?? null
  const {PanelExtra} = metodoActivo

  const manualMap = {
    colas: 'manuales/Manual_Teoría_colas.pdf',
    inventarios: 'manuales/manual_inventarios.pdf',
  }

  const manualUrl = manualMap[metodoActivo.key] ?? null

  function abrirManual() {
    if (!manualUrl) return
    window.open(manualUrl, '_blank', 'noopener,noreferrer')
  }

  const botonTema = (
    <button
      type="button"
      className="btn-tema"
      onClick={alternarTema}
      title={tema === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      aria-label={tema === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
    >
      {tema === 'dark' ? <IconoSol /> : <IconoLuna />}
    </button>
  )

  if (pagina === 'equipo') {
    return (
      <div className="calculadora">
        <nav className="navbar">
          <a href="#" className="navbar-brand">
            <img src="/CalcuLag.svg" className='brand-icono' />
            <span className="brand-nombre">Calculag</span>
          </a>
          <span className="navbar-ruta">Quiénes somos</span>
          {botonTema}
        </nav>

        <Equipo />

        <Footer pagina={pagina} />
      </div>
    )
  }

  return (
    <div className="calculadora">
      <nav className="navbar">
        <a href="#" className="navbar-brand">
          <img src="/CalcuLag.svg" className='brand-icono' />
          <span className="brand-nombre">Calculag</span>
        </a>
        <span className="navbar-ruta">{metodoActivo.nombre}</span>
        <button
          type="button"
          className='btn-docu'
          onClick={abrirManual}
          disabled={!manualUrl}
          title={manualUrl ? `Abrir manual de ${metodoActivo.nombre}` : 'No hay manual disponible para este módulo'}
        >
          Manual {metodoActivo.nombre}
        </button>
        {botonTema}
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
                <span className="metodo-simbolo"><metodo.simbolo /></span>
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

      <Buscador />
      <Footer pagina={pagina} />
    </div>
  )
}

export default App
