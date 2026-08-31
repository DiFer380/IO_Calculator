import './App.css'

import { useState } from 'react'
import DatosMetodo from './Components/DatosMetodo.jsx'
import Resultados from './Components/Resultados.jsx'
import { metodos } from './Components/metodos/registro.js'

function App() {
  const [activeMethodIndex, setActiveMethodIndex] = useState(0)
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
          <span className="brand-icono">Σ</span>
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
                className={`metodo-item ${activeMethodIndex === index ? 'activo' : ''}`}
                onClick={() => seleccionarMetodo(index)}
              >
                <span className="metodo-simbolo">{metodo.simbolo}</span>
                <span className="metodo-nombre">{metodo.nombre}</span>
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
