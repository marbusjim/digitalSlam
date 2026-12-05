import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AlbumClient, AlbumPinForm } from "@/components/AlbumClient";
import { leerPaginaAlbum } from "@/lib/album";
import { tieneSesionAlbum } from "@/lib/album-session";
import type { PaginaAlbum } from "@/types/album";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Álbum del curso · Slam Book 2026",
  robots: { index: false, follow: false },
};

export default async function AlbumPage({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string }>;
}) {
  // Sin cookie válida no se consulta ninguna foto
  const autorizado = await tieneSesionAlbum();

  let album: PaginaAlbum | null = null;
  if (autorizado) {
    try {
      album = await leerPaginaAlbum(Number((await searchParams).pagina ?? 1));
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <>
      <Navbar />
      <main className="w-full pt-16 flex-1 bg-[#F8FAFC]">
        {!autorizado ? (
          <AlbumPinForm />
        ) : album ? (
          <AlbumClient album={album} />
        ) : (
          <p role="alert" className="max-w-md mx-auto my-16 px-4 text-center text-sm font-bold text-[#93000a]">
            No se pudo cargar el álbum. Intenta de nuevo en unos minutos.
          </p>
        )}
      </main>
      <Footer />
    </>
  );
}
