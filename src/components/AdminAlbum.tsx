"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { eliminarFoto, listarFotosAdmin } from "@/app/actions/album";
import type { PaginaAlbum } from "@/types/album";

export function AdminAlbum({ pin }: { pin: string }) {
  const [album, setAlbum] = useState<PaginaAlbum | null>(null);
  const [pagina, setPagina] = useState(1);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [porBorrar, setPorBorrar] = useState<string | null>(null);
  const [borrando, setBorrando] = useState(false);

  useEffect(() => {
    let vigente = true;
    listarFotosAdmin(pin, pagina)
      .then((res) => {
        if (!vigente) return;
        if (res.ok) setAlbum(res.album);
        else setError(res.error);
      })
      .catch(() => {
        if (vigente) setError("Error de conexión al cargar el álbum.");
      });
    return () => {
      vigente = false;
    };
  }, [pin, pagina, version]);

  const borrar = async (id: string) => {
    setBorrando(true);
    setError(null);
    try {
      const res = await eliminarFoto(id, pin);
      if (!res.ok) setError(res.error);
      else {
        setPorBorrar(null);
        setVersion((v) => v + 1);
      }
    } catch {
      setError("Error de conexión al eliminar.");
    } finally {
      setBorrando(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl shadow-md p-6 border border-[#0F2A4A]/8 space-y-4">
      <h2 className="font-display text-xl font-bold text-[#0F2A4A]">
        Fotos del álbum{album ? ` (${album.total})` : ""}
      </h2>
      {error && <p role="alert" className="text-sm font-bold text-[#93000a] bg-[#ffdad6] px-3 py-2 rounded-xl">{error}</p>}
      {!album && !error && <p className="text-sm text-[#4d4632]">Cargando...</p>}
      {album && album.total === 0 && <p className="text-sm text-[#4d4632]">Todavía no hay fotos.</p>}

      {album && (
        <ul className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {album.fotos.map((f) => (
            <li key={f.id} className="space-y-1">
              <img src={f.thumbUrl} alt={`Foto de ${f.autorNombre}`} loading="lazy" className="w-full aspect-square object-cover rounded-2xl bg-[#f2f4f6]" />
              <p className="text-xs text-[#4d4632] truncate">{f.autorNombre}</p>
              {porBorrar === f.id ? (
                <div className="flex gap-1">
                  <button type="button" onClick={() => borrar(f.id)} disabled={borrando}
                    className="flex-1 py-1.5 rounded-full bg-[#ba1a1a] text-white text-xs font-bold disabled:opacity-50 cursor-pointer">
                    {borrando ? "..." : "Confirmar"}
                  </button>
                  <button type="button" onClick={() => setPorBorrar(null)} disabled={borrando}
                    className="flex-1 py-1.5 rounded-full border border-[#0F2A4A]/20 text-xs font-bold text-[#4d4632] cursor-pointer">
                    No
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => setPorBorrar(f.id)}
                  className="w-full inline-flex items-center justify-center gap-1 py-1.5 rounded-full bg-[#ffdad6] text-[#93000a] text-xs font-bold cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" /> Borrar
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {album && album.totalPaginas > 1 && (
        <div className="flex items-center justify-center gap-4 text-sm font-bold text-[#0F2A4A]">
          <button type="button" disabled={album.pagina <= 1} onClick={() => setPagina(album.pagina - 1)} className="disabled:opacity-40 cursor-pointer">Anterior</button>
          <span>Página {album.pagina} de {album.totalPaginas}</span>
          <button type="button" disabled={album.pagina >= album.totalPaginas} onClick={() => setPagina(album.pagina + 1)} className="disabled:opacity-40 cursor-pointer">Siguiente</button>
        </div>
      )}
    </div>
  );
}
