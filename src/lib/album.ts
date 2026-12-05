import "server-only";
import { getSupabaseAdmin } from "./supabase-admin";
import type { PaginaAlbum } from "@/types/album";

export const ALBUM_BUCKET = "album";
const FOTOS_POR_PAGINA = 48;
const VIGENCIA_ENLACE_SEGUNDOS = 60 * 60;

export function rutasFoto(id: string) {
  return { path: `fotos/${id}.jpg`, thumbPath: `miniaturas/${id}.jpg` };
}

// No comprueba permisos: quien la llame debe validar la cookie o el PIN.
export async function leerPaginaAlbum(paginaPedida: number): Promise<PaginaAlbum> {
  const supabaseAdmin = getSupabaseAdmin();

  const { count, error: countError } = await supabaseAdmin
    .from("album_fotos")
    .select("id", { count: "exact", head: true });
  if (countError) throw new Error(`No se pudo leer el álbum: ${countError.message}`);

  const total = count ?? 0;
  const totalPaginas = Math.max(1, Math.ceil(total / FOTOS_POR_PAGINA));
  const pagina = Math.min(Math.max(1, Math.trunc(paginaPedida) || 1), totalPaginas);
  if (total === 0) return { fotos: [], total, pagina, totalPaginas };

  const desde = (pagina - 1) * FOTOS_POR_PAGINA;
  const { data, error } = await supabaseAdmin
    .from("album_fotos")
    .select("*")
    .order("created_at", { ascending: false })
    .range(desde, desde + FOTOS_POR_PAGINA - 1);
  if (error) throw new Error(`No se pudo leer el álbum: ${error.message}`);

  const { data: firmados, error: firmaError } = await supabaseAdmin.storage
    .from(ALBUM_BUCKET)
    .createSignedUrls(
      data.flatMap((f) => [f.path, f.thumb_path]),
      VIGENCIA_ENLACE_SEGUNDOS
    );
  if (firmaError) throw new Error(`No se pudieron abrir las fotos: ${firmaError.message}`);

  const urls = new Map(firmados.map((f) => [f.path, f.signedUrl]));

  return {
    fotos: data.map((f) => ({
      id: f.id,
      autorNombre: f.autor_nombre,
      createdAt: f.created_at,
      url: urls.get(f.path) ?? "",
      thumbUrl: urls.get(f.thumb_path) ?? "",
    })),
    total,
    pagina,
    totalPaginas,
  };
}
