// Vista detalle de módulo - basada en el diseño de las páginas de módulo
// (Nutrición, Imagen Personal, Cuidado de la Piel, Comunicación Asertiva).
// El contenido sale de Supabase: tabla modulos (por slug) y sus recursos.

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { obtenerModuloPorSlug } from "../services/modulos";
import { registrarVisualizacion } from "../services/metricas";

const ROSA = "#d63384";
const TEXTO = "#664455";

// ---------- Avance de la usuaria (guardado solo en este navegador) ----------
function leerAvance(moduloId) {
    try {
        const guardado = JSON.parse(localStorage.getItem(`avance_${moduloId}`));
        return { vistos: guardado?.vistos || [], descargados: guardado?.descargados || [] };
    } catch {
        return { vistos: [], descargados: [] };
    }
}

function guardarAvance(moduloId, avance) {
    try {
        localStorage.setItem(`avance_${moduloId}`, JSON.stringify(avance));
    } catch {
        // Navegación privada o almacenamiento bloqueado: el avance no se guarda
    }
}

// ---------- Piezas visuales ----------
function Pestana({ activa, onClick, children }) {
    return (
        <button
            onClick={onClick}
            className="font-semibold transition-all duration-300 whitespace-nowrap pb-1"
            style={{
                color: activa ? ROSA : TEXTO,
                borderBottom: activa ? `3px solid ${ROSA}` : "3px solid transparent",
            }}
        >
            {children}
        </button>
    );
}

function TarjetaRecurso({ children }) {
    return (
        <div className="bg-white border border-pink-100 rounded-2xl p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
            {children}
        </div>
    );
}

function SinContenido({ texto }) {
    return (
        <div className="mt-8 text-center py-10 rounded-2xl border border-dashed border-pink-200" style={{ color: TEXTO }}>
            <p className="text-4xl mb-2">🌸</p>
            <p>{texto}</p>
        </div>
    );
}

function BarraProgreso({ porcentaje }) {
    return (
        <div className="w-full rounded-full h-3" style={{ backgroundColor: "#FDE6F0" }}>
            <div
                className="h-3 rounded-full transition-all duration-500"
                style={{ width: `${porcentaje}%`, backgroundColor: ROSA }}
            ></div>
        </div>
    );
}

export default function ModuloDetalle() {
    const { slug } = useParams();
    const navigate = useNavigate();

    const [modulo, setModulo] = useState(null);
    const [estado, setEstado] = useState("cargando"); // cargando | listo | no-encontrado | error
    const [activeTab, setActiveTab] = useState("videos");
    const [videoAbierto, setVideoAbierto] = useState(null);
    const [avance, setAvance] = useState({ vistos: [], descargados: [] });

    useEffect(() => {
        let activo = true;
        obtenerModuloPorSlug(slug).then(({ ok, data }) => {
            if (!activo) return;
            if (!ok) return setEstado("error");
            if (!data) return setEstado("no-encontrado");
            setModulo(data);
            setAvance(leerAvance(data.id));
            setEstado("listo");
        });
        return () => {
            activo = false;
        };
    }, [slug]);

    const recursos = modulo?.recursos || [];
    const videos = recursos.filter((r) => r.tipo === "video");
    const pdfs = recursos.filter((r) => r.tipo === "pdf");
    const imagenes = recursos.filter((r) => r.tipo === "imagen");

    const marcar = (lista, recurso) => {
        if (avance[lista].includes(recurso.id)) return;
        registrarVisualizacion(recurso.id);
        const nuevo = { ...avance, [lista]: [...avance[lista], recurso.id] };
        setAvance(nuevo);
        guardarAvance(modulo.id, nuevo);
    };

    // Solo cuentan recursos que siguen existiendo en el módulo
    const videosVistos = videos.filter((v) => avance.vistos.includes(v.id)).length;
    const guiasDescargadas = pdfs.filter((p) => avance.descargados.includes(p.id)).length;
    const totalAvance = videos.length + pdfs.length;
    const porcentajeVideos = videos.length ? Math.round((videosVistos / videos.length) * 100) : 0;
    const porcentajeGeneral = totalAvance ? Math.round(((videosVistos + guiasDescargadas) / totalAvance) * 100) : 0;

    return (
        <div className="min-h-screen p-4 sm:p-8" style={{ backgroundColor: "#fdf5f0" }}>
            <div className="max-w-5xl mx-auto bg-white rounded-2xl shadow-lg p-5 sm:p-8">

                {/* Botón volver */}
                <button
                    onClick={() => navigate("/modulos")}
                    className="mb-6 font-semibold"
                    style={{ color: ROSA }}
                >
                    ← Volver a módulos
                </button>

                {estado === "cargando" && (
                    <p className="py-16 text-center" style={{ color: TEXTO }}>Cargando módulo...</p>
                )}

                {(estado === "no-encontrado" || estado === "error") && (
                    <div className="py-16 text-center">
                        <p className="text-5xl mb-4">🔎</p>
                        <h1 className="text-2xl font-bold" style={{ color: ROSA }}>
                            {estado === "error" ? "No pudimos cargar el módulo" : "Este módulo no existe"}
                        </h1>
                        <p className="mt-2" style={{ color: TEXTO }}>
                            {estado === "error"
                                ? "Revisa tu conexión e inténtalo de nuevo."
                                : "Puede que lo hayan movido o eliminado."}
                        </p>
                    </div>
                )}

                {estado === "listo" && (
                    <>
                        {/* Título */}
                        <h1 className="text-3xl sm:text-4xl font-bold" style={{ color: ROSA }}>
                            {modulo.titulo}
                        </h1>

                        {/* Descripción */}
                        {modulo.descripcion && (
                            <p className="mt-3" style={{ color: TEXTO, fontSize: "17px", lineHeight: "1.8" }}>
                                {modulo.descripcion}
                            </p>
                        )}

                        {/* Barra de progreso */}
                        {videos.length > 0 && (
                            <div className="mt-8">
                                <div className="flex justify-between text-sm mb-2">
                                    <span style={{ color: TEXTO }}>Progreso del módulo</span>
                                    <span style={{ color: ROSA }}>
                                        {videosVistos} de {videos.length} video{videos.length === 1 ? "" : "s"}
                                    </span>
                                </div>
                                <BarraProgreso porcentaje={porcentajeVideos} />
                            </div>
                        )}

                        {/* Pestañas */}
                        <div className="flex gap-6 sm:gap-8 mt-8 border-b border-pink-100 pb-3 text-base sm:text-lg overflow-x-auto">
                            <Pestana activa={activeTab === "videos"} onClick={() => setActiveTab("videos")}>
                                🎥 Videos
                            </Pestana>
                            <Pestana activa={activeTab === "pdf"} onClick={() => setActiveTab("pdf")}>
                                📄 Guías PDF
                            </Pestana>
                            {imagenes.length > 0 && (
                                <Pestana activa={activeTab === "imagenes"} onClick={() => setActiveTab("imagenes")}>
                                    🖼️ Imágenes
                                </Pestana>
                            )}
                            <Pestana activa={activeTab === "avance"} onClick={() => setActiveTab("avance")}>
                                📊 Mi avance
                            </Pestana>
                        </div>

                        {/* VIDEOS */}
                        {activeTab === "videos" &&
                            (videos.length === 0 ? (
                                <SinContenido texto="Muy pronto encontrarás videos en este módulo." />
                            ) : (
                                <div className="mt-8 space-y-4">
                                    {videos.map((v, i) => (
                                        <TarjetaRecurso key={v.id}>
                                            <div className="flex items-start justify-between gap-3">
                                                <h3 style={{ color: ROSA }} className="text-lg font-bold">
                                                    🎬 {v.titulo || `Video ${i + 1}`}
                                                </h3>
                                                {avance.vistos.includes(v.id) && (
                                                    <span className="text-xs font-semibold px-3 py-1 rounded-full shrink-0" style={{ backgroundColor: "#FDE6F0", color: ROSA }}>
                                                        ✓ Visto
                                                    </span>
                                                )}
                                            </div>
                                            {v.descripcion && <p style={{ color: TEXTO }}>{v.descripcion}</p>}

                                            {videoAbierto === v.id ? (
                                                <video
                                                    src={v.url_archivo}
                                                    controls
                                                    autoPlay
                                                    playsInline
                                                    onPlay={() => marcar("vistos", v)}
                                                    className="mt-4 w-full rounded-xl bg-black max-h-[70vh]"
                                                />
                                            ) : (
                                                <button
                                                    onClick={() => setVideoAbierto(v.id)}
                                                    className="mt-4 px-5 py-2 rounded-xl text-white font-semibold shadow-md hover:shadow-lg hover:scale-105 transition-all duration-300"
                                                    style={{ backgroundColor: ROSA }}
                                                >
                                                    ▶ Ver video
                                                </button>
                                            )}
                                        </TarjetaRecurso>
                                    ))}
                                </div>
                            ))}

                        {/* PDFs */}
                        {activeTab === "pdf" &&
                            (pdfs.length === 0 ? (
                                <SinContenido texto="Muy pronto encontrarás guías descargables en este módulo." />
                            ) : (
                                <div className="mt-8 space-y-4">
                                    {pdfs.map((p) => (
                                        <TarjetaRecurso key={p.id}>
                                            <div className="flex items-start justify-between gap-3">
                                                <h3 className="text-lg font-bold" style={{ color: ROSA }}>
                                                    📄 {p.titulo}
                                                </h3>
                                                {avance.descargados.includes(p.id) && (
                                                    <span className="text-xs font-semibold px-3 py-1 rounded-full shrink-0" style={{ backgroundColor: "#FDE6F0", color: ROSA }}>
                                                        ✓ Descargada
                                                    </span>
                                                )}
                                            </div>
                                            {p.descripcion && (
                                                <p className="mt-2" style={{ color: TEXTO }}>{p.descripcion}</p>
                                            )}
                                            <a
                                                href={p.url_archivo}
                                                target="_blank"
                                                rel="noreferrer"
                                                onClick={() => marcar("descargados", p)}
                                                className="inline-block mt-4 px-5 py-2 rounded-xl text-white font-semibold shadow-md hover:shadow-lg hover:scale-105 transition-all duration-300"
                                                style={{ backgroundColor: ROSA }}
                                            >
                                                📥 Descargar PDF
                                            </a>
                                        </TarjetaRecurso>
                                    ))}
                                </div>
                            ))}

                        {/* IMÁGENES */}
                        {activeTab === "imagenes" && (
                            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {imagenes.map((img) => (
                                    <a
                                        key={img.id}
                                        href={img.url_archivo}
                                        target="_blank"
                                        rel="noreferrer"
                                        onClick={() => registrarVisualizacion(img.id)}
                                        className="block bg-white border border-pink-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                                    >
                                        <img src={img.url_archivo} alt={img.titulo} loading="lazy" className="w-full aspect-[4/3] object-contain bg-[#fdf5f0]" />
                                        <div className="p-4">
                                            <h3 className="font-bold" style={{ color: ROSA }}>{img.titulo}</h3>
                                            {img.descripcion && (
                                                <p className="text-sm mt-1" style={{ color: TEXTO }}>{img.descripcion}</p>
                                            )}
                                        </div>
                                    </a>
                                ))}
                            </div>
                        )}

                        {/* MI AVANCE */}
                        {activeTab === "avance" && (
                            <div className="mt-8 bg-white rounded-xl shadow-sm border border-pink-100 p-6">
                                <h2 className="text-2xl font-bold" style={{ color: ROSA }}>Mi avance</h2>

                                <p className="mt-4" style={{ color: TEXTO }}>Videos vistos:</p>
                                <p className="font-semibold">{videosVistos} / {videos.length}</p>

                                <p className="mt-4" style={{ color: TEXTO }}>Guías descargadas:</p>
                                <p className="font-semibold">{guiasDescargadas} / {pdfs.length}</p>

                                <div className="mt-6">
                                    <div className="flex justify-between text-sm mb-2" style={{ color: TEXTO }}>
                                        <span>Progreso general</span>
                                        <span>{porcentajeGeneral}%</span>
                                    </div>
                                    <BarraProgreso porcentaje={porcentajeGeneral} />
                                </div>

                                <p className="text-xs mt-4" style={{ color: "#9a7f8c" }}>
                                    Tu avance se guarda en este dispositivo.
                                </p>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
