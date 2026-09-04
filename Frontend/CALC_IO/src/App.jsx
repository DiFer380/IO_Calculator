import './App.css'

import { useState } from 'react'
import DatosMetodo from './Components/DatosMetodo.jsx'
import Resultados from './Components/Resultados.jsx'
import { metodos } from './Components/metodos/registro.js'

function App() {

  const indiceInicial = metodos.findIndex((m) => m.disponible);

  const [activeMethodIndex, setActiveMethodIndex] = useState(
    indiceInicial !== -1 ? indiceInicial : 0
  )
  const [resultados, setResultados] = useState({})

  function seleccionarMetodo(index) {
    setActiveMethodIndex(index)
  }

  function guardarResultado(data) {
    setResultados((prev) => ({ ...prev, [activeMethodIndex]: data }))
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
