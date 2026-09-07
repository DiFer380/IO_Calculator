import Mate from './Mate.jsx'

function PasosProcedimiento({ pasos }) {
  if (!pasos || pasos.length === 0) return null

  return (
    <div className="pasos-procedimiento">
      <span className="bloque-titulo">Procedimiento</span>
      <ol className="lista-pasos">
        {pasos.map((paso, index) => (
          <li className="paso-item" key={index}>
            <span className="paso-numero">{index + 1}</span>
            <div className="paso-contenido">
              <span className="paso-titulo">{paso.titulo}</span>
              <Mate className="paso-formula" texto={paso.formula} grande />
              {paso.sustitucion && <Mate className="paso-sustitucion" texto={paso.sustitucion} grande />}
              <Mate className="paso-resultado" texto={paso.resultado} grande />
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

export default PasosProcedimiento
