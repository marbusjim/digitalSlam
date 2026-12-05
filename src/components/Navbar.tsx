"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Images, ShieldCheck, Users } from "lucide-react";

export function Navbar() {
  const pathname = usePathname();

  const isHome = pathname === "/";
  const isAdmin = pathname.startsWith("/admin");
  const isAlbum = pathname.startsWith("/album");

  return (
    <header className="no-print fixed top-0 w-full z-50 bg-[#0F2A4A]/95 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.12)]">
      <div className="h-16 max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
        <Link href="/" className="flex items-center gap-2.5 min-w-0">
          <img
            src="/logo-hs.png"
            alt="Hughes Schools"
            className="h-10 w-auto object-contain shrink-0 rounded-md"
          />
          <span className="font-display text-base sm:text-xl font-bold text-white tracking-tight truncate">
            <span className="sm:hidden">Yellow Slam Book</span>
            <span className="hidden sm:inline">Kinder Yellow Slam Book</span>
          </span>
          <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FACC15] text-[#231b00] text-xs font-bold tracking-wide shrink-0">
            Clase 2026
          </span>
        </Link>

        <nav className="flex items-center gap-0.5 sm:gap-2">
          <Link
            href="/"
            aria-current={isHome ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 px-2 sm:px-4 py-1.5 rounded-full text-sm font-bold transition-colors ${
              isHome
                ? "bg-[#FACC15] text-[#0F2A4A]"
                : "text-[#d4e3ff] hover:bg-[#304869] hover:text-white"
            }`}
          >
            <Users className="w-4 h-4" />
            <span className="sr-only sm:not-sr-only">Directorio</span>
          </Link>

          <Link
            href="/album"
            aria-current={isAlbum ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 px-2 sm:px-4 py-1.5 rounded-full text-sm font-bold transition-colors ${
              isAlbum
                ? "bg-[#FACC15] text-[#0F2A4A]"
                : "text-[#d4e3ff] hover:bg-[#304869] hover:text-white"
            }`}
          >
            <Images className="w-4 h-4" />
            <span className="sr-only sm:not-sr-only">Álbum</span>
          </Link>

          <Link
            href="/admin"
            aria-current={isAdmin ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 px-2 sm:px-4 py-1.5 rounded-full text-sm font-bold transition-colors ${
              isAdmin
                ? "bg-[#FACC15] text-[#0F2A4A]"
                : "text-[#d4e3ff] hover:bg-[#304869] hover:text-white"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span className="sr-only sm:not-sr-only">Admin</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
