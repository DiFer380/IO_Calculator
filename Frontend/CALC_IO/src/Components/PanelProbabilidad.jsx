import { useState } from 'react'
import { resolverProbabilidad } from '../utils/probabilidad.js'

const modelosConProbabilidad = new Set(['mm1', 'mms', 'mm1k', 'mmsk', 'mm1k_ff', 'mmsk_ff'])

function PanelProbabilidad({ resultado }) {
    const [n, setN] = useState('')
    const [operador, setOperador] = useState('=')

    if (!resultado || !modelosConProbabilidad.has(resultado.modelo)) return null

    const nNum = n === '' ? null : Number(n)
    const rangoMax = resultado.distribucion_probabilidades.at(-1)?.n ?? 0
    const fueraDeRango = nNum !== null && nNum > rangoMax

    const valor = nNum !== null && !fueraDeRango
        ? resolverProbabilidad(resultado.distribucion_probabilidades, nNum, operador)
        : null

    return (
        <div className="panel-probabilidad">
        <span className="panel-probabilidad__titulo">Consultar probabilidad</span>
        <div className="panel-probabilidad__campos">
            <span>P(N</span>
            <select value={operador} onChange={(e) => setOperador(e.target.value)}>
            <option value="=">=</option>
            <option value="<=">≤</option>
            <option value=">">&gt;</option>
            </select>
            <input type="number" min="0" max={rangoMax} value={n} onChange={(e) => setN(e.target.value)} />
            <span>)</span>
        </div>
        {fueraDeRango && (
            <small>Solo se calcularon valores hasta n = {rangoMax}.</small>
        )}
        {valor !== null && (
            <strong>P(N{operador === '=' ? '=' : operador}{n}) = {valor}</strong>
        )}
        </div>
    )
}

export default PanelProbabilidad