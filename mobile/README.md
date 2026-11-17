# ApoCorp HR — web app for workers (PWA)

A phone-first web app for factory and field workers. They can install it on their phone's home screen (PWA).

| Screen | What the worker does | Real HR API it calls |
|---|---|---|
| Sign in | company code + username + password (company code can be built in) | `POST /api/accounts/login/`, `GET /api/hr/me/` |
| Today | **Punch in / out** with GPS. Shows "you are at the office" before the tap. Shows today's punches, this month and coming holidays | `GET /api/hr/home/`, `POST /api/hr/attendance/punch/` |
| Attendance | **Monthly calendar**: present, late, half day, absent, leave, holiday, week off. Tap a day for in/out times | `GET /api/hr/attendance/`, `GET /api/hr/holidays/`, `GET /api/hr/leave/requests/` |
| Leave | **Balances**, my requests and their status, cancel a request, **apply** (half day, preview of days, document photo) | `GET /api/hr/leave/balances/`, `GET/POST /api/hr/leave/requests/`, `…/preview/`, `…/{id}/cancel/` |
| Goals | **Goals my manager set**, progress, health, history, update progress | `GET /api/hr/performance/goals/?scope=mine`, `…/{id}/`, `…/{id}/checkin/` |

There is no new backend. The app uses the same Django HR API as the HR website and the React Native app.

**Backend for the client (decided 5 Nov 2026): the HR inside the ERP.** It uses the live ERP backend
`https://apocorp-backend-fudtbranbbh8c4e5.centralindia-01.azurewebsites.net`, set in `.env.production`. The ERP's `main` has
included HR V1 since 3 Nov, and its `apps/hr` is identical to the code the contract test ran against. Worker logins are ERP
"employee" logins that HR creates under HR → People → employee → Link / create login.
The app also still works with the standalone HR (`ERP 44 code/ApoCorp-HR/backend`), because it has the same endpoints and the
contract test passes there too.

All rules (office geofence, punch rules, leave balance, notice days, approvals) stay on the server.

**Where it lives (decided 11 Nov 2026): inside the ERP frontend, at `erp.apocorptech.com/m/`.** This folder is part of the ERP
frontend repo. The ERP's `npm run build` builds the ERP and then this app into `dist/m/`, so the same Vercel deploy ships both.
Phones that open any ERP address are sent to `/m/` by a small script in the ERP's `index.html` (phone = touch screen whose
shorter side is under 600px; tablets, laptops and desktops keep the ERP; password-reset links are never redirected). Workers
and managers use the same screens; everything else is done in the ERP on a laptop. Sign-in is the ERP's: company code +
username + password (the code is remembered on the phone after the first sign-in).

## Stack
React 19 + TypeScript + Vite 7 + React Router 7. No UI library, no icon font, no web fonts, no maps (small and fast on weak
networks: about 100 KB gzipped on first load). Tests: Vitest + Testing Library. PWA: `public/manifest.webmanifest` plus a service
worker that `build/pwa.ts` generates at build time (scoped to `/m/`, so it never touches the ERP's pages).

## Run it on this PC (development)
1. Start the ERP backend as usual.
2. In this folder (`ApoCorpFE/mobile`):
   ```
   npm install
   $env:HR_BACKEND_URL="http://127.0.0.1:8000"; npm run dev
   ```
   Open http://localhost:5190/m/. Vite passes `/api` on to `HR_BACKEND_URL` (default `http://127.0.0.1:8010`), so no CORS
   setup is needed. Sign in with an ERP login that is linked to an HR employee.
   The ERP's own `npm run dev` does not redirect phones (so the ERP can be tried in a phone-sized window); use this instead.

**On a real phone (USB, real GPS, installable):** phones count `localhost` as secure, so forward the port over USB:
```
adb devices
adb reverse tcp:5190 tcp:5190      # then open http://localhost:5190/m/ in Chrome on the phone (npm run dev)
npm run phone                       # production build (service worker + install) on 5191, still using the local ERP
adb reverse tcp:5191 tcp:5191      # then http://localhost:5191/m/ → Chrome ⋮ → Install app
```
`npm run phone` builds with `.env.phone` (empty `VITE_API_URL`), so `/api` goes through `vite preview` to `HR_BACKEND_URL`.

## Checks (run before every release)
```
npm run check        # type-check + lint + unit/screen tests + production build
```
`npm run check` also checks the ERP's `vercel.json`: the `/m/` routing comes before the ERP's catch-all, and its security
policy matches `VITE_API_URL`.

Contract test against the real ERP backend code. It uses a throwaway test database and the made-up `hrdemo` company. It starts
no server and touches no real data. Re-run it whenever the backend's `apps/hr` changes:
```
cd "<ERP backend folder>";  ..\venv\Scripts\python manage.py test "<ERP frontend folder>\mobile\contract"
```
Set `CONTRACT_OUT=<folder>` to save the answers as JSON (the screen tests use them, in `src/test/fixtures/`).

## Release
Nothing separate: commit and push the ERP frontend as usual. Vercel runs the ERP's `npm run build` (ERP, then this app into
`dist/m/`) and serves both. Settings:
- `.env.production`: `VITE_API_URL` = the ERP backend (the build refuses a non-https address). `VITE_COMPANY_CODE` stays empty
  so workers type their company code (multi-company). `VITE_APP_NAME` = ApoCorp HR.
- ERP `vercel.json`: `/m/` page routing, cache rules and this app's security headers (only for `/m/...`).
- No backend change: the app is on the ERP's own address, which the backend already allows (CORS).

Installed apps update themselves: a new build shows "A new version is ready - Update now".

## Security notes
- Tokens are kept in the browser (localStorage). On a **shared phone** the worker ticks "This is a shared phone". The sign-in
  then stays only in that tab (sessionStorage) and ends after 5 minutes without a tap.
- HR data is held **in memory only**. The service worker caches the app's files, never `/api` answers.
- A strict Content-Security-Policy is set: no inline scripts, `connect-src` limited to the HR server, framing blocked. HSTS,
  nosniff, `Referrer-Policy: no-referrer` and `noindex` are also set.
- GPS is checked again **on the server** (the phone's check only warns early). The server stamps the punch time, so punches
  cannot be back-dated and offline punches are not queued.
- ERP logins have no token-refresh endpoint (tokens last 30 days). When the server answers 401, the app signs the worker out.
  The standalone HR's refresh endpoint is used when it exists.

## Folder map
```
src/lib/api.ts        HTTP client (Bearer + X-Tenant-ID, friendly errors, refresh/sign-out on 401)
src/lib/auth.tsx      sign-in state, /hr/me/, shared-phone idle sign-out
src/lib/calendar.ts   builds the month view from attendance rows + holidays + leave
src/lib/geo.ts        GPS + the server's geofence formula (early warning)
src/lib/goals.ts      goal maths (same as performance.py)
src/lib/pwa.ts        service worker registration, install prompt, update banner, online/offline
src/pages/            Login, Today (punch), CalendarPage, LeavePage, ApplyLeave, GoalsPage, GoalDetail
build/pwa.ts          writes the service worker (dist/m/sw.js); its test also checks the ERP's vercel.json
contract/             API contract test, run by either Django backend
```
