import { useState } from 'react'
import { resolverProbabilidad } from '../utils/probabilidad.js'

const modelosConProbabilidad = new Set(['mm1', 'mms', 'mm1k', 'mmsk', 'mm1k_ff', 'mmsk_ff'])

function PanelProbabilidad({ resultado }) {
    const [n, setN] = useState('')
    const [operador, setOperador] = useState('=')
    const [decimales, setDecimales] = useState('4')

    if (!resultado || !modelosConProbabilidad.has(resultado.modelo)) return null
    if (!Array.isArray(resultado.distribucion_probabilidades)) return null

    const nNum = n === '' ? null : Number(n)
    const rangoMax = resultado.distribucion_probabilidades.at(-1)?.n ?? 0
    const fueraDeRango = nNum !== null && nNum > rangoMax

    const valor = nNum !== null && !fueraDeRango
        ? resolverProbabilidad(resultado.distribucion_probabilidades, nNum, operador, Number(decimales || 4))
        : null

    return (
        <div className="panel-probabilidad">
        <span className="panel-probabilidad__titulo">Consultar probabilidad</span>
        <div className="panel-probabilidad__campos">
            <span>P(N</span>
            <select value={operador} onChange={(e) => setOperador(e.target.value)}>
            <option value="=">=</option>
            <option value="<">&lt;</option>
            <option value="<=">≤</option>
            <option value=">">&gt;</option>
            <option value=">=">≥</option>
            </select>
            <input type="number" min="0" max={rangoMax} value={n} onChange={(e) => setN(e.target.value)} />
            <span>)</span>
            
            <label className="campo">
                <span>Decimales</span>
                <input
                type="text"
                inputMode="decimal"
                value={decimales}
                onChange={(e) => setDecimales(e.target.value)}
                />
            </label>
        </div>


        {fueraDeRango && <small>Solo se calcularon valores hasta n = {rangoMax}.</small>}
        {valor !== null && <strong>P(N{operador === '=' ? '=' : operador}{n}) = {valor}</strong>}
        </div>
    )
}

export default PanelProbabilidad