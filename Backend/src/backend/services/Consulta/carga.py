from functools import lru_cache
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parents[2] / "data" / "transcripciones"

@lru_cache(maxsize=1)
def cargar_contexto() -> str:
    """Lee todas las transcripciones (.txt/.srt) y las junta en un solo texto."""
    archivos = sorted(
        p for p in DATA_DIR.glob("*") if p.suffix in {".txt", ".srt"} and p.stem != "glosario"
    )
    if not archivos:
        raise FileNotFoundError(f"No hay transcripciones en {DATA_DIR}")

    bloques = []
    for archivo in archivos:
        texto = archivo.read_text(encoding="utf-8")
        bloques.append(f"=== TRANSCRIPCIÓN: {archivo.stem} ===\n{texto}")

    glosario = DATA_DIR / "glosario.txt"
    if glosario.exists():
        bloques.append(f"=== GLOSARIO DE TÉRMINOS ===\n{glosario.read_text(encoding='utf-8')}")

    return "\n\n".join(bloques)