from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from backend.routers import colas, progLineal, inventarios, transportes, markov, cpm, consulta

app = FastAPI(title="Calculag API")


@app.exception_handler(RequestValidationError)
async def manejar_error_validacion(request: Request, exc: RequestValidationError):
    mensajes = []
    for error in exc.errors():
        campo = ".".join(str(parte) for parte in error["loc"] if parte not in ("body", "query", "path"))
        mensaje = error["msg"]
        mensajes.append(f"{campo}: {mensaje}" if campo else mensaje)
    return JSONResponse(status_code=422, content={"detail": "; ".join(mensajes)})

origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://calculag.onrender.com"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def hola():
    return { "Hola": "mundo" }

app.include_router(colas.router)
app.include_router(progLineal.router)
app.include_router(inventarios.router)
app.include_router(transportes.router)
app.include_router(markov.router)
app.include_router(cpm.router)
app.include_router(consulta.router)
