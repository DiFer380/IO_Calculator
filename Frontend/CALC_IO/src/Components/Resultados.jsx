import { metodos } from './metodos/registro.js'

function Resultados({ metodoActivo, resultado }) {
  const { Resultado } = metodos[metodoActivo]
  return (
    <section className="seccion-resultados">
      <h3 className="titulo-resultados">Resultados</h3>
      <Resultado data={resultado} />
    </section>
  )
}

export default Resultados
