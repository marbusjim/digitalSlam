import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE = "album_acceso";
const DURACION_SEGUNDOS = 30 * 24 * 60 * 60;

// La clave incluye el PIN: cambiarlo invalida todas las cookies emitidas.
function firmar(vence: number): string | null {
  const secret =
    process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  const pin = process.env.CURSO_SECRET_PIN?.trim();
  if (!secret || !pin) return null;
  return createHmac("sha256", `${secret}:${pin}`).update(`album:${vence}`).digest("hex");
}

export async function crearSesionAlbum(): Promise<boolean> {
  const vence = Math.floor(Date.now() / 1000) + DURACION_SEGUNDOS;
  const firma = firmar(vence);
  if (!firma) return false;

  const cookieStore = await cookies();
  cookieStore.set(COOKIE, `${vence}.${firma}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACION_SEGUNDOS,
  });
  return true;
}

export async function tieneSesionAlbum(): Promise<boolean> {
  const valor = (await cookies()).get(COOKIE)?.value;
  if (!valor) return false;

  const [venceTexto, firma] = valor.split(".");
  const vence = Number(venceTexto);
  if (!firma || !Number.isInteger(vence) || vence < Date.now() / 1000) return false;

  const esperada = firmar(vence);
  if (!esperada) return false;

  const a = Buffer.from(firma);
  const b = Buffer.from(esperada);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function cerrarSesionAlbum(): Promise<void> {
  (await cookies()).delete(COOKIE);
}
