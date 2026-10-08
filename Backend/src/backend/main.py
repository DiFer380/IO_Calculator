from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routers import colas, progLineal, cpm

app = FastAPI(title="Calculag API")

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
app.include_router(cpm.router)