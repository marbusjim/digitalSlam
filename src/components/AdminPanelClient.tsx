"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  ImagePlus,
  Images,
  Lock,
  PlusCircle,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import {
  crearPerfilAdmin,
  editarPerfilAdmin,
  eliminarPerfilAdmin,
  verificarPinAdmin,
} from "@/app/actions/admin";
import { AdminAlbum } from "@/components/AdminAlbum";
import type { Perfil, RolPerfil } from "@/types/slam";
import { getSupabaseClient } from "@/lib/supabase";

async function compressImageToBase64(file: File): Promise<{ dataUrl: string; originalKb: number; compressedKb: number }> {
  const originalKb = Math.round(file.size / 1024);
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 900;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) { height = Math.round(height * maxDim / width); width = maxDim; }
        else { width = Math.round(width * maxDim / height); height = maxDim; }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width; canvas.height = height;
      canvas.getContext("2d")!.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
      const compressedKb = Math.round((dataUrl.length * 3) / 4 / 1024);
      resolve({ dataUrl, originalKb, compressedKb });
    };
    img.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error("No se pudo leer el archivo de imagen.")); };
    img.src = objectUrl;
  });
}

type AdminTab = "crear" | "editar" | "album";

export function AdminPanelClient() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [checkingPin, setCheckingPin] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("crear");

  // ── Crear perfil ──
  const [nombreCompleto, setNombreCompleto] = useState("");
  const [apodo, setApodo] = useState("");
  const [rol, setRol] = useState<RolPerfil>("Alumno");
  const [colorFavorito, setColorFavorito] = useState("");
  const [comidaFavorita, setComidaFavorita] = useState("");
  const [suenoFuturo, setSuenoFuturo] = useState("");
  const [fotoBase64, setFotoBase64] = useState<string | null>(null);
  const [compressionInfo, setCompressionInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdProfiles, setCreatedProfiles] = useState<Perfil[]>([]);

  // ── Editar perfil ──
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Perfil[]>([]);
  const [searching, setSearching] = useState(false);
  const [editingPerfil, setEditingPerfil] = useState<Perfil | null>(null);
  const [editNombre, setEditNombre] = useState("");
  const [editApodo, setEditApodo] = useState("");
  const [editRol, setEditRol] = useState<RolPerfil>("Alumno");
  const [editColor, setEditColor] = useState("");
  const [editComida, setEditComida] = useState("");
  const [editSueno, setEditSueno] = useState("");
  const [editFotoBase64, setEditFotoBase64] = useState<string | null>(null);
  const [editFotoPreview, setEditFotoPreview] = useState<string | null>(null);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSuccess, setEditSuccess] = useState<string | null>(null);

  // ── Eliminar perfil ──
  const [deletingPerfilId, setDeletingPerfilId] = useState<string | null>(null);
  const [deletePerfilLoading, setDeletePerfilLoading] = useState(false);
  const [deletePerfilError, setDeletePerfilError] = useState<string | null>(null);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setCheckingPin(true);
    try {
      const res = await verificarPinAdmin(pin);
      if (!res.ok) { setAuthError(res.error ?? "PIN incorrecto."); return; }
      setUnlocked(true);
    } catch { setAuthError("Error al verificar el PIN."); }
    finally { setCheckingPin(false); }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, forEdit = false) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { dataUrl, originalKb, compressedKb } = await compressImageToBase64(file);
      if (forEdit) {
        setEditFotoBase64(dataUrl);
        setEditFotoPreview(dataUrl);
      } else {
        setFotoBase64(dataUrl);
        setCompressionInfo(`${originalKb} KB → ${compressedKb} KB`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error al procesar la foto.";
      if (forEdit) setEditError(msg);
      else setSubmitError(msg);
    }
  };

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await crearPerfilAdmin({ pin, nombreCompleto, apodo, rol, colorFavorito, comidaFavorita, suenoFuturo, fotoBase64 });
      if (!res.ok || !res.perfil) { setSubmitError(res.error ?? "No se pudo crear el perfil."); return; }
      setCreatedProfiles((prev) => [res.perfil!, ...prev]);
      setNombreCompleto(""); setApodo(""); setColorFavorito(""); setComidaFavorita(""); setSuenoFuturo("");
      setFotoBase64(null); setCompressionInfo(null);
    } catch { setSubmitError("Error de conexión al guardar el perfil."); }
    finally { setSubmitting(false); }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const supabase = getSupabaseClient();
      if (!supabase) { setSearchResults([]); return; }
      const { data } = await supabase
        .from("perfiles").select("*")
        .ilike("nombre_completo", `%${searchQuery.trim()}%`)
        .limit(10);
      setSearchResults((data as Perfil[] | null) ?? []);
    } catch { setSearchResults([]); }
    finally { setSearching(false); }
  };

  const startEditing = (p: Perfil) => {
    setEditingPerfil(p);
    setEditNombre(p.nombre_completo);
    setEditApodo(p.apodo ?? "");
    setEditRol(p.rol);
    setEditColor(p.color_favorito ?? "");
    setEditComida(p.comida_favorita ?? "");
    setEditSueno(p.sueno_futuro ?? "");
    setEditFotoBase64(null);
    setEditFotoPreview(null);
    setEditError(null);
    setEditSuccess(null);
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPerfil) return;
    setEditSubmitting(true); setEditError(null); setEditSuccess(null);
    try {
      const res = await editarPerfilAdmin({
        pin, perfilId: editingPerfil.id, perfilSlug: editingPerfil.slug,
        nombreCompleto: editNombre, apodo: editApodo, rol: editRol,
        colorFavorito: editColor, comidaFavorita: editComida, suenoFuturo: editSueno,
        fotoBase64: editFotoBase64,
      });
      if (!res.ok || !res.perfil) { setEditError(res.error ?? "No se pudo actualizar."); return; }
      setEditingPerfil(res.perfil);
      setSearchResults((prev) => prev.map((p) => p.id === res.perfil!.id ? res.perfil! : p));
      setEditSuccess("¡Perfil actualizado correctamente!");
      router.refresh();
    } catch { setEditError("Error de conexión al guardar cambios."); }
    finally { setEditSubmitting(false); }
  };

  const handleDeletePerfil = async () => {
    if (!deletingPerfilId) return;
    setDeletePerfilLoading(true); setDeletePerfilError(null);
    try {
      const res = await eliminarPerfilAdmin(deletingPerfilId, pin);
      if (!res.ok) { setDeletePerfilError(res.error ?? "No se pudo eliminar."); return; }
      setSearchResults((prev) => prev.filter((p) => p.id !== deletingPerfilId));
      if (editingPerfil?.id === deletingPerfilId) setEditingPerfil(null);
      setDeletingPerfilId(null);
      router.refresh();
    } catch { setDeletePerfilError("Error al eliminar el perfil."); }
    finally { setDeletePerfilLoading(false); }
  };

  // ── Pantalla de PIN ──
  if (!unlocked) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <form onSubmit={handleUnlock} className="bg-white rounded-3xl shadow-lg p-8 border border-[#0F2A4A]/10 text-center">
          <div className="w-14 h-14 rounded-full bg-[#FACC15] text-[#0F2A4A] flex items-center justify-center mx-auto mb-4 shadow-sm">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0F2A4A] mb-1">Panel Rápido de Carga</h1>
          <p className="text-sm text-[#4d4632] mb-6">Ingresa el PIN secreto del curso para registrar o editar alumnos y profesores.</p>
          <input type="password" required aria-label="PIN del curso" value={pin} onChange={(e) => setPin(e.target.value)}
            placeholder="PIN del curso"
            className="w-full px-4 py-3 rounded-2xl bg-[#f2f4f6] text-center text-base font-bold tracking-widest text-[#0F2A4A] focus:ring-2 focus:ring-[#FACC15] mb-4" />
          {authError && <p role="alert" className="text-sm font-bold text-[#93000a] bg-[#ffdad6] px-3 py-2 rounded-xl mb-4">{authError}</p>}
          <button type="submit" disabled={checkingPin}
            className="w-full py-3 rounded-full bg-[#0F2A4A] text-white font-bold text-sm hover:bg-[#304869] active:scale-95 transition-all cursor-pointer">
            {checkingPin ? "Verificando..." : "Desbloquear Panel"}
          </button>
        </form>
      </div>
    );
  }

  // ── Modal confirmación borrar perfil ──
  const DeleteModal = deletingPerfilId ? (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-3xl shadow-2xl p-7 max-w-sm w-full border border-[#0F2A4A]/10">
        <div className="flex items-center gap-2 mb-3">
          <Trash2 className="w-5 h-5 text-[#ba1a1a]" />
          <h3 className="font-display text-lg font-bold text-[#0F2A4A]">Eliminar perfil</h3>
        </div>
        <p className="text-sm text-[#4d4632] mb-4">
          Esta acción borrará el perfil <strong>y todos sus recuerdos</strong> del slam. No se puede deshacer.
        </p>
        {deletePerfilError && <p role="alert" className="text-xs font-bold text-[#93000a] bg-[#ffdad6] px-3 py-2 rounded-xl mb-3">{deletePerfilError}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={() => setDeletingPerfilId(null)}
            className="flex-1 py-2.5 rounded-full border border-[#0F2A4A]/20 text-sm font-bold text-[#4d4632] hover:bg-[#f2f4f6] transition-colors cursor-pointer">
            Cancelar
          </button>
          <button type="button" onClick={handleDeletePerfil} disabled={deletePerfilLoading}
            className="flex-1 py-2.5 rounded-full bg-[#ba1a1a] text-white text-sm font-bold hover:opacity-90 disabled:opacity-50 transition-all cursor-pointer">
            {deletePerfilLoading ? "Eliminando..." : "Eliminar perfil"}
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {DeleteModal}

      {/* Header */}
      <div className="bg-[#0F2A4A] text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#FACC15] text-[#0F2A4A] text-xs font-bold uppercase tracking-wider mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            Acceso Autorizado
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Panel de Administración</h1>
          <p className="text-sm text-[#d4e3ff] mt-1">Crea, edita y elimina perfiles del Anuario Interactivo.</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 bg-white rounded-2xl p-1.5 shadow-sm border border-[#0F2A4A]/8 w-fit">
        <button type="button" onClick={() => setActiveTab("crear")}
          aria-pressed={activeTab === "crear"}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${activeTab === "crear" ? "bg-[#0F2A4A] text-white shadow-sm" : "text-[#4d4632] hover:bg-[#f2f4f6]"}`}>
          <PlusCircle className="w-4 h-4" />
          Nuevo perfil
        </button>
        <button type="button" onClick={() => setActiveTab("editar")}
          aria-pressed={activeTab === "editar"}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${activeTab === "editar" ? "bg-[#0F2A4A] text-white shadow-sm" : "text-[#4d4632] hover:bg-[#f2f4f6]"}`}>
          <Edit3 className="w-4 h-4" />
          Editar
        </button>
        <button type="button" onClick={() => setActiveTab("album")}
          aria-pressed={activeTab === "album"}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${activeTab === "album" ? "bg-[#0F2A4A] text-white shadow-sm" : "text-[#4d4632] hover:bg-[#f2f4f6]"}`}>
          <Images className="w-4 h-4" />
          Álbum
        </button>
      </div>

      {activeTab === "album" && <AdminAlbum pin={pin} />}

      {/* ── Tab: Crear ── */}
      {activeTab === "crear" && (
        <form onSubmit={handleCreateProfile} className="bg-white rounded-3xl shadow-md p-6 sm:p-8 border border-[#0F2A4A]/8 space-y-5">
          <h2 className="font-display text-xl font-bold text-[#0F2A4A]">Cargar Nuevo Perfil</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { label: "Nombre completo *", value: nombreCompleto, onChange: setNombreCompleto, placeholder: "Ej. Mateo Rodríguez", required: true },
              { label: "Apodo o frase corta", value: apodo, onChange: setApodo, placeholder: "Ej. El Pequeño Explorador" },
              { label: "Color favorito", value: colorFavorito, onChange: setColorFavorito, placeholder: "Ej. Azul Cielo" },
              { label: "Comida favorita", value: comidaFavorita, onChange: setComidaFavorita, placeholder: "Ej. Pizza de queso" },
            ].map(({ label, value, onChange, placeholder, required }, i) => (
              <div key={label}>
                <label htmlFor={`crear-${i}`} className="block text-sm font-bold text-[#0F2A4A] mb-1.5">{label}</label>
                <input id={`crear-${i}`} type="text" required={required} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
                  className="w-full px-4 py-3 rounded-2xl bg-[#f2f4f6] text-sm focus:ring-2 focus:ring-[#FACC15]" />
              </div>
            ))}
            <div>
              <label htmlFor="crear-rol" className="block text-sm font-bold text-[#0F2A4A] mb-1.5">Rol en el curso *</label>
              <select id="crear-rol" value={rol} onChange={(e) => setRol(e.target.value as RolPerfil)}
                className="w-full px-4 py-3 rounded-2xl bg-[#f2f4f6] text-sm font-bold text-[#0F2A4A] focus:ring-2 focus:ring-[#FACC15]">
                <option value="Alumno">Alumno</option>
                <option value="Profesor">Profesor</option>
              </select>
            </div>
            <div>
              <label htmlFor="crear-sueno" className="block text-sm font-bold text-[#0F2A4A] mb-1.5">{rol === "Profesor" ? "Deseo para el curso" : "Cuando sea grande"}</label>
              <input id="crear-sueno" type="text" value={suenoFuturo} onChange={(e) => setSuenoFuturo(e.target.value)}
                placeholder={rol === "Profesor" ? "Ej. Que nunca pierdan la curiosidad" : "Ej. Astronauta"}
                className="w-full px-4 py-3 rounded-2xl bg-[#f2f4f6] text-sm focus:ring-2 focus:ring-[#FACC15]" />
            </div>
          </div>
          <div>
            <p className="block text-sm font-bold text-[#0F2A4A] mb-1.5">Foto de perfil (se comprime automáticamente)</p>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <label className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#d4e3ff] text-[#0F2A4A] text-sm font-bold cursor-pointer hover:brightness-95 transition-all relative focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-[#0F2A4A]">
                <ImagePlus className="w-4 h-4" />
                Seleccionar Foto
                <input type="file" accept="image/*" onChange={(e) => handleFileChange(e, false)} className="sr-only" />
              </label>
              {fotoBase64 && (
                <div className="flex items-center gap-3">
                  <img src={fotoBase64} alt="Vista previa" className="w-16 h-16 rounded-full object-cover border-2 border-[#FACC15] shadow-sm" />
                  {compressionInfo && <span className="text-xs font-bold text-[#006876] bg-[#a0efff]/40 px-3 py-1 rounded-full">{compressionInfo}</span>}
                </div>
              )}
            </div>
          </div>
          {submitError && <div role="alert" className="p-3 rounded-xl bg-[#ffdad6] text-[#93000a] text-sm font-bold">{submitError}</div>}
          <div className="flex justify-end pt-2">
            <button type="submit" disabled={submitting}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#0F2A4A] text-white text-sm font-bold shadow-md hover:bg-[#304869] active:scale-95 disabled:opacity-60 transition-all cursor-pointer">
              <UserPlus className="w-4 h-4 text-[#FACC15]" />
              {submitting ? "Guardando perfil..." : "Crear Perfil"}
            </button>
          </div>
        </form>
      )}

      {/* ── Tab: Editar / Eliminar ── */}
      {activeTab === "editar" && (
        <div className="space-y-5">
          {/* Búsqueda */}
          <div className="bg-white rounded-3xl shadow-md p-6 border border-[#0F2A4A]/8">
            <h2 className="font-display text-xl font-bold text-[#0F2A4A] mb-4">Buscar perfil para editar</h2>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7f7660]" />
                <input type="text" aria-label="Nombre del alumno o profesor" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleSearch(); } }}
                  placeholder="Nombre del alumno o profesor..."
                  className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#f2f4f6] text-sm focus:ring-2 focus:ring-[#FACC15]" />
              </div>
              <button type="button" onClick={handleSearch} disabled={searching}
                className="px-5 py-3 rounded-2xl bg-[#0F2A4A] text-white text-sm font-bold hover:bg-[#304869] disabled:opacity-60 transition-all cursor-pointer">
                {searching ? "Buscando..." : "Buscar"}
              </button>
            </div>

            {searchResults.length > 0 && (
              <ul className="mt-4 space-y-2">
                {searchResults.map((p) => (
                  <li key={p.id} className={`flex items-center justify-between p-3 rounded-2xl border-2 transition-all ${editingPerfil?.id === p.id ? "border-[#FACC15] bg-[#ffe083]/20" : "border-transparent bg-[#f2f4f6] hover:border-[#0F2A4A]/20"}`}>
                    <div className="flex items-center gap-3">
                      {p.foto_url ? (
                        <img src={p.foto_url} alt={p.nombre_completo} className="w-10 h-10 rounded-full object-cover border-2 border-[#FACC15]" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-[#FACC15] text-[#0F2A4A] flex items-center justify-center font-bold">{p.nombre_completo.charAt(0)}</div>
                      )}
                      <div>
                        <p className="font-bold text-sm text-[#0F2A4A]">{p.nombre_completo}</p>
                        <p className="text-xs text-[#4d4632]">{p.rol}{p.apodo ? ` · "${p.apodo}"` : ""}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => startEditing(p)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#0F2A4A] text-white text-xs font-bold hover:bg-[#304869] cursor-pointer">
                        <Edit3 className="w-3.5 h-3.5" />
                        Editar
                      </button>
                      {/* <button type="button" onClick={() => setDeletingPerfilId(p.id)}
                        className="p-1.5 rounded-full bg-[#ffdad6] text-[#93000a] hover:opacity-90 cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button> */}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Formulario de edición */}
          {editingPerfil && (
            <form onSubmit={handleEditSave} className="bg-white rounded-3xl shadow-md p-6 sm:p-8 border-2 border-[#FACC15]/60 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-[#0F2A4A] flex items-center gap-2">
                  <Edit3 className="w-5 h-5 text-[#006876]" />
                  Editando: {editingPerfil.nombre_completo}
                </h2>
                <button type="button" onClick={() => setEditingPerfil(null)} aria-label="Cerrar edición" className="p-1.5 rounded-full text-[#4d4632] hover:bg-[#f2f4f6] cursor-pointer"><X className="w-4 h-4" /></button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { label: "Nombre completo *", value: editNombre, onChange: setEditNombre, required: true, placeholder: "" },
                  { label: "Apodo o frase corta", value: editApodo, onChange: setEditApodo, placeholder: "Ej. El Pequeño Explorador" },
                  { label: "Color favorito", value: editColor, onChange: setEditColor, placeholder: "Ej. Azul Cielo" },
                  { label: "Comida favorita", value: editComida, onChange: setEditComida, placeholder: "Ej. Pizza de queso" },
                ].map(({ label, value, onChange, required, placeholder }, i) => (
                  <div key={label}>
                    <label htmlFor={`editar-${i}`} className="block text-sm font-bold text-[#0F2A4A] mb-1.5">{label}</label>
                    <input id={`editar-${i}`} type="text" required={required} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
                      className="w-full px-4 py-3 rounded-2xl bg-[#f2f4f6] text-sm focus:ring-2 focus:ring-[#FACC15]" />
                  </div>
                ))}
                <div>
                  <label htmlFor="editar-rol" className="block text-sm font-bold text-[#0F2A4A] mb-1.5">Rol</label>
                  <select id="editar-rol" value={editRol} onChange={(e) => setEditRol(e.target.value as RolPerfil)}
                    className="w-full px-4 py-3 rounded-2xl bg-[#f2f4f6] text-sm font-bold text-[#0F2A4A] focus:ring-2 focus:ring-[#FACC15]">
                    <option value="Alumno">Alumno</option>
                    <option value="Profesor">Profesor</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="editar-sueno" className="block text-sm font-bold text-[#0F2A4A] mb-1.5">{editRol === "Profesor" ? "Deseo para el curso" : "Cuando sea grande"}</label>
                  <input id="editar-sueno" type="text" value={editSueno} onChange={(e) => setEditSueno(e.target.value)}
                    placeholder={editRol === "Profesor" ? "Ej. Que nunca pierdan la curiosidad" : "Ej. Astronauta"}
                    className="w-full px-4 py-3 rounded-2xl bg-[#f2f4f6] text-sm focus:ring-2 focus:ring-[#FACC15]" />
                </div>
              </div>

              {/* Cambio de foto */}
              <div>
                <p className="block text-sm font-bold text-[#0F2A4A] mb-2">Cambiar foto (opcional)</p>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-[#f2f4f6] overflow-hidden border-2 border-[#FACC15] shadow-sm shrink-0">
                    {editFotoPreview ? (
                      <img src={editFotoPreview} alt="Nueva foto" className="w-full h-full object-cover" />
                    ) : editingPerfil.foto_url ? (
                      <img src={editingPerfil.foto_url} alt="Foto actual" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-display font-bold text-[#0F2A4A] text-xl">
                        {editingPerfil.nombre_completo.charAt(0)}
                      </div>
                    )}
                  </div>
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#d4e3ff] text-[#0F2A4A] text-sm font-bold cursor-pointer hover:brightness-95 transition-all relative focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-[#0F2A4A]">
                    <ImagePlus className="w-4 h-4" />
                    {editFotoPreview ? "Cambiar foto" : "Subir nueva foto"}
                    <input type="file" accept="image/*" onChange={(e) => handleFileChange(e, true)} className="sr-only" />
                  </label>
                  {editFotoPreview && (
                    <button type="button" aria-label="Quitar foto nueva" onClick={() => { setEditFotoBase64(null); setEditFotoPreview(null); }}
                      className="p-2 rounded-full bg-[#ffdad6] text-[#93000a] hover:opacity-90 cursor-pointer">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {editError && <div role="alert" className="p-3 rounded-xl bg-[#ffdad6] text-[#93000a] text-sm font-bold">{editError}</div>}
              {editSuccess && (
                <div role="status" className="p-3 rounded-xl bg-[#d4e3ff] text-[#0F2A4A] text-sm font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#006876]" />
                  {editSuccess}
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <Link href={`/perfil/${editingPerfil.slug}`} target="_blank"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#006876] hover:underline">
                  <ExternalLink className="w-4 h-4" />
                  Ver perfil público
                </Link>
                <button type="submit" disabled={editSubmitting}
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#0F2A4A] text-white text-sm font-bold shadow-md hover:bg-[#304869] active:scale-95 disabled:opacity-60 transition-all cursor-pointer">
                  <CheckCircle2 className="w-4 h-4 text-[#FACC15]" />
                  {editSubmitting ? "Guardando cambios..." : "Guardar Cambios"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Perfiles recién creados */}
      {createdProfiles.length > 0 && activeTab === "crear" && (
        <div className="bg-white rounded-3xl shadow-sm p-6 border border-[#0F2A4A]/8">
          <h2 className="font-display text-xl font-bold text-[#0F2A4A] mb-4 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
            Perfiles creados en esta sesión
          </h2>
          <ul className="space-y-2.5">
            {createdProfiles.map((p) => (
              <li key={p.id} className="flex items-center justify-between p-3 rounded-2xl bg-[#f2f4f6]">
                <div className="flex items-center gap-3">
                  {p.foto_url ? (
                    <img src={p.foto_url} alt={p.nombre_completo} className="w-10 h-10 rounded-full object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#FACC15] text-[#0F2A4A] flex items-center justify-center font-bold">{p.nombre_completo.charAt(0)}</div>
                  )}
                  <div>
                    <p className="font-bold text-sm text-[#0F2A4A]">{p.nombre_completo}</p>
                    <p className="text-xs text-[#4d4632]">{p.rol}</p>
                  </div>
                </div>
                <Link href={`/perfil/${p.slug}`}
                  className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#0F2A4A] text-white text-xs font-bold hover:bg-[#304869]">
                  Abrir Perfil
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
