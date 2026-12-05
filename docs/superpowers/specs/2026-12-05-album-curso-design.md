# Álbum de fotos del curso, protegido con PIN

## Contexto
Se quiere un álbum del curso donde las familias suban y vean fotos usando el PIN. Hoy el PIN solo protege las escrituras y el bucket `slam-media` es público, así que no sirve para fotos privadas de niños.

## Decisiones tomadas por ti
- Cientos de fotos comprimidas: se usa **Supabase gratis** (1 GB compartido), sin servicios nuevos.
- Todos los que tengan el PIN ven y suben. Borrar se hace desde `/admin`.
- El PIN se escribe una vez por dispositivo (cookie).
- Quien tiene acceso puede **descargar las fotos** a su dispositivo.

## Descarga de fotos
- Botón "Descargar" en la vista ampliada de cada foto. El enlace se firma en el servidor con la opción `download` y un nombre legible (`album-curso-AAAA-MM-DD-xxxx.jpg`), así el navegador la guarda en vez de solo abrirla. Solo con cookie válida.
- Se descarga la versión guardada (1600 px): bien para móvil, pantalla e impresión de hasta unos 13 cm; **no es el original**.
- En iPhone suele quedar en "Archivos > Descargas"; para pasarla al carrete, mantener pulsada la foto y "Guardar en Fotos". Mostrar esa indicación y probarlo en un teléfono real.
- De una en una. Descargar varias o todo el álbum en un ZIP queda fuera de esta versión.
- Cada descarga gasta transferencia del plan gratis (unos 0,4 MB por foto).

## Alternativas consideradas
- Almacenamiento: Supabase (elegido), R2 (más espacio, otro servicio; innecesario para cientos), Vercel Blob (no aporta espacio).
- Acceso: cookie (elegida) frente a PIN en cada visita (se pierde al recargar).

## Decisiones mías (corrígelas si no te sirven)
- Cada foto: versión de 1600 px (JPEG 0.8, unos 300-500 KB) y miniatura de 400 px. Estimado: unas 2.000 fotos en 1 GB.
- La cookie dura 30 días; cambiar el PIN la invalida.
- Un solo álbum, sin carpetas ni eventos; 48 fotos por página; selección múltiple al subir; nombre de quien sube obligatorio.

## Implementación
Antes de escribir código, leer las guías relevantes en `node_modules/next/dist/docs/` (AGENTS.md). Guardar este diseño en `docs/superpowers/specs/2026-12-05-album-curso-design.md`.

1. **`supabase/schema.sql`** (re-ejecutable):
   - Bucket privado `album` (`public = false`, 2 MB, solo `image/jpeg`), sin políticas para `anon`.
   - Tabla `album_fotos` (`id`, `path`, `thumb_path`, `autor_nombre`, `created_at`), RLS activado, permisos solo para `service_role`.
2. **`src/lib/album-session.ts`** (solo servidor): crear y verificar la cookie `httpOnly`, `secure` en producción, `sameSite=lax`. Valor: vencimiento + HMAC derivado de la clave secreta y el PIN, comparado con `timingSafeEqual`. Nunca guarda el PIN.
3. **`src/app/actions/album.ts`**, con la convención `{ ok, error? }`:
   - `entrarAlbum(pin)`: usa `validateCoursePin` (`src/lib/supabase-admin.ts`) y pone la cookie.
   - `prepararSubida()`: exige cookie; genera rutas en el servidor y devuelve `createSignedUploadUrl` para foto y miniatura.
   - `confirmarSubida()`: exige cookie; valida el formato de las rutas y que los archivos existan; inserta la fila; `revalidatePath("/album")`.
   - `listarFotosAdmin(pin)` y `eliminarFoto(id, pin)`: validan el PIN; eliminar borra también los dos archivos.
4. **`src/lib/image.ts`**: redimensionar a `Blob` JPEG en canvas, siguiendo `compressToBase64` de `ProfileViewClient.tsx`.
5. **`src/app/album/page.tsx`** (`force-dynamic`) y **`src/components/AlbumClient.tsx`**:
   - Sin cookie: formulario de PIN; no se consulta ninguna foto.
   - Con cookie: cuadrícula de miniaturas con enlaces firmados de 1 hora (`createSignedUrls` con la clave secreta, en el servidor), vista ampliada con botón "Descargar", paginación.
   - Subida directa del navegador a Storage con `uploadToSignedUrl` (cliente de `src/lib/supabase.ts`), una foto a la vez, con progreso y error por archivo. No pasa por Vercel, así que no afecta el límite por petición.
   - Tras subir, actualizar el estado y llamar `router.refresh()`.
6. **`src/components/Navbar.tsx`**: enlace "Álbum".
7. **`src/components/AdminPanelClient.tsx`**: sección para ver y borrar fotos del álbum, con confirmación.
8. **`CLAUDE.md`**: documentar el bucket privado y la cookie como excepción a "el PIN es la única autorización".

## Fuera de alcance y riesgos
- Fotos de perfil y recuerdos siguen siendo públicos.
- El PIN es compartido y no hay límite de intentos: si es corto, se puede adivinar. Usar uno largo.
- Un enlace firmado copiado funciona para cualquiera hasta que vence.
- Los enlaces cambian en cada visita, lo que reduce la caché y gasta más transferencia del plan gratis.
- El plan gratis se pausa tras una semana sin actividad y no incluye copias de seguridad que convenga dar por seguras: guardar los originales aparte.
- Aparte: los 6 MB de `next.config.ts` superan el límite de Vercel (unos 4,5 MB, por confirmar). No se toca aquí.

## Verificación
El Supabase de `.env.local` es **producción**.
- `npm run lint`, `npx tsc --noEmit`, `npm run build`.
- Dev server sin claves de escritura (`SUPABASE_SECRET_KEY= CURSO_SECRET_PIN= npm run dev`): comprobar la pantalla de PIN y el diseño en móvil.
- Ejecutar el SQL nuevo en Supabase lo haces tú, o me das permiso explícito.
- Prueba de punta a punta (idealmente en un proyecto Supabase de pruebas; si es en producción, solo con tu permiso): entrar con PIN malo y bueno, recargar, subir varias fotos, abrir una, descargarla en computador, Android e iPhone, borrarla desde `/admin`, y confirmar que sin cookie no se ven y que la URL pública del bucket `album` falla.
