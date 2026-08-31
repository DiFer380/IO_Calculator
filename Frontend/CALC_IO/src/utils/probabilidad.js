export function resolverProbabilidad(distribucion, n, operador) {
    if (!distribucion?.length) return null
    const valores = new Map(distribucion.map((p) => [p.n, p.valor]))

    if (operador === '=') return valores.get(n) ?? 0

    let acumulado = 0
    for (const [k, v] of valores) if (k <= n) acumulado += v

    return operador === '<=' ? acumulado : 1 - acumulado
}