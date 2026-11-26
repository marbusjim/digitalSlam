import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { DirectoryClient } from "@/components/DirectoryClient";
import { getSupabaseClient } from "@/lib/supabase";
import type { Perfil, PerfilConConteo } from "@/types/slam";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabase = getSupabaseClient();

  let perfilesConConteo: PerfilConConteo[] = [];
  let totalRecuerdos = 0;

  if (supabase) {
    const { data: perfilesData } = await supabase
      .from("perfiles")
      .select("*")
      .order("rol", { ascending: false })
      .order("nombre_completo", { ascending: true });

    const { data: entradasData } = await supabase
      .from("entradas_slam")
      .select("perfil_id")
      .eq("aprobado", true);

    const conteoMap = new Map<string, number>();
    if (entradasData) {
      totalRecuerdos = entradasData.length;
      for (const row of entradasData) {
        const pid = row.perfil_id as string;
        conteoMap.set(pid, (conteoMap.get(pid) ?? 0) + 1);
      }
    }

    perfilesConConteo = ((perfilesData as Perfil[] | null) ?? []).map((p) => ({
      ...p,
      entradas_count: conteoMap.get(p.id) ?? 0,
    }));
  }

  return (
    <>
      <Navbar />
      <main className="w-full pt-16 flex-1 bg-[#F8FAFC]">
        <DirectoryClient
          perfiles={perfilesConConteo}
          totalRecuerdos={totalRecuerdos}
          supabaseConfigured={Boolean(supabase)}
        />
      </main>
      <Footer />
    </>
  );
}
