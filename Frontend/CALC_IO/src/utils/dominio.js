// src/utils/dominio.js (o el script en index.html si prefieres esa vía)
const DOMINIO_PRINCIPAL = import.meta.env.VITE_DOMINIO_PRINCIPAL
const SUBDOMINIOS_VALIDOS = []

export function redirigirSiSubdominioInvalido() {
    // en dev, VITE_DOMINIO_PRINCIPAL puede no estar seteado — no hagas nada
    if (!DOMINIO_PRINCIPAL) return false

    const partes = window.location.hostname.split('.')
    if (partes.length > 2 && !SUBDOMINIOS_VALIDOS.includes(partes[0])) {
        window.location.replace(
        `https://${DOMINIO_PRINCIPAL}${window.location.pathname}${window.location.search}`
        )
        return true
    }
    return false
}