"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Brush,
  Camera,
  CheckCircle2,
  FileDown,
  ImagePlus,
  Lock,
  Palette,
  Rocket,
  School,
  Send,
  Sparkles,
  Star,
  Trash2,
  Utensils,
  X,
} from "lucide-react";
import { DrawingCanvas } from "@/components/DrawingCanvas";
import { crearEntradaSlam, eliminarEntradaSlam } from "@/app/actions/slam";
import type { EntradaSlam, Perfil } from "@/types/slam";

interface ProfileViewClientProps {
  perfil: Perfil;
  initialEntradas: EntradaSlam[];
}

type MediaTab = "dibujar" | "foto";

async function compressToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1200;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) { height = Math.round(height * maxDim / width); width = maxDim; }
        else { width = Math.round(width * maxDim / height); height = maxDim; }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width; canvas.height = height;
      canvas.getContext("2d")!.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("No se pudo cargar la imagen.")); };
    img.src = url;
  });
}

export function ProfileViewClient({ perfil, initialEntradas }: ProfileViewClientProps) {
  const router = useRouter();
  const [entradas, setEntradas] = useState<EntradaSlam[]>(initialEntradas);

  // Formulario de entrada
  const [autorNombre, setAutorNombre] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [pin, setPin] = useState("");
  const [mediaTab, setMediaTab] = useState<MediaTab>("dibujar");
  const [dibujoBase64, setDibujoBase64] = useState<string | null>(null);
  const [fotoBase64, setFotoBase64] = useState<string | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [resetCanvasSignal, setResetCanvasSignal] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Eliminar entrada
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pinEliminar, setPinEliminar] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingLoading, setDeletingLoading] = useState(false);

  const [procesandoFoto, setProcesandoFoto] = useState(false);

  const mediaBase64 = mediaTab === "dibujar" ? dibujoBase64 : fotoBase64;
  // Solo se publica la pestaña abierta: avisar si la otra tiene contenido
  const mediaDescartada =
    mediaTab === "dibujar" ? fotoBase64 && "foto" : dibujoBase64 && "dibujo";

  const handleFileSelect = async (file: File) => {
    setProcesandoFoto(true);
    try {
      const b64 = await compressToBase64(file);
      setFotoBase64(b64);
      setFotoPreview(b64);
      setErrorMsg(null);
    } catch {
      setErrorMsg("No se pudo procesar la imagen. Intenta con otra foto.");
    } finally {
      setProcesandoFoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);

    try {
      const result = await crearEntradaSlam({
        perfilId: perfil.id,
        perfilSlug: perfil.slug,
        autorNombre,
        mensaje,
        dibujoBase64: mediaBase64,
        pin,
      });

      if (!result.ok || !result.entrada) {
        setErrorMsg(result.error ?? "No se pudo publicar el recuerdo.");
        return;
      }

      setEntradas((prev) => [result.entrada!, ...prev]);
      setAutorNombre("");
      setMensaje("");
      setDibujoBase64(null);
      setFotoBase64(null);
      setFotoPreview(null);
      setResetCanvasSignal((n) => n + 1);
      setSuccessMsg("¡Tu recuerdo quedó guardado en el muro!");
      router.refresh();
    } catch {
      setErrorMsg("Error de conexión al publicar el recuerdo.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteClick = (id: string) => {
    setDeletingId(id);
    setPinEliminar("");
    setDeleteError(null);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    setDeletingLoading(true);
    setDeleteError(null);
    try {
      const res = await eliminarEntradaSlam(deletingId, perfil.slug, pinEliminar);
      if (!res.ok) {
        setDeleteError(res.error ?? "No se pudo eliminar.");
        return;
      }
      setEntradas((prev) => prev.filter((e) => e.id !== deletingId));
      setDeletingId(null);
      router.refresh();
    } catch {
      setDeleteError("Error de conexión al eliminar.");
    } finally {
      setDeletingLoading(false);
    }
  };

  const firstName = perfil.nombre_completo.split(" ")[0];
  const isProfesor = perfil.rol === "Profesor";

  return (
    <div className="print-sheet-wrapper max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="print-a4-frame">
        <div className="print-a4-inner">

          {/* Modal de confirmación de eliminación */}
          {deletingId && (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="titulo-eliminar"
              onKeyDown={(e) => { if (e.key === "Escape") setDeletingId(null); }}
              className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
              <div className="bg-white rounded-3xl shadow-2xl p-7 max-w-sm w-full border border-[#0F2A4A]/10">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Trash2 className="w-5 h-5 text-[#ba1a1a]" />
                    <h3 id="titulo-eliminar" className="font-display text-lg font-bold text-[#0F2A4A]">
                      Eliminar recuerdo
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeletingId(null)}
                    aria-label="Cerrar"
                    className="text-[#4d4632] hover:text-[#0F2A4A] p-1 rounded-full cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <p className="text-sm text-[#4d4632] mb-4">
                  Ingresa el <strong>PIN del curso</strong> para confirmar la eliminación de este recuerdo. Esta acción no se puede deshacer.
                </p>
                <input
                  type="password"
                  autoFocus
                  aria-label="PIN del curso"
                  value={pinEliminar}
                  onChange={(e) => setPinEliminar(e.target.value)}
                  placeholder="PIN del curso"
                  className="w-full px-4 py-3 rounded-2xl bg-[#f2f4f6] text-sm text-center font-bold tracking-widest text-[#0F2A4A] focus:ring-2 focus:ring-[#FACC15] mb-3"
                />
                {deleteError && (
                  <p role="alert" className="text-xs font-bold text-[#93000a] bg-[#ffdad6] px-3 py-2 rounded-xl mb-3">
                    {deleteError}
                  </p>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDeletingId(null)}
                    className="flex-1 py-2.5 rounded-full border border-[#0F2A4A]/20 text-sm font-bold text-[#4d4632] hover:bg-[#f2f4f6] transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteConfirm}
                    disabled={!pinEliminar || deletingLoading}
                    className="flex-1 py-2.5 rounded-full bg-[#ba1a1a] text-white text-sm font-bold hover:opacity-90 active:scale-95 disabled:opacity-50 transition-all cursor-pointer"
                  >
                    {deletingLoading ? "Eliminando..." : "Eliminar"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Encabezado institucional para PDF */}
          <div className="hidden print:flex items-center justify-between mb-4 pb-3 border-b border-[#0F2A4A]/15">
            <div className="flex items-center gap-2.5">
              <img src="/logo-hs.png" alt="Hughes Schools" className="h-10 w-auto object-contain" />
              <div>
                <p className="font-display font-bold text-sm text-[#0F2A4A]">Kinder Yellow Slam Book</p>
                <p className="text-[11px] uppercase tracking-widest text-[#4d4632]">Anuario Escolar · Promoción 2026</p>
              </div>
            </div>
          </div>

          {/* Volver */}
          <div className="no-print mb-4">
            <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F2A4A] hover:text-[#304869] transition-colors">
              <ArrowLeft className="w-4 h-4" />
              Volver al Directorio
            </Link>
          </div>

          {/* 1. Banner */}
          <section className="no-print relative w-full h-40 sm:h-56 rounded-3xl overflow-hidden bg-[#0F2A4A] shadow-md">
            <svg aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="xMidYMid slice" viewBox="0 0 1200 300">
              <circle cx="90" cy="60" fill="#FACC15" opacity="0.9" r="14" />
              <circle cx="240" cy="210" fill="#33e4ff" opacity="0.7" r="9" />
              <circle cx="1080" cy="75" fill="#FACC15" opacity="0.85" r="18" />
              <circle cx="940" cy="220" fill="#ffe083" opacity="0.75" r="10" />
              <polygon fill="#FACC15" points="180,45 198,80 162,80" transform="rotate(18 180 65)" />
              <path fill="#FACC15" d="M320 65 L327 83 L346 83 L331 94 L336 112 L320 101 L304 112 L309 94 L294 83 L313 83 Z" />
            </svg>
            <div className="relative z-10 h-full flex items-start justify-between p-5 sm:p-8">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#304869]/85 text-[#ffe083] text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                Anuario Escolar · 2026
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[#d4e3ff] text-xs font-bold">
                <School className="w-4 h-4" />
                Kínder Promoción 2026
              </span>
            </div>
          </section>

          {/* 2. Tarjeta Central de Perfil */}
          <section className="relative z-20 -mt-16 sm:-mt-20 print:mt-0 px-1 sm:px-6 print:px-0">
            <div className="bg-white rounded-3xl shadow-xl print:shadow-none print:bg-[#f2f4f6]/60 p-6 sm:p-8 print:p-4 border border-[#0F2A4A]/8">
              <div className="flex flex-col md:flex-row items-center md:items-end justify-between gap-6">
                <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
                  <div className="relative -mt-16 sm:-mt-20 print:mt-0 shrink-0">
                    <div className="w-28 h-28 sm:w-36 sm:h-36 print:w-28 print:h-28 rounded-full p-1.5 bg-[#FACC15] shadow-lg">
                      {perfil.foto_url ? (
                        <img src={perfil.foto_url} alt={perfil.nombre_completo} className="w-full h-full rounded-full object-cover bg-[#eceef0]" />
                      ) : (
                        <div className="w-full h-full rounded-full bg-[#d4e3ff] text-[#0F2A4A] flex items-center justify-center font-display text-4xl font-bold">
                          {perfil.nombre_completo.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <span className="no-print absolute bottom-1 right-1 w-9 h-9 rounded-full bg-[#0F2A4A] text-[#FACC15] flex items-center justify-center shadow-md">
                      <Star className="w-4 h-4 fill-current" />
                    </span>
                  </div>
                  <div className="flex flex-col items-center sm:items-start gap-1.5 min-w-0">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F2A4A] tracking-tight">{perfil.nombre_completo}</h1>
                      <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-[#FACC15] text-[#231b00] text-xs font-bold uppercase tracking-wider">{perfil.rol}</span>
                    </div>
                    {perfil.apodo && <p className="text-base text-[#4d4632] italic">“{perfil.apodo}”</p>}
                  </div>
                </div>
                <div className="no-print shrink-0 w-full md:w-auto flex flex-col items-center md:items-stretch gap-2">
                  <a href="#firmar"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#0F2A4A] text-white text-sm font-bold shadow-md hover:bg-[#304869] active:scale-95 transition-all">
                    <Brush className="w-4 h-4 text-[#FACC15]" />
                    Dejar un recuerdo
                  </a>
                  <button type="button" onClick={() => window.print()}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full border-2 border-[#0F2A4A]/25 text-[#0F2A4A] text-sm font-bold hover:bg-[#f2f4f6] active:scale-95 transition-all cursor-pointer">
                    <FileDown className="w-4 h-4" />
                    Exportar Perfil en PDF
                  </button>
                </div>
              </div>

              {/* 3 Mini-Tarjetas */}
              <div className={`grid grid-cols-2 gap-3 sm:gap-4 mt-7 print:mt-4 ${isProfesor ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
                <div className="bg-[#d4e3ff]/50 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-full bg-[#33e4ff]/40 text-[#006876] flex items-center justify-center shrink-0"><Palette className="w-5 h-5" /></div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#304869] uppercase tracking-wider">Mi color favorito</p>
                    <p className="font-bold text-[#0F2A4A] break-words">{perfil.color_favorito || "Por descubrir"}</p>
                  </div>
                </div>
                <div className="bg-[#ffe083]/50 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-full bg-[#FACC15] text-[#231b00] flex items-center justify-center shrink-0"><Utensils className="w-5 h-5" /></div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#574500] uppercase tracking-wider">Mi comida favorita</p>
                    <p className="font-bold text-[#231b00] break-words">{perfil.comida_favorita || "Por descubrir"}</p>
                  </div>
                </div>
                <div className={`bg-[#a0efff]/45 rounded-2xl p-4 flex gap-3.5 ${isProfesor ? "items-start col-span-2" : "items-center col-span-2 sm:col-span-1"}`}>
                  <div className="w-11 h-11 rounded-full bg-[#0F2A4A] text-[#FACC15] flex items-center justify-center shrink-0"><Rocket className="w-5 h-5" /></div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#004e59] uppercase tracking-wider">{isProfesor ? "Deseo para el curso" : "Cuando sea grande"}</p>
                    <p className="font-bold text-[#001f25] whitespace-pre-line break-words">{perfil.sueno_futuro || "Por descubrir"}</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Muro de Recuerdos */}
          <section id="muro" className="mt-8 print:mt-6 px-1 sm:px-6 print:px-0 print:pb-2">
            <div className="print-keep-with-next flex items-center justify-between mb-6 print:mb-4">
              <div>
                <span className="text-xs font-bold text-[#006876] uppercase tracking-wider">Muro de Recuerdos</span>
                <h2 className="font-display text-2xl font-bold text-[#0F2A4A] mt-0.5">Mensajes y Dibujos Recibidos</h2>
              </div>
              <span className="inline-flex items-center whitespace-nowrap px-3.5 py-1 rounded-full bg-[#FACC15] text-[#231b00] text-sm font-bold">
                {entradas.length} {entradas.length === 1 ? "recuerdo" : "recuerdos"}
              </span>
            </div>

            {entradas.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-[#0F2A4A]/10">
                <p className="text-[#4d4632] text-sm">Todavía no hay dedicatorias para {firstName}. ¡Sé el primero en dejar tu huella!</p>
              </div>
            ) : (
              <div className="columns-1 md:columns-2 print:columns-auto gap-5 space-y-5">
                {entradas.map((entrada, index) => {
                  const hasMedia = Boolean(entrada.dibujo_url);
                  const isStickyYellow = !hasMedia && index % 2 === 0;

                  if (!hasMedia) {
                    return (
                      <article key={entrada.id}
                        className={`print-card break-inside-avoid rounded-2xl shadow-md p-6 flex flex-col gap-3 relative ${isStickyYellow ? "bg-[#ffe083] text-[#231b00] rotate-1 print:rotate-0" : "bg-[#d4e3ff] text-[#001c3a] -rotate-1 print:rotate-0"}`}>
                        <div className={`no-print w-5 h-5 rounded-full shadow-sm mx-auto -mt-8 flex items-center justify-center ${isStickyYellow ? "bg-[#ba1a1a]" : "bg-[#0F2A4A]"}`}>
                          <div className="w-2 h-2 rounded-full bg-white/80" />
                        </div>
                        {entrada.mensaje && (
                          <p className="text-base leading-relaxed font-medium whitespace-pre-line break-words">“{entrada.mensaje}”</p>
                        )}
                        <div className="flex items-center justify-between pt-2 border-t border-black/10">
                          <span className="font-display font-bold text-base">{entrada.autor_nombre}</span>
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-white/75 text-[#0F2A4A] text-xs font-bold">Dedicatoria</span>
                            <button type="button" onClick={() => handleDeleteClick(entrada.id)}
                              className="no-print p-1.5 rounded-full bg-black/10 hover:bg-[#ba1a1a] hover:text-white text-current transition-colors cursor-pointer"
                              title="Eliminar recuerdo" aria-label={`Eliminar recuerdo de ${entrada.autor_nombre}`}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  }

                  return (
                    <article key={entrada.id}
                      className="print-card break-inside-avoid bg-white rounded-2xl shadow-md p-4 flex flex-col gap-3 relative border border-[#0F2A4A]/8">
                      <div className={`no-print w-16 h-4 rounded-xs mx-auto -mt-6 shadow-xs ${index % 2 === 0 ? "bg-[#FACC15]/85 -rotate-2" : "bg-[#a0efff]/85 rotate-2"}`} />
                      <div className="w-full rounded-xl bg-[#f8fafc] border border-[#0F2A4A]/10 overflow-hidden p-1.5">
                        <img src={entrada.dibujo_url!} alt={`Imagen de ${entrada.autor_nombre}`}
                          className="w-full max-h-60 print:max-h-48 object-contain mx-auto rounded-lg" />
                      </div>
                      {entrada.mensaje && (
                        <p className="text-sm sm:text-base text-[#191c1e] leading-relaxed whitespace-pre-line break-words">“{entrada.mensaje}”</p>
                      )}
                      <div className="flex items-center justify-between pt-1.5 border-t border-[#0F2A4A]/8">
                        <span className="font-display font-bold text-base text-[#0F2A4A]">{entrada.autor_nombre}</span>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#d4e3ff] text-[#0F2A4A] text-xs font-bold">Recuerdo</span>
                          <button type="button" onClick={() => handleDeleteClick(entrada.id)}
                            className="no-print p-1.5 rounded-full bg-[#f2f4f6] hover:bg-[#ba1a1a] hover:text-white text-[#4d4632] transition-colors cursor-pointer"
                            title="Eliminar recuerdo" aria-label={`Eliminar recuerdo de ${entrada.autor_nombre}`}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* 4. Formulario "Deja tu huella" */}
          <section id="firmar" className="no-print mt-10 pb-8 px-1 sm:px-6">
            <form onSubmit={handleSubmit} className="bg-white rounded-3xl shadow-md p-6 sm:p-8 border border-[#0F2A4A]/8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
                <div>
                  <span className="text-xs font-bold text-[#006876] uppercase tracking-wider">Libro de Firmas</span>
                  <h2 className="font-display text-2xl font-bold text-[#0F2A4A] mt-0.5">Deja tu huella</h2>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#ffe083] text-[#231b00] text-xs font-bold self-start sm:self-auto">
                  <Brush className="w-3.5 h-3.5" />
                  Mensaje + Dibujo o Foto
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Columna izquierda: texto + nombre + PIN */}
                <div className="lg:col-span-5 flex flex-col gap-4">
                  <div>
                    <label htmlFor="autorNombre" className="block text-sm font-bold text-[#0F2A4A] mb-1.5">Tu nombre</label>
                    <input id="autorNombre" type="text" required autoComplete="name" value={autorNombre} onChange={(e) => setAutorNombre(e.target.value)}
                      placeholder="Ej. Sofía M., Maestra Elena..."
                      className="w-full px-4 py-3 rounded-2xl bg-[#f2f4f6] text-sm text-[#191c1e] placeholder:text-[#5f5844] focus:ring-2 focus:ring-[#FACC15] focus:bg-white transition-all" />
                  </div>
                  <div className="flex-1 flex flex-col">
                    <label htmlFor="mensaje" className="block text-sm font-bold text-[#0F2A4A] mb-1.5">Mensaje para {firstName}</label>
                    <textarea id="mensaje" rows={4} value={mensaje} onChange={(e) => setMensaje(e.target.value)}
                      placeholder={`Escribe un recuerdo bonito para ${firstName}...`}
                      className="w-full flex-1 px-4 py-3 rounded-2xl bg-[#f2f4f6] text-sm text-[#191c1e] placeholder:text-[#5f5844] resize-none focus:ring-2 focus:ring-[#FACC15] focus:bg-white transition-all" />
                  </div>
                  <div>
                    <label htmlFor="pinCurso" className="flex items-center gap-1.5 text-sm font-bold text-[#0F2A4A] mb-1.5">
                      <Lock className="w-3.5 h-3.5 text-[#006876]" />
                      PIN del curso
                    </label>
                    <input id="pinCurso" type="password" required value={pin} onChange={(e) => setPin(e.target.value)}
                      placeholder="Ingresa el PIN compartido con padres"
                      className="w-full px-4 py-3 rounded-2xl bg-[#f2f4f6] text-sm text-[#191c1e] placeholder:text-[#5f5844] focus:ring-2 focus:ring-[#FACC15] focus:bg-white transition-all" />
                  </div>
                </div>

                {/* Columna derecha: Dibujar / Foto tabs */}
                <div className="lg:col-span-7 flex flex-col gap-3">
                  {/* Tabs */}
                  <div className="flex gap-1 bg-[#f2f4f6] p-1 rounded-2xl w-fit">
                    <button type="button" onClick={() => setMediaTab("dibujar")}
                      aria-pressed={mediaTab === "dibujar"}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${mediaTab === "dibujar" ? "bg-white text-[#0F2A4A] shadow-sm ring-2 ring-[#0F2A4A]" : "text-[#4d4632] hover:text-[#0F2A4A]"}`}>
                      <Brush className="w-4 h-4" />
                      Dibujar
                    </button>
                    <button type="button" onClick={() => setMediaTab("foto")}
                      aria-pressed={mediaTab === "foto"}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${mediaTab === "foto" ? "bg-white text-[#0F2A4A] shadow-sm ring-2 ring-[#0F2A4A]" : "text-[#4d4632] hover:text-[#0F2A4A]"}`}>
                      <Camera className="w-4 h-4" />
                      Foto / Cámara
                    </button>
                  </div>

                  {/* Panel Dibujar */}
                  {/* Siempre montado: si se desmonta, el lienzo vuelve en blanco pero el dibujo sigue guardado */}
                  <div className={mediaTab === "dibujar" ? undefined : "hidden"}>
                    {/* Cambiar la key tras publicar reinicia lienzo e historial */}
                    <DrawingCanvas key={resetCanvasSignal} onChange={setDibujoBase64} />
                  </div>

                  {/* Panel Foto / Cámara */}
                  {mediaTab === "foto" && (
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-wrap gap-2">
                        {/* Galería */}
                        <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#d4e3ff] text-[#0F2A4A] text-sm font-bold cursor-pointer hover:brightness-95 transition-all relative focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-[#0F2A4A]">
                          <ImagePlus className="w-4 h-4" />
                          Subir foto
                          <input ref={fileInputRef} type="file" accept="image/*" className="sr-only"
                            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileSelect(f); e.target.value = ""; }} />
                        </label>
                        {/* Cámara directa en móvil */}
                        <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#a0efff]/60 text-[#004e59] text-sm font-bold cursor-pointer hover:brightness-95 transition-all relative focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-[#0F2A4A]">
                          <Camera className="w-4 h-4" />
                          Tomar foto
                          <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="sr-only"
                            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileSelect(f); e.target.value = ""; }} />
                        </label>
                        {fotoPreview && (
                          <button type="button" onClick={() => { setFotoBase64(null); setFotoPreview(null); }}
                            className="inline-flex items-center gap-1 px-3 py-2.5 rounded-2xl bg-[#ffdad6] text-[#93000a] text-sm font-bold cursor-pointer hover:opacity-90 transition-opacity">
                            <X className="w-4 h-4" />
                            Quitar
                          </button>
                        )}
                      </div>
                      {/* Preview */}
                      <div className="relative w-full h-56 sm:h-64 rounded-2xl bg-[#f2f4f6] border-2 border-dashed border-[#0F2A4A]/20 overflow-hidden flex items-center justify-center">
                        {fotoPreview ? (
                          <img src={fotoPreview} alt="Vista previa" className="w-full h-full object-contain" />
                        ) : (
                          <div className="text-center text-[#5f5844] text-sm space-y-2">
                            <Camera className="w-8 h-8 mx-auto text-[#0F2A4A]/30" />
                            <p>Sube una foto o toma una con la cámara</p>
                            <p className="text-xs text-[#5f5844]">La foto se ajusta automáticamente</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  {mediaDescartada && (
                    <p role="status" className="text-xs font-bold text-[#231b00] bg-[#ffe083] px-3 py-2 rounded-xl">
                      Solo se publica lo de la pestaña abierta: tu {mediaDescartada} no se incluirá.
                    </p>
                  )}
                </div>
              </div>

              {errorMsg && (
                <div role="alert" className="mt-4 p-3 rounded-xl bg-[#ffdad6] text-[#93000a] text-sm font-bold">{errorMsg}</div>
              )}
              <div role="status">
                {successMsg && (
                  <div className="mt-4 p-3 rounded-xl bg-[#d4e3ff] text-[#0F2A4A] text-sm font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#006876]" />
                    {successMsg}
                    <a href="#muro" className="ml-auto underline whitespace-nowrap">Ver en el muro</a>
                  </div>
                )}
              </div>

              <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-[#4d4632]">Incluye tu nombre, el PIN y al menos un mensaje, dibujo o foto.</p>
                <button type="submit" disabled={isSubmitting || procesandoFoto}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#0F2A4A] text-white text-sm font-bold shadow-md hover:bg-[#304869] active:scale-95 disabled:opacity-60 transition-all cursor-pointer">
                  <Send className="w-4 h-4 text-[#FACC15]" />
                  {isSubmitting ? "Guardando recuerdo..." : procesandoFoto ? "Procesando foto..." : "Publicar Recuerdo"}
                </button>
              </div>
            </form>
          </section>

          {/* Pie para PDF */}
          <footer className="print-keep-with-previous hidden print:flex items-center justify-between mt-6 pt-3 border-t border-[#0F2A4A]/15 text-xs text-[#4d4632]">
            <span>Kinder Yellow Slam Book · Edición Impresa</span>
            <span>{perfil.nombre_completo} · Promoción 2026</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
