function Footer({ pagina }) {
  const enEquipo = pagina === 'equipo'

  return (
    <footer className="footer">
      <p className="footer-texto">
        Calculag — Proyecto académico de Investigación de Operaciones.
      </p>
      <a href={enEquipo ? '#' : '#equipo'} className="footer-link">
        {enEquipo ? '← Volver a la calculadora' : '¿Quiénes somos?'}
      </a>
    </footer>
  )
}

export default Footer
