from backend.services.Consulta.carga import cargar_contexto
from backend.services.Consulta.gemini import _client, _MODELO

n = _client.models.count_tokens(model=_MODELO, contents=cargar_contexto())
print(n.total_tokens)