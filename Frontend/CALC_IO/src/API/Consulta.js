import { API_URL } from "../utils/Api";

export async function consultar(pregunta, historial = []) {
    const res = await fetch(`${API_URL}/api/consulta`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pregunta}),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.detail ?? "Error al consultar");
    return data.respuesta;
}