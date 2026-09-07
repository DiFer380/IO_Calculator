import { useState } from 'react'

const integrantes = [
  { nombre: 'Diego Curtidor', github: 'DiFer83' },
  { nombre: 'Richard Arizandieta', github: 'natstyles' },
  { nombre: 'Michelle Rosales', github: 'michelin101' },
  { nombre: 'Juan Ordoñez', github: 'jordonez-usac', foto: 'https://i.imgur.com/ZkFBtnt.png' },
]

function IconoPersona() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" />
    </svg>
  )
}

function IconoGithub() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.8.1-.7.1-.7 1.2.1 1.9 1.2 1.9 1.2 1.1 1.9 2.9 1.3 3.6 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.4-1.3-5.4-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.6 3.3-1.2 3.3-1.2.7 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.4 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3z" />
    </svg>
  )
}

function urlAvatarGithub(github) {
  return `https://github.com/${github}.png?size=200`
}

function TarjetaIntegrante({ nombre, github, foto, indice }) {
  const [fallo, setFallo] = useState(false)

  return (
    <li className="tarjeta-integrante" style={{ animationDelay: `${indice * 70}ms` }}>
      <div className="integrante-foto">
        {fallo ? (
          <IconoPersona />
        ) : (
          <img
            src={foto ?? urlAvatarGithub(github)}
            alt={`Foto de perfil de ${nombre}`}
            loading="lazy"
            onError={() => setFallo(true)}
          />
        )}
      </div>
      <h3 className="integrante-nombre">{nombre}</h3>
      <a
        className="integrante-github"
        href={`https://github.com/${github}`}
        target="_blank"
        rel="noreferrer"
      >
        <IconoGithub />
        <span>@{github}</span>
      </a>
    </li>
  )
}

function Equipo() {
  return (
    <main className="pagina-equipo">
      <h1 className="equipo-titulo">¿Quiénes somos?</h1>
      <p className="equipo-descripcion">
        Somos el equipo detrás de Calculag, una calculadora de Investigación
        de Operaciones hecha como proyecto académico.
      </p>

      <ul className="grid-equipo">
        {integrantes.map((integrante, indice) => (
          <TarjetaIntegrante key={indice} {...integrante} indice={indice} />
        ))}
      </ul>
    </main>
  )
}

export default Equipo
