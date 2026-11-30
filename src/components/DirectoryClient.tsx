"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  GraduationCap,
  Heart,
  Search,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import type { PerfilConConteo } from "@/types/slam";

interface DirectoryClientProps {
  perfiles: PerfilConConteo[];
  totalRecuerdos: number;
  supabaseConfigured: boolean;
}

type FiltroRol = "todos" | "Profesor" | "Alumno";

const WASHI_COLORS = [
  "bg-[#FACC15]/85 -rotate-2",
  "bg-[#33e4ff]/75 rotate-2",
  "bg-[#ffdad6]/90 -rotate-1",
  "bg-[#d4e3ff]/90 rotate-1",
];

export function DirectoryClient({
  perfiles,
  totalRecuerdos,
  supabaseConfigured,
}: DirectoryClientProps) {
  const [query, setQuery] = useState("");
  const [filtroRol, setFiltroRol] = useState<FiltroRol>("todos");

  const profesoresCount = useMemo(
    () => perfiles.filter((p) => p.rol === "Profesor").length,
    [perfiles]
  );
  const alumnosCount = useMemo(
    () => perfiles.filter((p) => p.rol === "Alumno").length,
    [perfiles]
  );

  const filtrados = useMemo(() => {
    const q = query.toLowerCase().trim();
    return perfiles.filter((p) => {
      if (filtroRol !== "todos" && p.rol !== filtroRol) return false;
      if (!q) return true;
      const haystack = [
        p.nombre_completo,
        p.apodo ?? "",
        p.sueno_futuro ?? "",
        p.comida_favorita ?? "",
        p.color_favorito ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [perfiles, query, filtroRol]);

  const profesores = filtrados.filter((p) => p.rol === "Profesor");
  const alumnos = filtrados.filter((p) => p.rol === "Alumno");

  return (
    <div className="flex flex-col w-full">
      {/* Hero Banner estilo Stitch con confeti geométrico */}
      <section className="relative w-full bg-[#0F2A4A] text-white px-4 sm:px-6 pt-6 pb-10 sm:py-14 overflow-hidden shadow-md">
        <div className="absolute inset-0 pointer-events-none opacity-25">
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <circle cx="8%" cy="25%" fill="#FACC15" r="7" />
            <polygon
              fill="#33e4ff"
              opacity="0.7"
              points="120,40 126,56 142,56 130,66 134,82 120,72 106,82 110,66 98,56 114,56"
            />
            <circle cx="88%" cy="30%" fill="#FACC15" r="9" />
            <path
              d="M 400,25 Q 420,10 440,25 T 480,25"
              fill="none"
              stroke="#ffe083"
              strokeLinecap="round"
              strokeWidth="3"
            />
            <polygon
              fill="#FACC15"
              points="850,70 854,80 865,80 857,87 860,98 850,91 840,98 843,87 835,80 846,80"
            />
            <circle cx="70%" cy="80%" fill="#a0efff" r="5" />
            <circle cx="28%" cy="75%" fill="#FACC15" opacity="0.5" r="7" />
          </svg>
        </div>

        <div className="relative max-w-7xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FACC15] text-[#0F2A4A] text-xs font-bold uppercase tracking-wider mb-3 shadow-sm">
              <GraduationCap className="w-4 h-4" />
              Directorio Oficial · 3rd. Yellow 2026
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-white tracking-tight leading-tight mb-2">
              Directorio de la Clase
            </h1>
            <p className="text-base sm:text-lg text-[#d4e3ff] leading-relaxed">
              <span className="sm:hidden">Entra a un perfil y deja un mensaje o un dibujo.</span>
              <span className="hidden sm:inline">Explora los perfiles, sueños y recuerdos de nuestros profesores y pequeños graduados. ¡Entra a su perfil para dejarles un mensaje y un dibujo!</span>
            </p>
          </div>

          {/* Quick Stats Scrapbook Pills */}
          <div className="hidden md:flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-[#304869]/80 backdrop-blur-sm text-white shadow-sm">
              <span className="w-8 h-8 rounded-full bg-[#FACC15] text-[#0F2A4A] flex items-center justify-center font-bold text-sm">
                {alumnosCount}
              </span>
              <div className="flex flex-col">
                <span className="text-xs text-[#d4e3ff] font-bold">Pequeños</span>
                <span className="text-sm font-bold leading-tight">Alumnos</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-[#304869]/80 backdrop-blur-sm text-white shadow-sm">
              <span className="w-8 h-8 rounded-full bg-[#33e4ff] text-[#004e59] flex items-center justify-center font-bold text-sm">
                {profesoresCount}
              </span>
              <div className="flex flex-col">
                <span className="text-xs text-[#d4e3ff] font-bold">Docentes</span>
                <span className="text-sm font-bold leading-tight">Profesores</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-[#304869]/80 backdrop-blur-sm text-white shadow-sm">
              <span className="w-8 h-8 rounded-full bg-[#ffe083] text-[#0F2A4A] flex items-center justify-center">
                <Heart className="w-4 h-4 fill-current" />
              </span>
              <div className="flex flex-col">
                <span className="text-xs text-[#d4e3ff] font-bold">Muro Colectivo</span>
                <span className="text-sm font-bold leading-tight">
                  {totalRecuerdos} Recuerdos
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Barra de Búsqueda y Filtros */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 -mt-6 z-10">
        <div className="bg-white rounded-2xl shadow-md p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between border border-[#0F2A4A]/8">
          <div className="relative flex-1">
            <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-[#7f7660]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nombre o sueño..."
              aria-label="Buscar por nombre, apodo, color, comida o sueño"
              className="w-full pl-11 pr-4 py-3 bg-[#f2f4f6] rounded-full text-sm text-[#191c1e] placeholder:text-[#5f5844] focus:ring-2 focus:ring-[#FACC15] transition-all"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFiltroRol("todos")}
              aria-pressed={filtroRol === "todos"}
              className={`px-3 sm:px-4 py-2 rounded-full text-sm font-bold transition-all cursor-pointer ${
                filtroRol === "todos"
                  ? "bg-[#FACC15] text-[#0F2A4A] shadow-sm"
                  : "bg-[#f2f4f6] text-[#4d4632] hover:bg-[#eceef0]"
              }`}
            >
              Todos ({perfiles.length})
            </button>
            <button
              type="button"
              onClick={() => setFiltroRol("Profesor")}
              aria-pressed={filtroRol === "Profesor"}
              className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-full text-sm font-bold transition-all cursor-pointer ${
                filtroRol === "Profesor"
                  ? "bg-[#FACC15] text-[#0F2A4A] shadow-sm"
                  : "bg-[#f2f4f6] text-[#4d4632] hover:bg-[#eceef0]"
              }`}
            >
              <UserCheck className="hidden sm:block w-4 h-4" />
              Profesores ({profesoresCount})
            </button>
            <button
              type="button"
              onClick={() => setFiltroRol("Alumno")}
              aria-pressed={filtroRol === "Alumno"}
              className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-full text-sm font-bold transition-all cursor-pointer ${
                filtroRol === "Alumno"
                  ? "bg-[#FACC15] text-[#0F2A4A] shadow-sm"
                  : "bg-[#f2f4f6] text-[#4d4632] hover:bg-[#eceef0]"
              }`}
            >
              <Users className="hidden sm:block w-4 h-4" />
              Alumnos ({alumnosCount})
            </button>
          </div>
        </div>
      </section>

      {/* Contenido Principal */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8 sm:space-y-12">
        <p role="status" className="sr-only">{filtrados.length} perfiles encontrados</p>
        {!supabaseConfigured && (
          <div className="bg-[#ffe083]/50 border-2 border-[#FACC15] rounded-2xl p-6 text-[#231b00]">
            <h2 className="font-display text-xl font-bold mb-1">
              Configuración de Supabase pendiente
            </h2>
            <p className="text-sm">
              Agrega <code className="font-mono font-bold">NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
              <code className="font-mono font-bold">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>,{" "}
              <code className="font-mono font-bold">SUPABASE_SECRET_KEY</code> y{" "}
              <code className="font-mono font-bold">CURSO_SECRET_PIN</code> en tu archivo{" "}
              <code className="font-mono font-bold">.env.local</code> y ejecuta{" "}
              <code className="font-mono font-bold">supabase/schema.sql</code> para comenzar.
            </p>
          </div>
        )}

        {filtrados.length === 0 ? (
          <div className="bg-white rounded-3xl shadow-sm p-12 text-center border border-[#0F2A4A]/8">
            <Sparkles className="w-10 h-10 text-[#FACC15] mx-auto mb-3" />
            <h2 className="font-display text-2xl font-bold text-[#0F2A4A] mb-2">
              {perfiles.length === 0
                ? "Aún no hay perfiles cargados"
                : "No encontramos coincidencias"}
            </h2>
            <p className="text-[#4d4632] text-sm max-w-md mx-auto mb-6">
              {perfiles.length === 0
                ? "Entra al Panel Admin para registrar a los profesores y alumnos del curso."
                : "Intenta con otro nombre, comida favorita o limpia los filtros de búsqueda."}
            </p>
            {perfiles.length === 0 && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0F2A4A] text-white font-bold text-sm hover:bg-[#304869] transition-colors"
              >
                Ir al Panel Admin
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        ) : (
          <>
            {/* Sección 1: Nuestros Profesores */}
            {profesores.length > 0 && (
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <span className="w-3 h-3 rounded-full bg-[#FACC15] ring-4 ring-[#FACC15]/30" />
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2A4A]">
                    Nuestros Profesores
                  </h2>
                  <span className="px-3 py-0.5 rounded-full bg-[#d4e3ff] text-[#0F2A4A] text-xs font-bold">
                    {profesores.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {profesores.map((perfil, idx) => (
                    <ProfileCard key={perfil.id} perfil={perfil} index={idx} />
                  ))}
                </div>
              </div>
            )}

            {/* Sección 2: Nuestros Pequeños */}
            {alumnos.length > 0 && (
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <span className="w-3 h-3 rounded-full bg-[#0F2A4A] ring-4 ring-[#d4e3ff]" />
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2A4A]">
                    Nuestros Pequeños
                  </h2>
                  <span className="px-3 py-0.5 rounded-full bg-[#FACC15] text-[#0F2A4A] text-xs font-bold">
                    {alumnos.length}
                  </span>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                  {alumnos.map((perfil, idx) => (
                    <ProfileCard key={perfil.id} perfil={perfil} index={idx + 2} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function ProfileCard({ perfil, index }: { perfil: PerfilConConteo; index: number }) {
  const tapeClass = WASHI_COLORS[index % WASHI_COLORS.length];
  const isProfesor = perfil.rol === "Profesor";

  return (
    <article className="flex flex-col bg-white rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 relative overflow-hidden group border border-[#0F2A4A]/8">
      {/* Washi Tape Accent */}
      <div
        className={`absolute -top-1 left-1/2 -translate-x-1/2 w-20 h-5 ${tapeClass} z-20 rounded-xs shadow-xs opacity-90`}
      />

      {/* Marco Polaroid */}
      <div className="p-2.5 sm:p-4 pb-0 sm:pb-0">
        <div className={`relative bg-[#f2f4f6] rounded-xl overflow-hidden shadow-inner ${isProfesor ? "aspect-[4/3] sm:aspect-square" : "aspect-square"}`}>
          {perfil.foto_url ? (
            <img
              src={perfil.foto_url}
              alt={perfil.nombre_completo}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-[#d4e3ff]/50 text-[#0F2A4A] font-display text-4xl font-bold">
              {perfil.nombre_completo.charAt(0).toUpperCase()}
            </div>
          )}

          <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-[#0F2A4A]/90 text-white text-xs font-bold flex items-center gap-1.5 shadow">
            <span
              className={`w-2 h-2 rounded-full ${
                isProfesor ? "bg-[#33e4ff]" : "bg-[#FACC15]"
              }`}
            />
            {perfil.rol}
          </span>

          <span className="absolute bottom-3 right-3 px-2.5 py-0.5 rounded-full bg-white/95 text-[#0F2A4A] text-xs font-bold shadow flex items-center gap-1">
            <Heart className="w-3 h-3 text-[#ba1a1a] fill-current" />
            {perfil.entradas_count}
            <span className="sr-only"> recuerdos</span>
          </span>
        </div>
      </div>

      {/* Datos del perfil */}
      <div className="p-2.5 sm:p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <h3 className="font-display text-base sm:text-xl break-words font-bold text-[#191c1e] leading-tight group-hover:text-[#0F2A4A] transition-colors">
            {perfil.nombre_completo}
          </h3>
          {perfil.apodo && (
            <p className="text-xs font-bold text-[#006876] uppercase tracking-wider mt-0.5">
              “{perfil.apodo}”
            </p>
          )}

          <div className="mt-3 space-y-2 text-sm">
            {perfil.sueno_futuro && (
              <div className="flex items-start gap-2 bg-[#f2f4f6] p-2 rounded-xl">
                <span aria-hidden="true" className="hidden sm:inline text-base leading-none">🚀</span>
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-[#4d4632] uppercase block">
                    {isProfesor ? "Deseo para el curso" : "Cuando sea grande"}
                  </span>
                  <p className="font-bold text-[#191c1e] whitespace-pre-line break-words text-sm">
                    {perfil.sueno_futuro}
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between text-xs px-1 text-[#4d4632] gap-x-2 gap-y-1">
              {perfil.color_favorito && (
                <span className="break-words min-w-0">
                  <span aria-hidden="true">🎨 </span>
                  <span className="sr-only">Color favorito: </span>
                  {perfil.color_favorito}
                </span>
              )}
              {perfil.comida_favorita && (
                <span className="break-words min-w-0">
                  <span aria-hidden="true">🍽️ </span>
                  <span className="sr-only">Comida favorita: </span>
                  {perfil.comida_favorita}
                </span>
              )}
            </div>
          </div>
        </div>

        <Link
          href={`/perfil/${perfil.slug}`}
          className="w-full py-2.5 px-4 rounded-full bg-[#0F2A4A] text-white text-sm font-bold flex items-center justify-center gap-1.5 hover:bg-[#304869] transition-all active:scale-95 shadow-sm"
        >
          <span className="sm:hidden">Ver perfil</span>
          <span className="hidden sm:inline">Ver Perfil y Firmar</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </article>
  );
}
