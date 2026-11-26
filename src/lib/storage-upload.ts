import { randomUUID } from "crypto";
import { getSupabaseAdmin } from "./supabase-admin";

const DATA_URL_REGEX = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/;

const MIME_TO_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export async function uploadBase64ToSlamMedia(
  dataUrl: string,
  folder: "dibujos" | "perfiles",
  filePrefix: string
): Promise<string> {
  const match = DATA_URL_REGEX.exec(dataUrl.trim());
  if (!match) {
    throw new Error("Formato de imagen inválido. Se esperaba PNG, JPEG o WebP en Base64.");
  }

  const mimeType = match[1];
  const base64Payload = match[2];
  const buffer = Buffer.from(base64Payload, "base64");

  if (buffer.byteLength === 0) {
    throw new Error("La imagen está vacía.");
  }

  if (buffer.byteLength > 5 * 1024 * 1024) {
    throw new Error("La imagen supera el límite máximo de 5 MB.");
  }

  const ext = MIME_TO_EXT[mimeType] ?? "png";
  const safePrefix = filePrefix.replace(/[^a-z0-9-]/gi, "-").toLowerCase() || "archivo";
  const filePath = `${folder}/${safePrefix}-${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;

  const supabaseAdmin = getSupabaseAdmin();
  const { error: uploadError } = await supabaseAdmin.storage
    .from("slam-media")
    .upload(filePath, buffer, {
      contentType: mimeType,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Error al subir imagen a Storage: ${uploadError.message}`);
  }

  const { data } = supabaseAdmin.storage.from("slam-media").getPublicUrl(filePath);
  return data.publicUrl;
}
