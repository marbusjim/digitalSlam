-- ============================================================================
-- Slam Digital (Anuario Interactivo Kínder) - Supabase Schema & Storage
-- ============================================================================

-- Extensión para generación de UUIDs
create extension if not exists "pgcrypto";

-- 1. Tabla de Perfiles (Alumnos y Profesores)
create table if not exists public.perfiles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  nombre_completo text not null,
  apodo text,
  rol text not null check (rol in ('Alumno', 'Profesor')),
  foto_url text,
  color_favorito text,
  comida_favorita text,
  sueno_futuro text,
  created_at timestamptz not null default now()
);

create index if not exists idx_perfiles_slug on public.perfiles (slug);
create index if not exists idx_perfiles_rol on public.perfiles (rol);

-- 2. Tabla de Entradas del Slam (Mensajes y Dibujos)
create table if not exists public.entradas_slam (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  autor_nombre text not null,
  mensaje text,
  dibujo_url text,
  aprobado boolean not null default true,
  created_at timestamptz not null default now(),
  constraint chk_mensaje_o_dibujo check (
    coalesce(length(trim(mensaje)), 0) > 0 or dibujo_url is not null
  )
);

create index if not exists idx_entradas_slam_perfil_id on public.entradas_slam (perfil_id);
create index if not exists idx_entradas_slam_created_at on public.entradas_slam (created_at desc);

-- 3. Row Level Security (RLS) - Lectura Pública Segura
-- Las escrituras se realizan exclusivamente desde Next.js Server Actions
-- usando SUPABASE_SECRET_KEY (service_role) tras validar CURSO_SECRET_PIN.
alter table public.perfiles enable row level security;
alter table public.entradas_slam enable row level security;

-- GRANT explícito al rol service_role para operaciones de escritura.
-- Supabase no siempre incluye INSERT/UPDATE/DELETE en el schema public por defecto.
grant all privileges on public.perfiles      to service_role;
grant all privileges on public.entradas_slam to service_role;
grant all privileges on public.perfiles      to authenticated;
grant all privileges on public.entradas_slam to authenticated;
grant select        on public.perfiles       to anon;
grant select        on public.entradas_slam  to anon;

-- Políticas de LECTURA pública
drop policy if exists "Lectura publica de perfiles" on public.perfiles;
create policy "Lectura publica de perfiles"
  on public.perfiles
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Lectura publica de entradas aprobadas" on public.entradas_slam;
create policy "Lectura publica de entradas aprobadas"
  on public.entradas_slam
  for select
  to anon, authenticated
  using (aprobado = true);

-- Políticas de ESCRITURA solo para service_role (Server Actions validados con PIN)
drop policy if exists "Escritura service_role en perfiles" on public.perfiles;
create policy "Escritura service_role en perfiles"
  on public.perfiles
  for all
  to service_role
  using (true)
  with check (true);

drop policy if exists "Escritura service_role en entradas_slam" on public.entradas_slam;
create policy "Escritura service_role en entradas_slam"
  on public.entradas_slam
  for all
  to service_role
  using (true)
  with check (true);

-- 4. Bucket público de Supabase Storage para fotos de perfil y dibujos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'slam-media',
  'slam-media',
  true,
  5242880, -- 5 MB
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Lectura publica de slam-media" on storage.objects;
create policy "Lectura publica de slam-media"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'slam-media');

drop policy if exists "Escritura service_role en slam-media" on storage.objects;
create policy "Escritura service_role en slam-media"
  on storage.objects
  for all
  to service_role
  using (bucket_id = 'slam-media')
  with check (bucket_id = 'slam-media');

-- 5. Álbum del curso: bucket PRIVADO y su tabla. Sin acceso para anon:
-- el servidor valida la cookie del álbum y entrega enlaces firmados.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'album',
  'album',
  false,
  2097152, -- 2 MB
  array['image/jpeg']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.album_fotos (
  id uuid primary key,
  path text not null unique,
  thumb_path text not null unique,
  autor_nombre text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_album_fotos_created_at on public.album_fotos (created_at desc);

alter table public.album_fotos enable row level security;
revoke all on public.album_fotos from anon, authenticated;
grant all privileges on public.album_fotos to service_role;
