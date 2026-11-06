import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

import { consultar } from "../../API/Consulta";
import "./Buscador.css";

const MAX_HISTORIAL = 6;

export default function Buscador() {
    const [abierto, setAbierto] = useState(false);
    const [mensajes, setMensajes] = useState([]); // { rol, texto, error? }
    const [pregunta, setPregunta] = useState("");
    const [cargando, setCargando] = useState(false);
    const finRef = useRef(null);

    useEffect(() => {
        finRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [mensajes, cargando, abierto]);

    async function enviar(e) {
        e.preventDefault();
        const texto = pregunta.trim();
        if (texto.length < 3 || cargando) return;

        const historial = mensajes
        .filter((m) => !m.error)
        .slice(-MAX_HISTORIAL)
        .map(({ rol, texto }) => ({ rol, texto }));

        setMensajes((prev) => [...prev, { rol: "usuario", texto }]);
        setPregunta("");
        setCargando(true);
        try {
        const respuesta = await consultar(texto, historial);
        setMensajes((prev) => [...prev, { rol: "asistente", texto: respuesta }]);
        } catch (err) {
        setMensajes((prev) => [
            ...prev,
            { rol: "asistente", texto: err.message || "Error inesperado", error: true },
        ]);
        } finally {
        setCargando(false);
        }
    }

    return (
        <div className="chat">
        {abierto && (
            <div className="chat-panel" role="dialog" aria-label="Consulta sobre simulación">
            <header className="chat-header">
                <span>Consulta de simulación</span>
                <div className="chat-header-acciones">
                {mensajes.length > 0 && (
                    <button type="button" onClick={() => setMensajes([])} title="Limpiar conversación">
                    Limpiar
                    </button>
                )}
                <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar">
                    ×
                </button>
                </div>
            </header>

            <div className="chat-mensajes">
                {mensajes.length === 0 && (
                <p className="chat-vacio">
                    Pregunta lo que necesites sobre simulación. Respondo con base en el material de las clases.
                </p>
                )}
                {mensajes.map((m, i) => (
                <div key={i} className={`chat-burbuja ${m.rol}${m.error ? " error" : ""}`}>
                    {m.rol === "asistente" && !m.error ? (
                    <ReactMarkdown remarkPlugins={[ remarkMath ]} rehypePlugins={[rehypeKatex]}>{m.texto}</ReactMarkdown>
                    ) : (
                    m.texto
                    )}
                </div>
                ))}
                {cargando && <div className="chat-burbuja asistente pensando">Buscando…</div>}
                <div ref={finRef} />
            </div>

            <form className="chat-form" onSubmit={enviar}>
                <input
                type="text"
                value={pregunta}
                onChange={(e) => setPregunta(e.target.value)}
                placeholder="Escribe tu pregunta…"
                maxLength={1000}
                />
                <button type="submit" disabled={cargando || pregunta.trim().length < 3}>
                Enviar
                </button>
            </form>
            </div>
        )}

        <button
            type="button"
            className="chat-fab"
            onClick={() => setAbierto((a) => !a)}
            title="Consultar sobre simulación"
            aria-label="Abrir consulta sobre simulación"
        >
            {abierto ? "×" : "?"}
        </button>
        </div>
    );
}