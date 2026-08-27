import { metodos } from './metodos/registro.js'

function DatosMetodo({ metodoActivo, onCalcular }) {
  const { Datos } = metodos[metodoActivo]
  return (
    <section className="seccion-datos">
      <Datos key={metodos[metodoActivo].key} onCalcular={onCalcular} />
    </section>
  )
}

export default DatosMetodo
