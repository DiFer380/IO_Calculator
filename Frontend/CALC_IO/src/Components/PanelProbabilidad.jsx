import { useState } from 'react'
import { resolverProbabilidad, resolverProbabilidadTiempo } from '../utils/probabilidad.js'
import { parseNumero } from './ui/Formulario.jsx'
import Mate from './ui/Mate.jsx'
import PasosProcedimiento from './ui/PasosProcedimiento.jsx'

const modelosConProbabilidad = new Set(['mm1', 'mms', 'mm1k', 'mmsk', 'mm1k_ff', 'mmsk_ff', 'mmss'])

// El <select> guarda el operador en ASCII ('<=') porque es lo que espera
// resolverProbabilidad; para mostrarlo se usa el símbolo de verdad.
const SIMBOLOS_OPERADOR = { '=': '=', '<': '<', '<=': '≤', '>': '>', '>=': '≥' }

function PanelProbabilidadCantidad({ resultado }) {
    const [n, setN] = useState('')
    const [operador, setOperador] = useState('=')
    const [decimales, setDecimales] = useState('4')

    if (!resultado || !modelosConProbabilidad.has(resultado.modelo)) return null
    if (!Array.isArray(resultado.distribucion_probabilidades)) return null

    const nNum = n === '' ? null : Number(n)
    const rangoMax = resultado.distribucion_probabilidades.at(-1)?.n ?? 0
    const fueraDeRango = nNum !== null && nNum > rangoMax

    const { valor, pasos } = nNum !== null && !fueraDeRango
        ? resolverProbabilidad(resultado.distribucion_probabilidades, nNum, operador, Number(decimales || 4))
        : { valor: null, pasos: [] }

    return (
        <div className="panel-probabilidad">
        <span className="panel-probabilidad__titulo">Consultar probabilidad</span>
        <div className="panel-probabilidad__campos">
            <Mate latex="P(N" />
            <select value={operador} onChange={(e) => setOperador(e.target.value)}>
            <option value="=">=</option>
            <option value="<">&lt;</option>
            <option value="<=">≤</option>
            <option value=">">&gt;</option>
            <option value=">=">≥</option>
            </select>
            <input type="number" min="0" max={rangoMax} value={n} onChange={(e) => setN(e.target.value)} />
            <Mate latex=")" />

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


        {fueraDeRango && (
            <small>Solo se calcularon valores hasta <Mate texto={`n = ${rangoMax}`} />.</small>
        )}
        {valor !== null && (
            <>
                <strong><Mate texto={`P(N ${SIMBOLOS_OPERADOR[operador]} ${n}) = ${valor}`} /></strong>
                <PasosProcedimiento pasos={pasos} />
            </>
        )}
        </div>
    )
}

// Consulta P(Wq > t) / P(W > t) para M/M/1, donde el tiempo de espera sigue
// una distribución exponencial (a diferencia de N, que es discreta). Solo
// M/M/1 tiene una fórmula cerrada así de simple para esta distribución; los
// demás modelos (Erlang C, capacidad/población finita, etc.) quedan fuera.
function PanelProbabilidadTiempo({ resultado }) {
    const [tipo, setTipo] = useState('wq')
    const [operador, setOperador] = useState('>')
    const [t, setT] = useState('')
    const [decimales, setDecimales] = useState('4')

    if (!resultado || resultado.modelo !== 'mm1') return null

    const tNum = t === '' ? null : parseNumero(t)
    const tInvalido = tNum !== null && (Number.isNaN(tNum) || tNum < 0)

    const { valor, pasos } = tNum !== null && !tInvalido
        ? resolverProbabilidadTiempo(
            resultado.metricas.rho,
            resultado.parametros.mu,
            tNum,
            tipo,
            operador,
            Number(decimales || 4),
          )
        : { valor: null, pasos: [] }

    const simboloTiempo = tipo === 'wq' ? 'Wq' : 'W'

    return (
        <div className="panel-probabilidad">
            <span className="panel-probabilidad__titulo">Consultar probabilidad de tiempo de espera</span>
            <div className="panel-probabilidad__campos">
                <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
                    <option value="wq">Wq — tiempo en cola</option>
                    <option value="w">W — tiempo en el sistema</option>
                </select>
                <Mate latex={`P(${simboloTiempo}`} />
                <select value={operador} onChange={(e) => setOperador(e.target.value)}>
                    <option value=">">&gt;</option>
                    <option value=">=">≥</option>
                    <option value="<">&lt;</option>
                    <option value="<=">≤</option>
                </select>
                <input
                    type="text"
                    inputMode="decimal"
                    value={t}
                    onChange={(e) => setT(e.target.value)}
                    placeholder="t, ej. 25/60"
                />
                <Mate latex=")" />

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

            <small>
                Usa la misma unidad de tiempo que λ y μ: si el enunciado da t en minutos y
                tus tasas están en horas, conviértelo antes (ej. 25 min → <Mate texto="25/60" />).
            </small>

            {(operador === '>=' || operador === '<=') && (
                <small>
                    Al ser el tiempo de espera una variable continua, <Mate texto={`P(${simboloTiempo} ${SIMBOLOS_OPERADOR[operador]} t)`} /> se
                    calcula igual que con {operador === '>=' ? '>' : '<'}.
                </small>
            )}
            {tInvalido && <small>t debe ser un número, fracción u operación válida y no negativa.</small>}
            {valor !== null && (
                <>
                    <strong><Mate texto={`P(${simboloTiempo} ${SIMBOLOS_OPERADOR[operador]} ${t}) = ${valor}`} /></strong>
                    <PasosProcedimiento pasos={pasos} />
                </>
            )}
        </div>
    )
}

function PanelProbabilidad({ resultado }) {
    return (
        <>
            <PanelProbabilidadCantidad resultado={resultado} />
            <PanelProbabilidadTiempo resultado={resultado} />
        </>
    )
}

export default PanelProbabilidad
