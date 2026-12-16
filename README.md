# Kloudspot Crowd Management Dashboard

A responsive analytics dashboard for monitoring crowd activity across Kloudspot sites. It combines historical analytics with live occupancy and alert updates to help operators understand footfall, dwell time, visitor demographics, and site activity.

## Features

- **Secure sign-in** with JWT authentication and protected dashboard routes.
- **At-a-glance KPIs** for live occupancy, footfall, and average dwell time, including previous-period comparisons.
- **Occupancy and demographic charts** across site-local date ranges.
- **Crowd entry records** with pagination, visitor and zone search, and an inside-only filter.
- **Live updates and alerts** delivered over an authenticated Socket.IO connection.
- **Site and date filters**, including today, yesterday, the last seven days, and a custom date.
- **Light and dark themes** with responsive layouts.
- **Optional activity simulator controls** for backend environments that support the simulator.

## Tech stack

- React 19 and TypeScript
- Vite
- Tailwind CSS 4 and shadcn/ui components
- TanStack Query
- Recharts
- Socket.IO Client
- Vitest and Testing Library

## Requirements

- Node.js and npm
- Access to a compatible Kloudspot Crowd Management API
- A valid backend account to sign in

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. (Optional) Configure the API server by creating a `.env.local` file in the project root:

   ```dotenv
   VITE_API_BASE_URL=https://your-api-host
   ```

   If this variable is omitted, the app uses `https://hiring-dev.internal.kloudspot.com`. The API host must provide the authentication, site, analytics, and Socket.IO services expected by this dashboard.

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open the local URL printed by Vite and sign in with your backend account.

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Type-check the project and create a production build in `dist/`. |
| `npm run preview` | Preview the production build locally. |
| `npm run lint` | Run Oxlint. |
| `npm test` | Run the Vitest test suite once. |

## Application routes

| Route | Description |
| --- | --- |
| `/login` | Sign in to the dashboard. |
| `/` | View site overview metrics, live occupancy, and analytics charts. |
| `/entries` | Browse and filter visit-level entry and exit records. |

Dashboard routes require authentication. The app keeps the access token in the browser session and sends it to the API as a Bearer token. An unauthorized response signs the user out.

## Backend integration

The frontend integrates with the following backend services:

- `POST /api/auth/login` for authentication
- `GET /api/sites` for available sites
- `POST /api/analytics/footfall`, `/dwell`, `/occupancy`, `/demographics`, and `/entry-exit` for analytics
- `GET /api/sim/start` and `/api/sim/stop` for optional simulator controls
- Socket.IO `live_occupancy` and `alert` events for live occupancy and notifications

Analytics are requested for the selected site's timezone and date range. Backend endpoint details and the observed response contract are documented in [the dashboard design specification](docs/superpowers/specs/2026-12-14-crowd-management-dashboard-design.md).

## Project structure

```text
src/
  api/          API client, endpoint functions, and shared types
  auth/         Authentication state and protected routes
  components/   Dashboard, layout, and UI components
  context/      Shared dashboard filters
  lib/          Date, metric, theme, and cache utilities
  pages/        Login, overview, and crowd entries screens
  realtime/     Socket.IO connection and event handling

```