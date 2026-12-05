# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm run dev        # dev server on :3000
npm run build      # production build
npm run start      # serve the build
npm run lint       # ESLint (flat config)
npx tsc --noEmit   # type check
```

No test framework is configured. Lint and type check are expected to pass cleanly. `@next/next/no-img-element` is disabled on purpose because `images.unoptimized` is set, so plain `<img>` is fine.

## Setup

Copy `.env.local.example` to `.env.local` and run `supabase/schema.sql` in the Supabase project (tables, RLS policies, and the public `slam-media` bucket). There is no migration tool: `schema.sql` is the source of truth and is written to be re-runnable. `create table if not exists` will not alter existing tables, so column changes need explicit `alter table` statements.

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (falls back to `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
- `SUPABASE_SECRET_KEY` (falls back to `SUPABASE_SERVICE_ROLE_KEY`), server only
- `CURSO_SECRET_PIN`, the shared course PIN

`next.config.ts` hardcodes a LAN IP in `allowedDevOrigins` for testing from phones; change it if the dev machine's address differs.

## Architecture

A digital slam book / yearbook for a kindergarten class: a directory of students and teachers (`/`), a memory wall per profile (`/perfil/[slug]`), and a profile management panel (`/admin`). Next.js App Router, React, Tailwind v4, Supabase. UI text, error messages, and domain identifiers (`perfiles`, `entradas_slam`, `rol: "Alumno" | "Profesor"`) are in Spanish.

### Read and write paths are separate

- **Reads** use the publishable key (`src/lib/supabase.ts`) under RLS. `getSupabaseClient()` returns `null` when env vars are missing, and callers must handle that (home shows an unconfigured state, profile pages 404). Pages are server components with `dynamic = "force-dynamic"` that fetch and pass data to a `*Client` component. The admin profile search queries Supabase directly from the browser.
- **Writes** go only through server actions in `src/app/actions/` using the secret key (`src/lib/supabase-admin.ts`). Never import that module into client code.

### The PIN is the only authorization

There are no user accounts or sessions. Every mutating server action receives the PIN as an argument and must call `validateCoursePin` before doing anything, because the actions run with a key that bypasses RLS. The `/admin` unlock screen is only client-side state; the route itself is public. The same PIN covers posting memories, deleting them, and all admin operations.

### Course album (private)

`/album` is the one place where reads are protected, and the one exception to the PIN rules above. Photos live in the private `album` bucket and `album_fotos` has no `anon` access. Entering the PIN sets a 30-day signed `httpOnly` cookie (`src/lib/album-session.ts`; changing the PIN invalidates it), and the upload and download actions check that cookie instead of receiving the PIN. Deleting still requires the PIN (`/admin`) and does remove the files. `leerPaginaAlbum` (`src/lib/album.ts`) does no permission check, so callers must. Photos upload straight from the browser through signed upload URLs, not as Base64.

### Mutation convention

Actions return `{ ok, error?, ... }` rather than throwing, then call `revalidatePath` for `/` and the affected profile. Client components hold their own copy of the data in state, so after a successful action they must update it from the result (and usually call `router.refresh()`); a refresh alone does not reset state initialized from props.

### Images

Images travel as Base64 data URLs: the browser downscales photos to JPEG on a canvas (or `DrawingCanvas` emits PNG), the action passes the string to `uploadBase64ToSlamMedia`, and the public Storage URL is saved on the row. The size limit is enforced in three places that must stay consistent: `serverActions.bodySizeLimit` (6mb, which has to cover Base64 overhead) in `next.config.ts`, the 5 MB check in `src/lib/storage-upload.ts`, and the bucket's `file_size_limit` / MIME list in `schema.sql`. Deleting a row does not delete its Storage file.

### Data model notes

- `entradas_slam` cascades on profile delete and requires a message or a drawing/photo. `aprobado` is always inserted as `true` (no moderation UI), but reads filter on it.
- A profile's `slug` is set at creation and does not change when the name is edited.
- The delete-profile button in `AdminPanelClient` is commented out, although the action and confirmation modal still exist.

### PDF export and styling

"Export to PDF" is `window.print()`. The layout is controlled by the `@media print` block in `src/app/globals.css` plus the `no-print`, `print-*` classes and `print:` variants in `ProfileViewClient`; check print preview after changing the profile page. Theme tokens are declared in `globals.css` via `@theme inline`, but components mostly use literal hex values such as `bg-[#0F2A4A]`.
