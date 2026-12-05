"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Download, ImagePlus, Lock, LogOut, X } from "lucide-react";
import {
  confirmarSubida,
  enlaceDescarga,
  entrarAlbum,
  prepararSubida,
  salirAlbum,
} from "@/app/actions/album";
import { redimensionarJpeg } from "@/lib/image";
import { getSupabaseClient } from "@/lib/supabase";
import type { FotoAlbum, PaginaAlbum } from "@/types/album";

export function AlbumPinForm() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const entrar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      const res = await entrarAlbum(pin);
      if (!res.ok) setError(res.error);
      else router.refresh();
    } catch {
      setError("Error al verificar el PIN.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <form onSubmit={entrar} className="bg-white rounded-3xl shadow-lg p-8 border border-[#0F2A4A]/10 text-center">
        <div className="w-14 h-14 rounded-full bg-[#FACC15] text-[#0F2A4A] flex items-center justify-center mx-auto mb-4 shadow-sm">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#0F2A4A] mb-1">Álbum del curso</h1>
        <p className="text-sm text-[#4d4632] mb-6">Ingresa el PIN del curso para ver, subir y descargar fotos.</p>
        <input type="password" required aria-label="PIN del curso" value={pin} onChange={(e) => setPin(e.target.value)}
          placeholder="PIN del curso"
          className="w-full px-4 py-3 rounded-2xl bg-[#f2f4f6] text-center text-base font-bold tracking-widest text-[#0F2A4A] focus:ring-2 focus:ring-[#FACC15] mb-4" />
        {error && <p role="alert" className="text-sm font-bold text-[#93000a] bg-[#ffdad6] px-3 py-2 rounded-xl mb-4">{error}</p>}
        <button type="submit" disabled={enviando}
          className="w-full py-3 rounded-full bg-[#0F2A4A] text-white font-bold text-sm hover:bg-[#304869] active:scale-95 disabled:opacity-60 transition-all cursor-pointer">
          {enviando ? "Verificando..." : "Ver el álbum"}
        </button>
      </form>
    </div>
  );
}

async function subirFoto(file: File, autor: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("El álbum no está configurado.");

  const foto = await redimensionarJpeg(file, 1600, 0.8);
  const miniatura = await redimensionarJpeg(file, 400, 0.75);

  const permiso = await prepararSubida();
  if (!permiso.ok) throw new Error(permiso.error);

  // Directo del navegador a Storage: los archivos no pasan por el servidor de la app
  for (const [destino, blob] of [[permiso.foto, foto], [permiso.miniatura, miniatura]] as const) {
    const { error } = await supabase.storage
      .from("album")
      .uploadToSignedUrl(destino.path, destino.token, blob, { contentType: "image/jpeg" });
    if (error) throw new Error(error.message);
  }

  const res = await confirmarSubida(permiso.id, autor);
  if (!res.ok) throw new Error(res.error);
}

export function AlbumClient({ album }: { album: PaginaAlbum }) {
  const router = useRouter();
  // Se lee de las props, sin copia en estado, para que router.refresh() actualice la lista
  const { fotos, total, pagina, totalPaginas } = album;
  const [autor, setAutor] = useState("");
  const [progreso, setProgreso] = useState<string | null>(null);
  const [errores, setErrores] = useState<string[]>([]);
  const [aviso, setAviso] = useState<string | null>(null);
  const [abiertaId, setAbiertaId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cerrarVisor = useCallback(() => setAbiertaId(null), []);
  const indiceAbierta = fotos.findIndex((f) => f.id === abiertaId);

  const subir = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const archivos = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (archivos.length === 0) return;

    setErrores([]);
    setAviso(null);
    const fallidas: string[] = [];
    for (const [i, file] of archivos.entries()) {
      setProgreso(`Subiendo ${i + 1} de ${archivos.length}...`);
      try {
        await subirFoto(file, autor);
      } catch (err) {
        fallidas.push(`${file.name}: ${err instanceof Error ? err.message : "no se pudo subir."}`);
      }
    }
    setProgreso(null);
    setErrores(fallidas);
    const subidas = archivos.length - fallidas.length;
    if (subidas > 0) {
      setAviso(subidas === 1 ? "Se subió 1 foto." : `Se subieron ${subidas} fotos.`);
      // Las fotos nuevas aparecen en la primera página
      if (pagina > 1) router.push("/album");
      router.refresh();
    }
  };

  const salir = async () => {
    await salirAlbum();
    router.refresh();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-[#0F2A4A] text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Álbum del curso</h1>
          <p className="text-sm text-[#d4e3ff] mt-1">{total === 1 ? "1 foto" : `${total} fotos`}</p>
        </div>
        <button type="button" onClick={salir}
          className="self-start inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold text-[#d4e3ff] hover:bg-[#304869] cursor-pointer">
          <LogOut className="w-4 h-4" />
          Salir
        </button>
      </div>

      <div className="bg-white rounded-3xl shadow-md p-6 border border-[#0F2A4A]/8 space-y-3">
        <label htmlFor="album-autor" className="block text-sm font-bold text-[#0F2A4A]">Tu nombre *</label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input id="album-autor" type="text" maxLength={80} value={autor} onChange={(e) => setAutor(e.target.value)}
            placeholder="Ej. Mamá de Mateo"
            className="flex-1 px-4 py-3 rounded-2xl bg-[#f2f4f6] text-sm focus:ring-2 focus:ring-[#FACC15]" />
          <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={subir} className="hidden" />
          <button type="button" onClick={() => fileInputRef.current?.click()} disabled={!autor.trim() || progreso !== null}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#0F2A4A] text-white text-sm font-bold hover:bg-[#304869] disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed">
            <ImagePlus className="w-4 h-4 text-[#FACC15]" />
            {progreso ?? "Subir fotos"}
          </button>
        </div>
        <p className="text-xs text-[#4d4632]">
          Escribe tu nombre y elige una o varias fotos. Se guardan en tamaño reducido: conserva tus originales.
        </p>
        {aviso && <p role="status" className="text-sm font-bold text-[#006876]">{aviso}</p>}
        {errores.length > 0 && (
          <ul role="alert" className="text-sm font-bold text-[#93000a] bg-[#ffdad6] px-3 py-2 rounded-xl">
            {errores.map((msg, i) => <li key={i}>{msg}</li>)}
          </ul>
        )}
      </div>

      {fotos.length === 0 ? (
        <p className="text-center text-sm text-[#4d4632] py-12">Todavía no hay fotos. ¡Sube la primera!</p>
      ) : (
        <ul className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
          {fotos.map((f) => (
            <li key={f.id}>
              <button type="button" onClick={() => setAbiertaId(f.id)} aria-label={`Ver foto de ${f.autorNombre}`}
                className="block w-full aspect-square rounded-2xl overflow-hidden bg-[#f2f4f6] cursor-pointer">
                <img src={f.thumbUrl} alt="" loading="lazy" className="w-full h-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {totalPaginas > 1 && (
        <nav aria-label="Páginas del álbum" className="flex items-center justify-center gap-4 text-sm font-bold text-[#0F2A4A]">
          {pagina > 1 && (
            <Link href={`/album?pagina=${pagina - 1}`} className="inline-flex items-center gap-1 hover:underline">
              <ChevronLeft className="w-4 h-4" /> Anterior
            </Link>
          )}
          <span>Página {pagina} de {totalPaginas}</span>
          {pagina < totalPaginas && (
            <Link href={`/album?pagina=${pagina + 1}`} className="inline-flex items-center gap-1 hover:underline">
              Siguiente <ChevronRight className="w-4 h-4" />
            </Link>
          )}
        </nav>
      )}

      {indiceAbierta >= 0 && (
        <Visor fotos={fotos} indice={indiceAbierta} onCambiar={setAbiertaId} onCerrar={cerrarVisor} />
      )}
    </div>
  );
}

const DESLIZAMIENTO_MINIMO_PX = 50;

function Visor({
  fotos,
  indice,
  onCambiar,
  onCerrar,
}: {
  fotos: FotoAlbum[];
  indice: number;
  onCambiar: (id: string) => void;
  onCerrar: () => void;
}) {
  const foto = fotos[indice];
  const anterior = fotos[indice - 1];
  const siguiente = fotos[indice + 1];
  const toque = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCerrar();
      else if (e.key === "ArrowLeft" && anterior) onCambiar(anterior.id);
      else if (e.key === "ArrowRight" && siguiente) onCambiar(siguiente.id);
    };
    window.addEventListener("keydown", alPulsar);
    return () => window.removeEventListener("keydown", alPulsar);
  }, [anterior, siguiente, onCambiar, onCerrar]);

  // Precargar las vecinas para que el cambio sea inmediato
  useEffect(() => {
    for (const vecina of [anterior, siguiente]) {
      if (vecina) new Image().src = vecina.url;
    }
  }, [anterior, siguiente]);

  // Con dos dedos se está haciendo zoom: no cuenta como deslizamiento
  const alTocar = (e: React.TouchEvent) => {
    toque.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  };

  const alSoltar = (e: React.TouchEvent) => {
    if (!toque.current) return;
    const dx = e.changedTouches[0].clientX - toque.current.x;
    const dy = e.changedTouches[0].clientY - toque.current.y;
    toque.current = null;
    if (Math.abs(dx) < DESLIZAMIENTO_MINIMO_PX || Math.abs(dx) < Math.abs(dy)) return;
    const destino = dx < 0 ? siguiente : anterior;
    if (destino) onCambiar(destino.id);
  };

  const flecha =
    "absolute top-1/2 -translate-y-1/2 p-2 sm:p-3 rounded-full bg-black/50 text-white hover:bg-black/70 cursor-pointer";

  return (
    <div role="dialog" aria-modal="true" aria-label={`Foto de ${foto.autorNombre}`}
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-3 bg-black/90 p-4">
      <button type="button" autoFocus onClick={onCerrar} aria-label="Cerrar"
        className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white hover:bg-white/30 cursor-pointer">
        <X className="w-5 h-5" />
      </button>

      <div className="relative w-full h-[65vh] flex items-center justify-center" onTouchStart={alTocar} onTouchEnd={alSoltar}>
        <img key={foto.id} src={foto.url} alt={`Foto subida por ${foto.autorNombre}`} className="max-h-full max-w-full object-contain rounded-xl" />
        {anterior && (
          <button type="button" onClick={() => onCambiar(anterior.id)} aria-label="Foto anterior" className={`${flecha} left-0`}>
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}
        {siguiente && (
          <button type="button" onClick={() => onCambiar(siguiente.id)} aria-label="Foto siguiente" className={`${flecha} right-0`}>
            <ChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>

      <p className="text-sm text-white text-center">Subida por {foto.autorNombre}</p>
      <p aria-live="polite" className="text-xs font-bold text-white/70">{indice + 1} de {fotos.length}</p>
      {/* La key reinicia el estado de la descarga al cambiar de foto */}
      <BotonDescarga key={foto.id} fotoId={foto.id} />
      <p className="text-xs text-white/70 text-center">En iPhone, para guardarla en el carrete mantén pulsada la foto.</p>
    </div>
  );
}

function BotonDescarga({ fotoId }: { fotoId: string }) {
  const [descargando, setDescargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const descargar = async () => {
    setError(null);
    setDescargando(true);
    try {
      const res = await enlaceDescarga(fotoId);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      // El enlace responde como adjunto, así que no abandona la página
      const a = document.createElement("a");
      a.href = res.url;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {
      setError("Error de conexión al descargar.");
    } finally {
      setDescargando(false);
    }
  };

  return (
    <>
      <button type="button" onClick={descargar} disabled={descargando}
        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FACC15] text-[#0F2A4A] text-sm font-bold disabled:opacity-60 cursor-pointer">
        <Download className="w-4 h-4" />
        {descargando ? "Preparando..." : "Descargar"}
      </button>
      {error && <p role="alert" className="text-sm font-bold text-[#ffdad6]">{error}</p>}
    </>
  );
}
