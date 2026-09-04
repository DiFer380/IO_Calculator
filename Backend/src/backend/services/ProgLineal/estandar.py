"""Conversión del modelo a forma estándar.

Regla del curso, una fila a la vez:

    ≤   →  sumar una variable de holgura   (S)      sirve de básica inicial
    ≥   →  restar una de exceso (S) y sumar una artificial (A)
    =   →  sumar una variable artificial   (A)

El contador de S es único y corrido entre holguras y excesos (S1, S2, S3...),
igual que en el material; el de A lleva su propia numeración.
"""

from dataclasses import dataclass, field

from backend.services.ProgLineal.comun import (
    Modelo,
    formatear,
    formatear_restriccion,
)

DECISION = "decision"
HOLGURA = "holgura"
EXCESO = "exceso"
ARTIFICIAL = "artificial"

ETIQUETA_TIPO = {
    DECISION: "variable de decisión",
    HOLGURA: "holgura",
    EXCESO: "exceso",
    ARTIFICIAL: "artificial",
}


@dataclass
class FormaEstandar:
    modelo: Modelo
    columnas: list = field(default_factory=list)
    tipos: dict = field(default_factory=dict)
    filas: list = field(default_factory=list)
    rhs: list = field(default_factory=list)
    basicas: list = field(default_factory=list)
    artificiales: list = field(default_factory=list)
    detalle: list = field(default_factory=list)

    @property
    def n_decision(self) -> int:
        return len(self.modelo.nombres)

    def indice(self, columna: str) -> int:
        return self.columnas.index(columna)

    def columnas_de(self, tipo: str) -> list:
        return [c for c in self.columnas if self.tipos[c] == tipo]


def requiere_artificiales(modelo: Modelo) -> bool:
    """True si alguna restricción es ≥ o =, que es cuando no hay base identidad."""
    return any(r.operador in (">=", "=") for r in modelo.restricciones)


def construir_forma_estandar(modelo: Modelo) -> FormaEstandar:
    """Arma la matriz de restricciones ya con holguras, excesos y artificiales."""
    forma = FormaEstandar(modelo=modelo)

    # Primero las columnas de decisión, luego las auxiliares en orden de aparición
    for nombre in modelo.nombres:
        forma.columnas.append(nombre)
        forma.tipos[nombre] = DECISION

    contador_s = 0
    contador_a = 0
    auxiliares_por_fila = []

    for restriccion in modelo.restricciones:
        agregadas = []
        if restriccion.operador == "<=":
            contador_s += 1
            nombre = f"S{contador_s}"
            agregadas.append((nombre, HOLGURA, 1))
        elif restriccion.operador == ">=":
            contador_s += 1
            agregadas.append((f"S{contador_s}", EXCESO, -1))
            contador_a += 1
            agregadas.append((f"A{contador_a}", ARTIFICIAL, 1))
        else:  # '='
            contador_a += 1
            agregadas.append((f"A{contador_a}", ARTIFICIAL, 1))
        auxiliares_por_fila.append(agregadas)

    # Las columnas se agrupan por tipo (decisión, luego holguras/excesos, luego
    # artificiales) para que la tabla quede con el mismo orden que en el material.
    for nombre, tipo, _ in (a for fila in auxiliares_por_fila for a in fila):
        if tipo == ARTIFICIAL:
            continue
        forma.columnas.append(nombre)
        forma.tipos[nombre] = tipo
    for nombre, tipo, _ in (a for fila in auxiliares_por_fila for a in fila):
        if tipo != ARTIFICIAL:
            continue
        forma.columnas.append(nombre)
        forma.tipos[nombre] = tipo
        forma.artificiales.append(nombre)

    ancho = len(forma.columnas)

    for indice, (restriccion, agregadas) in enumerate(
        zip(modelo.restricciones, auxiliares_por_fila), start=1
    ):
        fila = [0] * ancho
        for j, valor in enumerate(restriccion.coeficientes):
            fila[j] = valor
        for nombre, _, signo in agregadas:
            fila[forma.indice(nombre)] = signo
        forma.filas.append(fila)
        forma.rhs.append(restriccion.rhs)

        # La básica inicial es la columna que trae un +1 aislado: la holgura en
        # las ≤ y la artificial en las ≥ y las =. La de exceso entra con −1, así
        # que no puede formar parte de la identidad.
        basica = next(n for n, t, s in agregadas if s == 1)
        forma.basicas.append(basica)

        forma.detalle.append({
            "numero": indice,
            "original": formatear_restriccion(restriccion, modelo.nombres),
            "operador": restriccion.operador,
            "agregadas": [
                {
                    "variable": nombre,
                    "tipo": tipo,
                    "tipo_texto": ETIQUETA_TIPO[tipo],
                    "signo": "+" if signo == 1 else "−",
                }
                for nombre, tipo, signo in agregadas
            ],
            "ecuacion": ecuacion_texto(fila, forma.columnas, restriccion.rhs),
            "basica_inicial": basica,
        })

    return forma


def ecuacion_texto(fila, columnas, rhs) -> str:
    """'2X1 + X2 + S1 = 90' a partir de una fila de la matriz."""
    partes = []
    for valor, nombre in zip(fila, columnas):
        if valor == 0:
            continue
        magnitud = abs(valor)
        cuerpo = nombre if magnitud == 1 else f"{formatear(magnitud)}{nombre}"
        if not partes:
            partes.append(f"-{cuerpo}" if valor < 0 else cuerpo)
        else:
            partes.append(f"{'-' if valor < 0 else '+'} {cuerpo}")
    izquierda = " ".join(partes) if partes else "0"
    return f"{izquierda} = {formatear(rhs)}"
