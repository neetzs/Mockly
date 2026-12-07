# Migración del frontend: Vite → Next.js (App Router)

Rama: `feat/nextjs-migration`. El backend .NET no cambia (salvo detalles puntuales que se anotan).
Regla: cada fase termina con `npm run lint && npm run build` en verde y la app andando en local.

## Por qué migramos

- La consigna del bootcamp pide Next.js (App Router, Server Components, Server Actions, cookie httpOnly).
- Seguridad: hoy el JWT vive en `localStorage` → cualquier script inyectado (XSS) lo puede leer.
  Con una cookie `httpOnly` el JavaScript del navegador no la puede leer.

## Fases

### Fase 1 — Esqueleto: la misma app, corriendo sobre Next
Objetivo: que todo funcione igual que hoy, pero con Next en vez de Vite + React Router.

- [x] `next.config.ts`, `tsconfig.json`, ESLint de Next, scripts de `package.json`.
- [x] `src/app/layout.tsx` reemplaza a `index.html` + `main.tsx` (script anti-flash del tema incluido).
- [x] Rutas = carpetas en `src/app/` (ver tabla abajo). Las páginas de `features/` se reutilizan tal cual.
- [x] `react-router-dom` → `next/link` y `next/navigation`.
- [x] Componentes con hooks marcados con `'use client'`.
- [x] Tema y sesión adaptados para que no rompan al renderizar en el servidor (ver "Hidratación").
- [x] `VITE_API_BASE_URL` → `NEXT_PUBLIC_API_BASE_URL` (provisorio: en la fase 2 deja de ser pública).

### Fase 2 — Sesión con cookie httpOnly (patrón BFF)
- [ ] Login/registro: Next llama a la API, guarda el JWT en la cookie `mockly_token` (httpOnly, secure, sameSite=lax).
- [ ] `src/proxy.ts` (en Next 16 se llama así; antes era `middleware.ts`): sin cookie → redirige a `/login`.
- [ ] Route Handler `app/api/backend/[...path]/route.ts`: reenvía los pedidos del navegador a la API
      agregando `Authorization: Bearer <token>` (el navegador nunca ve el token).
- [ ] `AuthContext` recibe el usuario desde el servidor; logout borra la cookie.
- [ ] SignalR: Route Handler `/api/hub-token` (opción 1 del análisis; con dominio propio → opción 3).

### Fase 3 — Lo que pide la rúbrica de Next
- [ ] Listado y detalle de búsquedas como **Server Components** (fetch en el servidor).
- [ ] Login, registro y "crear búsqueda" con **Server Actions + `useActionState`** e `isPending`.
- [ ] `not-found.tsx` y `loading.tsx` propios.

### Fase 4 — Deploy y CI
> Hasta esta fase el `Dockerfile` del front sigue siendo el de Vite + nginx: en esta rama no se deploya.
- [ ] Dockerfile con `output: 'standalone'` (Node en vez de nginx), puerto 3000.
- [ ] `deploy.sh` y `docker-compose.yml`: variable `API_BASE_URL` en runtime, no en build.
- [ ] README y `.env.example` del front.

## Mapa de rutas

| React Router (antes) | Next App Router (ahora) |
|---|---|
| `/` | `src/app/page.tsx` |
| `/login`, `/register` | `src/app/login/page.tsx`, `src/app/register/page.tsx` |
| layout con Navbar (`AppLayout`) | `src/app/(app)/layout.tsx` |
| `ProtectedRoute` Candidate | `src/app/(app)/(candidate)/layout.tsx` |
| `/interviews`, `/interviews/:id`, `/practice` | `(candidate)/interviews/page.tsx`, `interviews/[id]/page.tsx`, `practice/page.tsx` |
| `ProtectedRoute` Recruiter | `src/app/(app)/(recruiter)/layout.tsx` |
| `/dashboard`, `/dashboard/openings/new`, `/dashboard/openings/:id`, `/dashboard/sessions/:id` | `(recruiter)/dashboard/...` |

Las carpetas entre paréntesis, como `(app)`, son **route groups**: agrupan rutas para compartir un layout
pero **no aparecen en la URL**. `[id]` es un **segmento dinámico** (equivale a `:id`).

## Conceptos clave

- **Server Component** (por defecto en `app/`): se ejecuta en el servidor, puede hacer `fetch` con secretos,
  no puede usar hooks (`useState`, `useEffect`) ni `window`.
- **Client Component** (`'use client'` arriba del archivo): igual que un componente de Vite; se renderiza
  una vez en el servidor (HTML inicial) y después se "hidrata" en el navegador.
- **Hidratación**: React toma el HTML que vino del servidor y le conecta los eventos. Si el primer render del
  navegador no coincide con el del servidor (por ejemplo porque leyó `localStorage`), React avisa un error.
  Por eso lo que depende del navegador se lee *después* de hidratar (`useEffect` / `useSyncExternalStore`).
- **Variables de entorno**: `NEXT_PUBLIC_*` se copian al JavaScript del navegador al compilar (como `VITE_*`).
  Las demás solo existen en el servidor.

## Decisiones

- Las páginas siguen viviendo en `src/features/<feature>/`; los archivos de `src/app/` son "cáscaras" finas
  que las importan. Así la organización por feature no cambia y el diff es chico.
- `next dev -p 5173`: mismo puerto que Vite, para no tocar el CORS del backend en desarrollo.
- Tailwind 3 se mantiene (Next lo soporta vía PostCSS); migrar a Tailwind 4 no es parte de este trabajo.
