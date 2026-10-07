from .optimizacion import optimizar


def resolver(asignacion, basicas, costos):
    return optimizar(asignacion, basicas, costos, metodo="multiplicadores")
