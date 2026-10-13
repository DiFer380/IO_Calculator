from fractions import Fraction
from typing import Iterable, Sequence


Numero = int | float | str | Fraction


def _fraccion(valor: Numero) -> Fraction:
    if isinstance(valor, Fraction):
        return valor
    return Fraction(str(valor))


class Matriz:
    def __init__(self, filas: Sequence[Sequence[Numero]]):
        if not filas:
            raise ValueError("La matriz no puede estar vacía.")

        cantidad_columnas = len(filas[0])
        if cantidad_columnas == 0:
            raise ValueError("La matriz debe tener al menos una columna.")
        if any(len(fila) != cantidad_columnas for fila in filas):
            raise ValueError("Todas las filas deben tener la misma longitud.")

        self.valores = [
            [_fraccion(valor) for valor in fila]
            for fila in filas
        ]
        self.filas = len(self.valores)
        self.columnas = cantidad_columnas

    @classmethod
    def identidad(cls, orden: int) -> "Matriz":
        if orden <= 0:
            raise ValueError("El orden debe ser positivo.")

        return cls([
            [1 if fila == columna else 0 for columna in range(orden)]
            for fila in range(orden)
        ])

    def __mul__(self, otra: "Matriz") -> "Matriz":
        """Multiplica dos matrices compatibles."""
        if self.columnas != otra.filas:
            raise ValueError(
                f"No se pueden multiplicar matrices de "
                f"{self.filas}x{self.columnas} y "
                f"{otra.filas}x{otra.columnas}."
            )

        resultado = []
        for i in range(self.filas):
            fila = []
            for j in range(otra.columnas):
                valor = sum(
                    self.valores[i][k] * otra.valores[k][j]
                    for k in range(self.columnas)
                )
                fila.append(valor)
            resultado.append(fila)

        return Matriz(resultado)

    def __sub__(self, otra: "Matriz") -> "Matriz":
        """Resta otra matriz: self - otra."""
        if self.filas != otra.filas or self.columnas != otra.columnas:
            raise ValueError(
                "Las matrices deben tener las mismas dimensiones "
                "para restarse."
            )

        resultado = [
            [
                self.valores[i][j] - otra.valores[i][j]
                for j in range(self.columnas)
            ]
            for i in range(self.filas)
        ]

        return Matriz(resultado)

    def multiplicar_vector_fila(
        self,
        vector: Iterable[Numero],
    ) -> list[Fraction]:
        """Multiplica un vector fila por la matriz: vP."""
        vector = [_fraccion(valor) for valor in vector]

        if len(vector) != self.filas:
            raise ValueError(
                "El tamaño del vector debe coincidir con "
                "la cantidad de filas de la matriz."
            )

        return [
            sum(
                vector[i] * self.valores[i][j]
                for i in range(self.filas)
            )
            for j in range(self.columnas)
        ]

    def potencia(self, exponente: int) -> "Matriz":
        """Calcula una potencia entera no negativa."""
        if self.filas != self.columnas:
            raise ValueError("Solo se puede elevar una matriz cuadrada.")
        if not isinstance(exponente, int) or isinstance(exponente, bool):
            raise TypeError("El exponente debe ser un número entero.")
        if exponente < 0:
            raise ValueError("El exponente debe ser no negativo.")

        resultado = Matriz.identidad(self.filas)
        base = self
        n = exponente

        while n > 0:
            if n % 2 == 1:
                resultado = resultado * base
            base = base * base
            n //= 2

        return resultado

    def inversa(self) -> "Matriz":
        """Calcula la inversa con eliminación de Gauss-Jordan."""
        if self.filas != self.columnas:
            raise ValueError("Solo se puede invertir una matriz cuadrada.")

        n = self.filas
        identidad = Matriz.identidad(n)
        aumentada = [
            self.valores[i][:] + identidad.valores[i][:]
            for i in range(n)
        ]

        for columna in range(n):
            fila_pivote = next(
                (
                    fila
                    for fila in range(columna, n)
                    if aumentada[fila][columna] != 0
                ),
                None,
            )
            if fila_pivote is None:
                raise ValueError("La matriz no tiene inversa.")

            aumentada[columna], aumentada[fila_pivote] = (
                aumentada[fila_pivote],
                aumentada[columna],
            )

            pivote = aumentada[columna][columna]
            aumentada[columna] = [
                valor / pivote for valor in aumentada[columna]
            ]

            for fila in range(n):
                if fila == columna:
                    continue

                factor = aumentada[fila][columna]
                aumentada[fila] = [
                    aumentada[fila][j] - factor * aumentada[columna][j]
                    for j in range(2 * n)
                ]

        return Matriz([fila[n:] for fila in aumentada])

    def distribucion_estable(self) -> list[Fraction]:
        """
        Resuelve pi P = pi y suma(pi) = 1.

        Devuelve la distribución estacionaria si es única.
        """
        if self.filas != self.columnas:
            raise ValueError(
                "La matriz de transición debe ser cuadrada."
            )

        n = self.filas

        # Comprueba que sea una matriz de transición:
        # entradas no negativas y cada fila suma 1.
        for i, fila in enumerate(self.valores):
            if any(valor < 0 for valor in fila):
                raise ValueError(
                    f"La fila {i + 1} contiene una probabilidad negativa."
                )
            if sum(fila) != 1:
                raise ValueError(
                    f"La fila {i + 1} debe sumar 1."
                )

        # Construye las ecuaciones pi P = pi.
        # La última ecuación se reemplaza por suma(pi) = 1,
        # porque una de las ecuaciones de pi P = pi es redundante.
        sistema = []

        for j in range(n - 1):
            coeficientes = [
                self.valores[i][j] - (1 if i == j else 0)
                for i in range(n)
            ]
            sistema.append(coeficientes + [Fraction(0)])

        sistema.append([Fraction(1) for _ in range(n)] + [Fraction(1)])

        # Resuelve el sistema por Gauss-Jordan.
        for columna in range(n):
            fila_pivote = next(
                (
                    fila
                    for fila in range(columna, n)
                    if sistema[fila][columna] != 0
                ),
                None,
            )

            if fila_pivote is None:
                raise ValueError(
                    "La distribución estacionaria no es única; la cadena puede tener varias clases cerradas."
                )

            sistema[columna], sistema[fila_pivote] = (
                sistema[fila_pivote],
                sistema[columna],
            )

            pivote = sistema[columna][columna]
            sistema[columna] = [
                valor / pivote for valor in sistema[columna]
            ]

            for fila in range(n):
                if fila == columna:
                    continue

                factor = sistema[fila][columna]
                sistema[fila] = [
                    sistema[fila][j] - factor * sistema[columna][j]
                    for j in range(n + 1)
                ]

        return [sistema[i][n] for i in range(n)]

    @staticmethod
    def a_decimales(
        valores: Iterable[Numero],
        decimales: int = 4,
    ) -> list[float]:
        """Convierte valores exactos a decimales para la respuesta de API."""
        return [
            round(float(_fraccion(valor)), decimales)
            for valor in valores
        ]

    def como_lista(self) -> list[list[Fraction]]:
        """Devuelve los valores internos exactos."""
        return [fila[:] for fila in self.valores]
