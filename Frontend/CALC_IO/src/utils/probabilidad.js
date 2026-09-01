export function resolverProbabilidad(distribucion, n, operador, decimales=4) {
    if (!distribucion?.length) return null
    const valores = new Map(distribucion.map((p) => [p.n, p.valor]))

    let resultado
    if (operador === '='){
        resultado = valores.get(n) ?? 0
    }
    else {
        let acumulado = 0
        for (const [k, v] of valores) if (k <= n) acumulado += v
        resultado = operador ==='<=' ? acumulado : 1 - acumulado
    }

    return Number(resultado.toFixed(decimales))
}