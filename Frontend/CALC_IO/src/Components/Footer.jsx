function Footer({ pagina }) {
  const enEquipo = pagina === 'equipo'

  return (
    <footer className="footer">
      <p className="footer-texto">
        Calculadora para cursos de Investigación de Operaciones (CCIO)
      </p>
      <a href={enEquipo ? '#' : '#equipo'} className="footer-link">
        {enEquipo ? '← Volver a la calculadora' : '¿Quiénes somos?'}
      </a>
    </footer>
  )
}

export default Footer
