export function resolverProbabilidad(distribucion, n, operador, decimales=4) {
    if (!distribucion?.length) return null
    const valores = new Map(distribucion.map((p) => [p.n, p.valor]))

    let resultado
    if (operador === '='){
        resultado = valores.get(n) ?? 0
    }
    else {
        let acumuladoMenorIgual = 0
        for (const [k, v] of valores) if (k <= n) acumuladoMenorIgual += v

        switch (operador) {
            case '<=':
                resultado = acumuladoMenorIgual
                break
            case '<': {
                const valorN = valores.get(n) ?? 0
                resultado = acumuladoMenorIgual - valorN
                break
            }
            case '>':
                resultado = 1 - acumuladoMenorIgual
                break
            case '>=': {
                const valorN = valores.get(n) ?? 0
                resultado = 1 - acumuladoMenorIgual + valorN
                break
            }
            default:
                resultado = 0
        }
    }

    return Number(resultado.toFixed(decimales))
}