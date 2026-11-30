import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ProfileViewClient } from "@/components/ProfileViewClient";
import { getSupabaseClient } from "@/lib/supabase";
import type { EntradaSlam, Perfil } from "@/types/slam";

export const dynamic = "force-dynamic";

// El título distingue cada pestaña y es el nombre sugerido del PDF
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { data } =
    (await getSupabaseClient()
      ?.from("perfiles")
      .select("nombre_completo")
      .eq("slug", slug)
      .maybeSingle()) ?? {};

  return data ? { title: `${data.nombre_completo} · Slam Book 2026` } : {};
}

export default async function PerfilPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = getSupabaseClient();

  if (!supabase) {
    notFound();
  }

  const { data: perfilData, error: perfilError } = await supabase
    .from("perfiles")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (perfilError || !perfilData) {
    notFound();
  }

  const { data: entradasData } = await supabase
    .from("entradas_slam")
    .select("*")
    .eq("perfil_id", perfilData.id)
    .eq("aprobado", true)
    .order("created_at", { ascending: false });

  return (
    <>
      <Navbar />
      <main className="w-full pt-16 flex-1 bg-[#F8FAFC]">
        <ProfileViewClient
          perfil={perfilData as Perfil}
          initialEntradas={(entradasData as EntradaSlam[] | null) ?? []}
        />
      </main>
      <Footer />
    </>
  );
}
