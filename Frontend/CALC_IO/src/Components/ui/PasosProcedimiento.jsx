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
              <span className="paso-formula">{paso.formula}</span>
              {paso.sustitucion && <span className="paso-sustitucion">{paso.sustitucion}</span>}
              <span className="paso-resultado">{paso.resultado}</span>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

export default PasosProcedimiento
