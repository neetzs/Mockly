# Mockly — Plataforma SaaS de Evaluación Técnica Automatizada con IA

Mockly es una plataforma SaaS integral diseñada para optimizar, estandarizar y acelerar los procesos de reclutamiento y nivelación técnica. Combina un entorno de codificación interactivo en vivo con evaluación automatizada mediante Inteligencia Artificial, emitiendo métricas objetivas y análisis de competencias en tiempo real.

> Desarrollado como proyecto integrador para el bootcamp de **Devlights**.

**Demo online:** https://mockly-web.livelyflower-4c57b67d.brazilsouth.azurecontainerapps.io
(usuarios `recruiter@mockly.dev` / `candidate@mockly.dev`, contraseña `Demo123!`; la primera visita puede tardar ~15 s porque las apps escalan a 0)

---

## Funcionalidades Clave del MVP

- **Landing Page SaaS (`/`):** Presentación del producto, propuesta de valor y comparativa de tiers de suscripción simulados.
- **Autenticación Basada en Roles (RBAC):** Flujo seguro de login y registro segregado para `Candidate` y `Recruiter` con JWT.
- **Sala de Entrevista Interactiva:** Entorno de coding en navegador con Monaco Editor configurado para **C#**, evaluación de código en tiempo real asistida por IA y emisión automática de certificados de rendimiento en formato PDF.
- **Motor de Evaluación Estructurado:** Integración mediante `Microsoft.Extensions.AI` (`IChatClient`) con garantía de formato JSON estricto para calificar legibilidad, complejidad algorítmica y patrones de diseño.
- **Dashboard en Tiempo Real para Reclutadores:** Sincronización instantánea mediante WebSockets con ASP.NET Core SignalR, ranking dinámico de postulantes y visualización de matrices de habilidades con Recharts.
- **Seed Data de Inicialización:** Precarga automática de perfiles, retos técnicos en C# y métricas para pruebas inmediatas de demostración técnica.

---

## Stack Tecnológico

- **Backend:** .NET 10 (C# 14), Clean Architecture, Entity Framework Core 10, PostgreSQL
- **Tiempo Real & Reportes:** ASP.NET Core SignalR, QuestPDF
- **Motor de IA:** `Microsoft.Extensions.AI` (`IChatClient` con JSON estricto)
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, shadcn/ui
- **Herramientas de Cliente:** Monaco Editor (`@monaco-editor/react`), Recharts, `@microsoft/signalr`
- **Infraestructura:** Docker Compose, PostgreSQL 17 Alpine
- **Seguridad & Validación:** JWT Bearer, BCrypt.Net, FluentValidation

## Estructura del Monorepo

```text
Mockly/
├── backend/
│   ├── src/
│   │   ├── Domain/          # Entidades puras, enums y contratos (sin dependencias externas)
│   │   ├── Application/     # Casos de uso, DTOs, validaciones FluentValidation y servicios
│   │   ├── Infrastructure/  # EF Core, PostgreSQL, persistencia, seguridad (JWT/BCrypt)
│   │   └── WebApi/          # Minimal APIs, middlewares, CORS y endpoints
│   ├── Dockerfile
│   └── Mockly.slnx
├── frontend/                # React 19 SPA con Vite, Tailwind CSS y componentes shadcn/ui (Dockerfile + nginx)
├── docker-compose.yml       # Demo completa: PostgreSQL + API + frontend
├── .editorconfig
├── .env.example
├── .gitignore
└── README.md
```

## Decisión técnica: React + Vite en lugar de Next.js

La consigna del proyecto final sugiere Next.js (App Router) para el frontend. Mockly usa **React 19 + Vite** (SPA) por decisión consciente:

- **El backend ya es la capa de servidor.** Toda la lógica de negocio, autenticación (JWT), evaluación por IA, generación de PDF y tiempo real (SignalR) vive en la API .NET con Clean Architecture. Next.js aporta sobre todo renderizado en servidor y rutas de API propias, que acá duplicarían lo que ya resuelve el backend.
- **La app es privada e interactiva.** Casi todas las pantallas (sala de entrevista con Monaco, dashboard en tiempo real, gráficos) están detrás del login y dependen del navegador: WebSockets, editor de código, estado en vivo. El SSR y el SEO, el fuerte de Next.js, no suman en ese contexto; solo la landing es pública.
- **Deploy más simple.** El build de Vite son archivos estáticos que sirve nginx en un contenedor liviano; no hace falta un servidor Node en producción.
- **Tiempos de la entrega.** El frontend ya estaba terminado, probado y desplegado en Azure; reescribirlo antes de la entrega agregaba riesgo sin mejorar la funcionalidad.

Para comprobar que el cambio es viable se hizo una migración exploratoria en la rama [`feat/nextjs-migration`](https://github.com/neetzs/Mockly/tree/feat/nextjs-migration): App Router, `next/link` y `next/navigation` en lugar de React Router, y lectura de sesión y tema compatible con SSR (`useSyncExternalStore`). Queda como base si a futuro conviene pasar a Next.js, por ejemplo para guardar la sesión en una cookie `httpOnly` o renderizar la landing en el servidor.

## Cómo levantarlo

### Demo completa con Docker / Podman

```bash
podman compose up -d --build      # o: docker compose up -d --build
```

| Servicio | URL |
|---|---|
| Frontend | http://localhost:5173 |
| API (OpenAPI en `/openapi/v1.json`) | http://localhost:5067 |
| PostgreSQL | `localhost:5432` |

Al arrancar, la API aplica las migraciones y carga datos de demostración automáticamente.

**Usuarios demo** (contraseña `Demo123!`):
- `candidate@mockly.dev` — candidato con 3 retos en C# para resolver
- `recruiter@mockly.dev` — reclutador con dashboard y ranking en tiempo real

**IA real (opcional):** sin API key se usa un evaluador simulado. Para usar OpenAI, creá un archivo `.env` en la raíz (está en `.gitignore`, nunca se sube) con:

```
OPENAI_API_KEY=sk-...
```

Compose lo lee automáticamente. Al arrancar, el log de la API indica qué motor quedó activo (`Motor de evaluación por IA: OpenAI, modelo gpt-6-luna` o `Evaluador simulado`).

### Desarrollo local

```bash
podman compose up -d postgres                          # solo la base
cd backend && dotnet run --project src/WebApi          # API en http://localhost:5067 (Scalar en /scalar)
cd frontend && npm install && npm run dev              # frontend en http://localhost:5173
```

En Development la API también migra y siembra al arrancar. La API key de OpenAI se carga con:

```bash
dotnet user-secrets set "OpenAI:ApiKey" "sk-..." --project backend/src/WebApi
```

### Configuración de la IA

| Clave | Default | Para qué |
|---|---|---|
| `OpenAI:ApiKey` | — | Sin key se usa el evaluador simulado |
| `OpenAI:Model` | `gpt-6-luna` | Modelo de OpenAI |
| `OpenAI:Temperature` | no se envía | Solo para modelos que la aceptan (los de razonamiento la rechazan) |
| `RateLimiting:AiEvaluation:PermitLimit` | `5` | Envíos de código por usuario por ventana |
| `RateLimiting:AiEvaluation:WindowSeconds` | `60` | Duración de la ventana |

En Docker o en Azure se pasan como variables de entorno reemplazando `:` por `__` (por ejemplo `OpenAI__Model`). En producción la key va como secreto de la Container App, nunca en el repo.

## Deploy (Azure Container Apps)

`infra/azure/deploy.sh` crea o actualiza todo en el resource group `mockly-rg` (región `brazilsouth`): PostgreSQL Flexible Server (B1ms), Azure Container Registry y dos Container Apps (`mockly-api` y `mockly-web`).

```bash
az login
infra/azure/deploy.sh                    # deploya el último commit (git archive HEAD), no los cambios sin commitear
MIN_REPLICAS=1 infra/azure/deploy.sh     # para una demo: evita el arranque en frío de ~15 s
```

- Las imágenes se compilan en local con Podman y se suben al registry (la suscripción de estudiante no permite ACR Tasks).
- Los secretos generados (password de Postgres, clave JWT) quedan en `infra/azure/.deploy.env`, que está en `.gitignore`. La key de OpenAI se toma de los user-secrets de la API.
