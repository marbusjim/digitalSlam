export type RolPerfil = "Alumno" | "Profesor";

export interface Perfil {
  id: string;
  slug: string;
  nombre_completo: string;
  apodo: string | null;
  rol: RolPerfil;
  foto_url: string | null;
  color_favorito: string | null;
  comida_favorita: string | null;
  sueno_futuro: string | null;
  created_at: string;
}

export interface EntradaSlam {
  id: string;
  perfil_id: string;
  autor_nombre: string;
  mensaje: string | null;
  dibujo_url: string | null;
  aprobado: boolean;
  created_at: string;
}

export interface PerfilConConteo extends Perfil {
  entradas_count: number;
}
