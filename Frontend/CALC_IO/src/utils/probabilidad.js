// Ambas funciones de esta sección devuelven { valor, pasos }: `pasos` sigue el
// mismo formato { titulo, formula, sustitucion, resultado } que ya usa
// PasosProcedimiento.jsx para el procedimiento que trae la API, así que la
// consulta de probabilidad (que se calcula en el frontend, no en el backend)
// puede mostrar su propio procedimiento con el mismo componente.

export function resolverProbabilidad(distribucion, n, operador, decimales = 4) {
    if (!distribucion?.length) return { valor: null, pasos: [] }
    const valores = new Map(distribucion.map((p) => [p.n, p.valor]))
    const fmt = (x) => Number(x).toFixed(decimales)

    let acumuladoMenorIgual = 0
    const terminos = []
    for (const [k, v] of valores) {
        if (k <= n) {
            acumuladoMenorIgual += v
            terminos.push(`P${k}`)
        }
    }
    const valorN = valores.get(n) ?? 0

    if (operador === '=') {
        return {
            valor: Number(valorN.toFixed(decimales)),
            pasos: [{
                titulo: 'Probabilidad puntual',
                formula: 'P(N = n) = Pn',
                sustitucion: `P(N = ${n}) = P${n}`,
                resultado: `P(N = ${n}) = ${fmt(valorN)}`,
            }],
        }
    }

    const pasoAcumulado = {
        titulo: 'Probabilidad acumulada hasta n',
        formula: 'P(N ≤ n) = P0 + P1 + ... + Pn',
        sustitucion: `P(N ≤ ${n}) = ${terminos.join(' + ')}`,
        resultado: `P(N ≤ ${n}) = ${fmt(acumuladoMenorIgual)}`,
    }

    let resultado
    let pasos

    switch (operador) {
        case '<=':
            resultado = acumuladoMenorIgual
            pasos = [pasoAcumulado]
            break
        case '<':
            resultado = acumuladoMenorIgual - valorN
            pasos = [pasoAcumulado, {
                titulo: 'Restar la probabilidad puntual',
                formula: 'P(N < n) = P(N ≤ n) - P(N = n)',
                sustitucion: `P(N < ${n}) = ${fmt(acumuladoMenorIgual)} - ${fmt(valorN)}`,
                resultado: `P(N < ${n}) = ${fmt(resultado)}`,
            }]
            break
        case '>':
            resultado = 1 - acumuladoMenorIgual
            pasos = [pasoAcumulado, {
                titulo: 'Tomar el complemento',
                formula: 'P(N > n) = 1 - P(N ≤ n)',
                sustitucion: `P(N > ${n}) = 1 - ${fmt(acumuladoMenorIgual)}`,
                resultado: `P(N > ${n}) = ${fmt(resultado)}`,
            }]
            break
        case '>=':
            resultado = 1 - acumuladoMenorIgual + valorN
            pasos = [pasoAcumulado, {
                titulo: 'Tomar el complemento y sumar la probabilidad puntual',
                formula: 'P(N ≥ n) = 1 - P(N ≤ n) + P(N = n)',
                sustitucion: `P(N ≥ ${n}) = 1 - ${fmt(acumuladoMenorIgual)} + ${fmt(valorN)}`,
                resultado: `P(N ≥ ${n}) = ${fmt(resultado)}`,
            }]
            break
        default:
            return { valor: null, pasos: [] }
    }

    return { valor: Number(resultado.toFixed(decimales)), pasos }
}

// Distribución del tiempo de espera en M/M/1 (exponencial):
//   P(W  > t) = e^(-(μ-λ)t) = e^(-μ(1-ρ)t)
//   P(Wq > t) = ρ · e^(-(μ-λ)t)
// `tipo` es 'w' (tiempo en el sistema) o 'wq' (tiempo en cola). Al ser una
// variable continua, P(X > t) y P(X ≥ t) coinciden (igual que P(X < t) y
// P(X ≤ t)), salvo en Wq para t = 0 donde hay masa puntual: P(Wq = 0) = 1 - ρ.
export function resolverProbabilidadTiempo(rho, mu, t, tipo, operador, decimales = 4) {
    if (!(mu > 0) || !(rho >= 0 && rho < 1) || !(t >= 0)) return { valor: null, pasos: [] }

    const fmt = (x) => Number(x).toFixed(decimales)
    const tasaNeta = mu * (1 - rho) // μ - λ
    const simbolo = tipo === 'w' ? 'W' : 'Wq'

    const pasoTasa = {
        titulo: 'Tasa neta de servicio',
        formula: 'μ - λ = μ(1 - ρ)',
        sustitucion: `μ - λ = ${fmt(mu)}(1 - ${fmt(rho)})`,
        resultado: `μ - λ = ${fmt(tasaNeta)}`,
    }

    const probabilidadMayor = tipo === 'w'
        ? Math.exp(-tasaNeta * t)
        : rho * Math.exp(-tasaNeta * t)

    const pasoMayor = tipo === 'w'
        ? {
            titulo: 'Probabilidad de esperar más de t en el sistema',
            formula: 'P(W > t) = e^{-(μ-λ)t}',
            sustitucion: `P(W > ${fmt(t)}) = e^{-(${fmt(tasaNeta)})(${fmt(t)})}`,
            resultado: `P(W > ${fmt(t)}) = ${fmt(probabilidadMayor)}`,
        }
        : {
            titulo: 'Probabilidad de esperar más de t en la cola',
            formula: 'P(Wq > t) = ρ · e^{-(μ-λ)t}',
            sustitucion: `P(Wq > ${fmt(t)}) = ${fmt(rho)} · e^{-(${fmt(tasaNeta)})(${fmt(t)})}`,
            resultado: `P(Wq > ${fmt(t)}) = ${fmt(probabilidadMayor)}`,
        }

    let resultado
    let pasos

    switch (operador) {
        case '>':
        case '>=':
            resultado = probabilidadMayor
            pasos = [pasoTasa, pasoMayor]
            break
        case '<':
        case '<=':
            resultado = 1 - probabilidadMayor
            pasos = [pasoTasa, pasoMayor, {
                titulo: 'Tomar el complemento',
                formula: `P(${simbolo} < t) = 1 - P(${simbolo} > t)`,
                sustitucion: `P(${simbolo} < ${fmt(t)}) = 1 - ${fmt(probabilidadMayor)}`,
                resultado: `P(${simbolo} < ${fmt(t)}) = ${fmt(resultado)}`,
            }]
            break
        default:
            return { valor: null, pasos: [] }
    }

    return { valor: Number(resultado.toFixed(decimales)), pasos }
}
