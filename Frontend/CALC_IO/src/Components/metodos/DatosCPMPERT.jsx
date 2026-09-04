import { useState } from 'react'
import { MensajeError, BotonCalcular, llamarApi } from '../ui/Formulario.jsx'
import { API_URL } from '../../utils/Api.js'


function nuevoId(indice) {
  return String.fromCharCode(65 + indice)
}

function filaVacia(indice) {
  return {
    id: nuevoId(indice),
    nombre: '',
    predecesoras: [],
    optimista: '',
    masProbable: '',
    pesimista: '',
  }
}

function DatosCPMPERT({ onCalcular }) {
  const [modo, setModo] = useState('cpm')
  const [actividades, setActividades] = useState([filaVacia(0)])
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)

  function agregarActividad() {
    setActividades([...actividades, filaVacia(actividades.length)])
  }

  function eliminarActividad(index) {
    const idEliminado = actividades[index].id
    setActividades(
      actividades
        .filter((_, i) => i !== index)
        .map((a) => ({ ...a, predecesoras: a.predecesoras.filter((p) => p !== idEliminado) }))
    )
  }

  function actualizarCampo(index, campo, valor) {
    const copia = [...actividades]
    copia[index] = { ...copia[index], [campo]: valor }
    setActividades(copia)
  }

  function togglePredecesora(index, idPred) {
    const copia = [...actividades]
    const actuales = copia[index].predecesoras
    copia[index] = {
      ...copia[index],
      predecesoras: actuales.includes(idPred)
        ? actuales.filter((p) => p !== idPred)
        : [...actuales, idPred],
    }
    setActividades(copia)
  }

  function validar() {
    for (const a of actividades) {
      if (!a.nombre.trim()) return 'Todas las actividades necesitan un nombre.'
      if (modo === 'cpm' && a.masProbable === '') return `La actividad ${a.id} necesita una duración.`
      if (modo === 'pert' && (a.optimista === '' || a.masProbable === '' || a.pesimista === ''))
        return `La actividad ${a.id} necesita los tres tiempos.`
    }
    return null
  }

  async function calcular() {
    const msg = validar()
    if (msg) return setError(msg)
    setError(null)
    setCargando(true)
    try {
      const payload = {
        modo,
        actividades: actividades.map((a) => ({
          id: a.id,
          nombre: a.nombre,
          predecesoras: a.predecesoras,
          optimista: modo === 'pert' ? Number(a.optimista) : Number(a.masProbable),
          mas_probable: Number(a.masProbable),
          pesimista: modo === 'pert' ? Number(a.pesimista) : Number(a.masProbable),
        })),
      }
      onCalcular(await llamarApi(`${API_URL}/api/cpm-pert`, payload))
    } catch (err) {
      setError(err.message)
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="panel-datos">
      <div className="modo-toggle">
        <label className={modo === 'cpm' ? 'activo' : ''}>
          <input type="radio" name="modo" checked={modo === 'cpm'} onChange={() => setModo('cpm')} />
          CPM
        </label>
        <label className={modo === 'pert' ? 'activo' : ''}>
          <input type="radio" name="modo" checked={modo === 'pert'} onChange={() => setModo('pert')} />
          PERT
        </label>
      </div>

      <div className="tabla-scroll">
        <table className="tabla-datos">
          <thead>
            <tr>
              <th>ID</th>
              <th>Nombre</th>
              <th>Predecesoras</th>
              {modo === 'cpm' ? (
                <th>Duración</th>
              ) : (
                <>
                  <th>Optimista</th>
                  <th>Probable</th>
                  <th>Pesimista</th>
                </>
              )}
              <th></th>
            </tr>
          </thead>
          <tbody>
            {actividades.map((a, index) => (
              <tr key={a.id}>
                <td className="celda-id">{a.id}</td>
                <td>
                  <input
                    type="text"
                    value={a.nombre}
                    placeholder={`Actividad ${a.id}`}
                    onChange={(e) => actualizarCampo(index, 'nombre', e.target.value)}
                  />
                </td>
                <td>
                  <div className="chips-selector">
                    {actividades
                      .filter((otra) => otra.id !== a.id)
                      .map((otra) => (
                        <label key={otra.id} className={`chip ${a.predecesoras.includes(otra.id) ? 'activo' : ''}`}>
                          <input
                            type="checkbox"
                            checked={a.predecesoras.includes(otra.id)}
                            onChange={() => togglePredecesora(index, otra.id)}
                          />
                          {otra.id}
                        </label>
                      ))}
                  </div>
                </td>
                {modo === 'cpm' ? (
                  <td>
                    <input
                      type="number"
                      value={a.masProbable}
                      onChange={(e) => actualizarCampo(index, 'masProbable', e.target.value)}
                    />
                  </td>
                ) : (
                  <>
                    <td>
                      <input
                        type="number"
                        value={a.optimista}
                        onChange={(e) => actualizarCampo(index, 'optimista', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        value={a.masProbable}
                        onChange={(e) => actualizarCampo(index, 'masProbable', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        value={a.pesimista}
                        onChange={(e) => actualizarCampo(index, 'pesimista', e.target.value)}
                      />
                    </td>
                  </>
                )}
                <td>
                  <button
                    type="button"
                    className="btn-quitar-fila"
                    onClick={() => eliminarActividad(index)}
                    disabled={actividades.length === 1}
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button type="button" className="btn-agregar-fila" onClick={agregarActividad}>
        + Agregar actividad
      </button>

      <MensajeError mensaje={error} />
      <BotonCalcular cargando={cargando} onClick={calcular} />
    </div>
  )
}

export default DatosCPMPERT
