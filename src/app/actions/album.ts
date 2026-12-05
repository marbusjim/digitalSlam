"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { getSupabaseAdmin, validateCoursePin } from "@/lib/supabase-admin";
import { ALBUM_BUCKET, leerPaginaAlbum, rutasFoto } from "@/lib/album";
import { cerrarSesionAlbum, crearSesionAlbum, tieneSesionAlbum } from "@/lib/album-session";
import type { PaginaAlbum } from "@/types/album";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SIN_SESION = "Tu acceso al álbum venció. Recarga la página e ingresa el PIN.";

type Resultado<T = object> = ({ ok: true } & T) | { ok: false; error: string };

function fallo(err: unknown): { ok: false; error: string } {
  return { ok: false, error: err instanceof Error ? err.message : "Error inesperado en el servidor." };
}

export async function entrarAlbum(pin: string): Promise<Resultado> {
  try {
    if (!validateCoursePin(pin) || !(await crearSesionAlbum())) {
      return { ok: false, error: "El PIN del curso es incorrecto." };
    }
    revalidatePath("/album");
    return { ok: true };
  } catch (err) {
    return fallo(err);
  }
}

export async function salirAlbum(): Promise<Resultado> {
  try {
    await cerrarSesionAlbum();
    revalidatePath("/album");
    return { ok: true };
  } catch (err) {
    return fallo(err);
  }
}

export async function prepararSubida(): Promise<
  Resultado<{ id: string; foto: { path: string; token: string }; miniatura: { path: string; token: string } }>
> {
  try {
    if (!(await tieneSesionAlbum())) return { ok: false, error: SIN_SESION };

    const id = randomUUID();
    const { path, thumbPath } = rutasFoto(id);
    const bucket = getSupabaseAdmin().storage.from(ALBUM_BUCKET);
    const [foto, miniatura] = await Promise.all([
      bucket.createSignedUploadUrl(path),
      bucket.createSignedUploadUrl(thumbPath),
    ]);
    if (foto.error) return { ok: false, error: `No se pudo preparar la subida: ${foto.error.message}` };
    if (miniatura.error) return { ok: false, error: `No se pudo preparar la subida: ${miniatura.error.message}` };

    return {
      ok: true,
      id,
      foto: { path, token: foto.data.token },
      miniatura: { path: thumbPath, token: miniatura.data.token },
    };
  } catch (err) {
    return fallo(err);
  }
}

export async function confirmarSubida(id: string, autorNombre: string): Promise<Resultado> {
  try {
    if (!(await tieneSesionAlbum())) return { ok: false, error: SIN_SESION };

    const autor = autorNombre.trim().slice(0, 80);
    if (!autor) return { ok: false, error: "Por favor escribe tu nombre." };
    if (!UUID_REGEX.test(id)) return { ok: false, error: "Foto inválida." };

    const supabaseAdmin = getSupabaseAdmin();
    const { path, thumbPath } = rutasFoto(id);
    const bucket = supabaseAdmin.storage.from(ALBUM_BUCKET);
    const [foto, miniatura] = await Promise.all([bucket.exists(path), bucket.exists(thumbPath)]);
    if (!foto.data || !miniatura.data) {
      return { ok: false, error: "La foto no llegó completa. Intenta de nuevo." };
    }

    const { error } = await supabaseAdmin
      .from("album_fotos")
      .insert({ id, path, thumb_path: thumbPath, autor_nombre: autor });
    if (error) return { ok: false, error: `No se pudo guardar la foto: ${error.message}` };

    revalidatePath("/album");
    return { ok: true };
  } catch (err) {
    return fallo(err);
  }
}

export async function enlaceDescarga(id: string): Promise<Resultado<{ url: string }>> {
  try {
    if (!(await tieneSesionAlbum())) return { ok: false, error: SIN_SESION };
    if (!UUID_REGEX.test(id)) return { ok: false, error: "Foto inválida." };

    const supabaseAdmin = getSupabaseAdmin();
    const { data: foto, error } = await supabaseAdmin
      .from("album_fotos")
      .select("path, created_at")
      .eq("id", id)
      .single();
    if (error) return { ok: false, error: "No se encontró la foto." };

    const nombre = `album-curso-${foto.created_at.slice(0, 10)}-${id.slice(0, 4)}.jpg`;
    const { data, error: firmaError } = await supabaseAdmin.storage
      .from(ALBUM_BUCKET)
      .createSignedUrl(foto.path, 60, { download: nombre });
    if (firmaError) return { ok: false, error: `No se pudo descargar: ${firmaError.message}` };

    return { ok: true, url: data.signedUrl };
  } catch (err) {
    return fallo(err);
  }
}

export async function listarFotosAdmin(pin: string, pagina: number): Promise<Resultado<{ album: PaginaAlbum }>> {
  try {
    if (!validateCoursePin(pin)) return { ok: false, error: "PIN incorrecto." };
    return { ok: true, album: await leerPaginaAlbum(pagina) };
  } catch (err) {
    return fallo(err);
  }
}

export async function eliminarFoto(id: string, pin: string): Promise<Resultado> {
  try {
    if (!validateCoursePin(pin)) return { ok: false, error: "PIN incorrecto." };
    if (!UUID_REGEX.test(id)) return { ok: false, error: "Foto inválida." };

    const supabaseAdmin = getSupabaseAdmin();
    const { path, thumbPath } = rutasFoto(id);

    // Primero los archivos: si falla, la fila queda y se puede reintentar
    const { error: storageError } = await supabaseAdmin.storage
      .from(ALBUM_BUCKET)
      .remove([path, thumbPath]);
    if (storageError) return { ok: false, error: `No se pudo borrar el archivo: ${storageError.message}` };

    const { error } = await supabaseAdmin.from("album_fotos").delete().eq("id", id);
    if (error) return { ok: false, error: `No se pudo eliminar la foto: ${error.message}` };

    revalidatePath("/album");
    return { ok: true };
  } catch (err) {
    return fallo(err);
  }
}
