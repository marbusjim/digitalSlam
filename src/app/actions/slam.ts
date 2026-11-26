"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseAdmin, validateCoursePin } from "@/lib/supabase-admin";
import { uploadBase64ToSlamMedia } from "@/lib/storage-upload";
import type { EntradaSlam } from "@/types/slam";

export interface CrearEntradaInput {
  perfilId: string;
  perfilSlug: string;
  autorNombre: string;
  mensaje: string;
  dibujoBase64: string | null;
  pin: string;
}

export interface CrearEntradaResult {
  ok: boolean;
  error?: string;
  entrada?: EntradaSlam;
}

export async function crearEntradaSlam(
  input: CrearEntradaInput
): Promise<CrearEntradaResult> {
  try {
    if (!validateCoursePin(input.pin)) {
      return {
        ok: false,
        error: "El PIN del curso es incorrecto. Pídelo a la profesora o al grupo de padres.",
      };
    }

    const autorNombre = input.autorNombre.trim();
    const mensaje = input.mensaje.trim();

    if (!autorNombre) {
      return { ok: false, error: "Por favor escribe tu nombre." };
    }

    if (!mensaje && !input.dibujoBase64) {
      return {
        ok: false,
        error: "Escribe un mensaje o haz un dibujo/sube una foto antes de publicar tu recuerdo.",
      };
    }

    let dibujoUrl: string | null = null;
    if (input.dibujoBase64) {
      dibujoUrl = await uploadBase64ToSlamMedia(
        input.dibujoBase64,
        "dibujos",
        input.perfilSlug
      );
    }

    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin
      .from("entradas_slam")
      .insert({
        perfil_id: input.perfilId,
        autor_nombre: autorNombre,
        mensaje: mensaje || null,
        dibujo_url: dibujoUrl,
        aprobado: true,
      })
      .select()
      .single();

    if (error) {
      return { ok: false, error: `No se pudo guardar el recuerdo: ${error.message}` };
    }

    revalidatePath(`/perfil/${input.perfilSlug}`);
    revalidatePath("/");

    return { ok: true, entrada: data as EntradaSlam };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error inesperado en el servidor.";
    return { ok: false, error: message };
  }
}

// ─── Eliminar entrada del slam ─────────────────────────────────────────────

export interface EliminarEntradaResult {
  ok: boolean;
  error?: string;
}

export async function eliminarEntradaSlam(
  entradaId: string,
  perfilSlug: string,
  pin: string
): Promise<EliminarEntradaResult> {
  try {
    if (!validateCoursePin(pin)) {
      return {
        ok: false,
        error: "PIN incorrecto. Solo el administrador puede borrar recuerdos.",
      };
    }

    if (!entradaId) {
      return { ok: false, error: "ID de entrada inválido." };
    }

    const supabaseAdmin = getSupabaseAdmin();
    const { error } = await supabaseAdmin
      .from("entradas_slam")
      .delete()
      .eq("id", entradaId);

    if (error) {
      return { ok: false, error: `No se pudo eliminar el recuerdo: ${error.message}` };
    }

    revalidatePath(`/perfil/${perfilSlug}`);
    revalidatePath("/");

    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error inesperado al eliminar.";
    return { ok: false, error: message };
  }
}
