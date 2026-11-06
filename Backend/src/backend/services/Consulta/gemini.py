import os
import time
from google.genai import errors
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

_client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])
_MODELO = os.environ["GEMINI_MODEL"]


def consultar(pregunta, contexto, instrucciones, historial=None):
    contenidos = [
        types.Content(
            role="user" if m.rol == "usuario" else "model",
            parts=[types.Part.from_text(text=m.texto)],
        )
        for m in (historial or [])
    ]
    contenidos.append(
        types.Content(role="user", parts=[types.Part.from_text(text=pregunta)])
    )

    for intento in range(2):
        try:
            respuesta = _client.models.generate_content(
                model=_MODELO,
                contents=contenidos,
                config=types.GenerateContentConfig(
                    system_instruction=f"{instrucciones}\n\n{contexto}",
                    temperature=0.2,
                ),
            )
            return respuesta.text or "El modelo no devolvió una respuesta. Intenta reformular la pregunta."
        except errors.ServerError:
            if intento == 1:
                raise
            time.sleep(2)