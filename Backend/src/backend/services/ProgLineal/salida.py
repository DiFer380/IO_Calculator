"""Lectura de la tabla final, comprobación de la solución y armado de la respuesta."""

from fractions import Fraction

from backend.services.ProgLineal.comun import (
    CoefM,
    Modelo,
    OPERADORES,
    a_decimal,
    coef,
    formatear,
    formatear_expresion,
)
from backend.services.ProgLineal.estandar import (
    ARTIFICIAL,
    DECISION,
    EXCESO,
    HOLGURA,
    ETIQUETA_TIPO,
    FormaEstandar,
)
from backend.services.ProgLineal.motor import Tabla


def construir_fila_objetivo(forma: FormaEstandar, coeficiente_artificial=None):
    """Fila objetivo con la convención Z − Σcⱼxⱼ = 0 (se guardan los −cⱼ).

    `coeficiente_artificial` es el coeficiente con el que entran las artificiales:
    −M al minimizar y +M al maximizar en Gran M, y None cuando no hay penalización.
    """
    z = []
    for nombre in forma.columnas:
        tipo = forma.tipos[nombre]
        if tipo == DECISION:
            indice = forma.modelo.nombres.index(nombre)
            z.append(CoefM(-forma.modelo.objetivo[indice]))
        elif tipo == ARTIFICIAL and coeficiente_artificial is not None:
            z.append(coef(coeficiente_artificial))
        else:
            z.append(CoefM(0))
    return z


def crear_tabla(forma: FormaEstandar, z, nombre_z="Z") -> Tabla:
    return Tabla(
        columnas=list(forma.columnas),
        tipos=dict(forma.tipos),
        filas=[list(f) for f in forma.filas],
        rhs=list(forma.rhs),
        basicas=list(forma.basicas),
        z=list(z),
        z_rhs=CoefM(0),
        nombre_z=nombre_z,
    )


def leer_solucion(tabla: Tabla, forma: FormaEstandar, decimales: int):
    """Valores de todas las variables. Las no básicas valen 0."""
    modelo = forma.modelo
    variables = []
    for nombre in modelo.nombres:
        valor = tabla.valor_de(nombre) if nombre in tabla.columnas else 0
        variables.append({
            "variable": nombre,
            "valor": formatear(valor),
            "decimal": a_decimal(valor, decimales),
            "basica": nombre in tabla.basicas,
        })

    auxiliares = []
    for nombre in forma.columnas:
        tipo = forma.tipos[nombre]
        if tipo == DECISION:
            continue
        if nombre not in tabla.columnas:
            continue
        valor = tabla.valor_de(nombre)
        registro = {
            "variable": nombre,
            "tipo": tipo,
            "tipo_texto": ETIQUETA_TIPO[tipo],
            "valor": formatear(valor),
            "decimal": a_decimal(valor, decimales),
            "basica": nombre in tabla.basicas,
            "interpretacion": "",
        }
        if tipo == HOLGURA:
            registro["interpretacion"] = (
                "La restricción quedó activa: el recurso se agotó por completo."
                if valor == 0 else
                f"Sobraron {formatear(valor)} unidades del recurso."
            )
        elif tipo == EXCESO:
            registro["interpretacion"] = (
                "El mínimo se cumple justo con igualdad."
                if valor == 0 else
                f"El mínimo exigido se sobrepasa en {formatear(valor)} unidades."
            )
        auxiliares.append(registro)

    return variables, auxiliares


def valor_objetivo(modelo: Modelo, variables):
    """Recalcula Z sustituyendo en la función objetivo original."""
    total = 0
    terminos = []
    for c, dato in zip(modelo.objetivo, variables):
        valor = Fraction(dato["valor"])
        total += c * valor
        if c != 0:
            terminos.append(f"{formatear(c)}({formatear(valor)})")
    return total, " + ".join(terminos) if terminos else "0"


def comprobar(modelo: Modelo, variables, decimales: int):
    """Sustituye la solución en cada restricción original.

    El material insiste en hacer esta verificación siempre; aquí queda hecha y
    documentada fila por fila.
    """
    valores = [Fraction(v["valor"]) for v in variables]

    total, sustitucion_z = valor_objetivo(modelo, variables)
    filas = [{
        "descripcion": f"Z = {formatear_expresion(modelo.objetivo, modelo.nombres)}",
        "sustitucion": sustitucion_z,
        "resultado": formatear(total),
        "decimal": a_decimal(total, decimales),
        "cumple": True,
    }]

    for indice, restriccion in enumerate(modelo.restricciones, start=1):
        izquierda = sum(c * v for c, v in zip(restriccion.coeficientes, valores))
        piezas = [
            f"{formatear(c)}({formatear(v)})"
            for c, v in zip(restriccion.coeficientes, valores)
            if c != 0
        ]
        if restriccion.operador == "<=":
            cumple = izquierda <= restriccion.rhs
        elif restriccion.operador == ">=":
            cumple = izquierda >= restriccion.rhs
        else:
            cumple = izquierda == restriccion.rhs
        filas.append({
            "descripcion": f"Restricción {indice}",
            "sustitucion": " + ".join(piezas) if piezas else "0",
            "resultado": (
                f"{formatear(izquierda)} {OPERADORES[restriccion.operador]} "
                f"{formatear(restriccion.rhs)}"
            ),
            "decimal": a_decimal(izquierda, decimales),
            "cumple": cumple,
        })

    for dato in variables:
        if Fraction(dato["valor"]) < 0:
            filas.append({
                "descripcion": "No negatividad",
                "sustitucion": f"{dato['variable']} = {dato['valor']}",
                "resultado": "Viola xⱼ ≥ 0",
                "decimal": dato["decimal"],
                "cumple": False,
            })

    return {
        "filas": filas,
        "todo_correcto": all(f["cumple"] for f in filas),
    }


def artificiales_activas(tabla: Tabla, forma: FormaEstandar):
    """Artificiales que quedaron en la base con valor distinto de cero."""
    pendientes = []
    for nombre in forma.artificiales:
        if nombre in tabla.columnas and nombre in tabla.basicas:
            valor = tabla.valor_de(nombre)
            if valor != 0:
                pendientes.append({"variable": nombre, "valor": formatear(valor)})
    return pendientes


def texto_objetivo_despejado(modelo: Modelo, nombre_z="Z", artificiales=None, signo_m=None):
    """'Z − 5X1 − 4X2 = 0'. Los coeficientes pasan al otro lado con signo cambiado.

    Si se pasan artificiales y un signo, se agregan los términos de penalización
    de la Gran M con ese signo.
    """
    partes = []
    for c, nombre in zip(modelo.objetivo, modelo.nombres):
        if c == 0:
            continue
        magnitud = abs(c)
        cuerpo = nombre if magnitud == 1 else f"{formatear(magnitud)}{nombre}"
        partes.append(f"{'−' if c > 0 else '+'} {cuerpo}")
    for nombre in artificiales or []:
        partes.append(f"{signo_m} M{nombre}")
    cuerpo = " ".join(partes)
    return f"{nombre_z} {cuerpo} = 0".replace("  ", " ")
