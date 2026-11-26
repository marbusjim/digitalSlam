"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseAdmin, validateCoursePin } from "@/lib/supabase-admin";
import { uploadBase64ToSlamMedia } from "@/lib/storage-upload";
import { slugifyName } from "@/lib/slugify";
import type { Perfil, RolPerfil } from "@/types/slam";

export async function verificarPinAdmin(
  pin: string
): Promise<{ ok: boolean; error?: string }> {
  if (!process.env.CURSO_SECRET_PIN) {
    return {
      ok: false,
      error: "CURSO_SECRET_PIN no está configurado en el servidor.",
    };
  }
  if (!validateCoursePin(pin)) {
    return { ok: false, error: "PIN incorrecto. Verifica e intenta de nuevo." };
  }
  return { ok: true };
}

// ─── Crear Perfil ──────────────────────────────────────────────────────────

export interface CrearPerfilInput {
  pin: string;
  nombreCompleto: string;
  apodo: string;
  rol: RolPerfil;
  colorFavorito: string;
  comidaFavorita: string;
  suenoFuturo: string;
  fotoBase64: string | null;
}

export interface CrearPerfilResult {
  ok: boolean;
  error?: string;
  perfil?: Perfil;
}

export async function crearPerfilAdmin(
  input: CrearPerfilInput
): Promise<CrearPerfilResult> {
  try {
    if (!validateCoursePin(input.pin)) {
      return { ok: false, error: "PIN del curso inválido o expirado." };
    }

    const nombreCompleto = input.nombreCompleto.trim();
    if (!nombreCompleto) {
      return { ok: false, error: "El nombre completo es obligatorio." };
    }

    if (input.rol !== "Alumno" && input.rol !== "Profesor") {
      return { ok: false, error: "El rol debe ser Alumno o Profesor." };
    }

    const supabaseAdmin = getSupabaseAdmin();
    let slug = slugifyName(nombreCompleto);
    if (!slug) {
      slug = `perfil-${Date.now()}`;
    }

    const { data: existing } = await supabaseAdmin
      .from("perfiles")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (existing) {
      slug = `${slug}-${Math.floor(100 + Math.random() * 900)}`;
    }

    let fotoUrl: string | null = null;
    if (input.fotoBase64) {
      fotoUrl = await uploadBase64ToSlamMedia(input.fotoBase64, "perfiles", slug);
    }

    const { data, error } = await supabaseAdmin
      .from("perfiles")
      .insert({
        slug,
        nombre_completo: nombreCompleto,
        apodo: input.apodo.trim() || null,
        rol: input.rol,
        foto_url: fotoUrl,
        color_favorito: input.colorFavorito.trim() || null,
        comida_favorita: input.comidaFavorita.trim() || null,
        sueno_futuro: input.suenoFuturo.trim() || null,
      })
      .select()
      .single();

    if (error) {
      return { ok: false, error: `Error al crear perfil: ${error.message}` };
    }

    revalidatePath("/");
    revalidatePath(`/perfil/${slug}`);

    return { ok: true, perfil: data as Perfil };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error inesperado al crear perfil.";
    return { ok: false, error: message };
  }
}

// ─── Editar Perfil ─────────────────────────────────────────────────────────

export interface EditarPerfilInput {
  pin: string;
  perfilId: string;
  perfilSlug: string;
  nombreCompleto: string;
  apodo: string;
  rol: RolPerfil;
  colorFavorito: string;
  comidaFavorita: string;
  suenoFuturo: string;
  /** null = no cambiar foto; string = nueva foto en Base64 */
  fotoBase64: string | null;
}

export interface EditarPerfilResult {
  ok: boolean;
  error?: string;
  perfil?: Perfil;
}

export async function editarPerfilAdmin(
  input: EditarPerfilInput
): Promise<EditarPerfilResult> {
  try {
    if (!validateCoursePin(input.pin)) {
      return { ok: false, error: "PIN del curso inválido o expirado." };
    }

    const nombreCompleto = input.nombreCompleto.trim();
    if (!nombreCompleto) {
      return { ok: false, error: "El nombre completo es obligatorio." };
    }

    if (input.rol !== "Alumno" && input.rol !== "Profesor") {
      return { ok: false, error: "El rol debe ser Alumno o Profesor." };
    }

    const supabaseAdmin = getSupabaseAdmin();

    // Si se subió una nueva foto, subirla
    let fotoUrlActualizada: string | undefined = undefined;
    if (input.fotoBase64) {
      fotoUrlActualizada = await uploadBase64ToSlamMedia(
        input.fotoBase64,
        "perfiles",
        input.perfilSlug
      );
    }

    const updatePayload: Record<string, unknown> = {
      nombre_completo: nombreCompleto,
      apodo: input.apodo.trim() || null,
      rol: input.rol,
      color_favorito: input.colorFavorito.trim() || null,
      comida_favorita: input.comidaFavorita.trim() || null,
      sueno_futuro: input.suenoFuturo.trim() || null,
    };

    if (fotoUrlActualizada !== undefined) {
      updatePayload.foto_url = fotoUrlActualizada;
    }

    const { data, error } = await supabaseAdmin
      .from("perfiles")
      .update(updatePayload)
      .eq("id", input.perfilId)
      .select()
      .single();

    if (error) {
      return { ok: false, error: `Error al actualizar perfil: ${error.message}` };
    }

    revalidatePath("/");
    revalidatePath(`/perfil/${input.perfilSlug}`);

    return { ok: true, perfil: data as Perfil };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error inesperado al editar perfil.";
    return { ok: false, error: message };
  }
}

// ─── Eliminar Perfil ───────────────────────────────────────────────────────

export async function eliminarPerfilAdmin(
  perfilId: string,
  pin: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    if (!validateCoursePin(pin)) {
      return { ok: false, error: "PIN incorrecto." };
    }

    const supabaseAdmin = getSupabaseAdmin();
    const { error } = await supabaseAdmin
      .from("perfiles")
      .delete()
      .eq("id", perfilId);

    if (error) {
      return { ok: false, error: `Error al eliminar perfil: ${error.message}` };
    }

    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error inesperado al eliminar perfil.";
    return { ok: false, error: message };
  }
}
