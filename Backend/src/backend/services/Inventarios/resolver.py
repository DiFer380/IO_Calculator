from . import eoq, eoq_faltantes, eop, eop_deficit, eoq_descuentos, abc, probabilistico

MODELOS = {
    "eoq": eoq.resolver,
    "eoq_faltantes": eoq_faltantes.resolver,
    "eop": eop.resolver,
    "eop_deficit": eop_deficit.resolver,
    "eoq_descuentos": eoq_descuentos.resolver,
    "abc": abc.resolver,
    "probabilistico": probabilistico.resolver,
}

def resolver(datos):
    return MODELOS[datos.modelo](datos)