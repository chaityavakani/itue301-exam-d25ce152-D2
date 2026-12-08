# SwiftParcel Courier Booking and Tracking

SwiftParcel is a React/Vite frontend with an Express/Mongoose API. The frontend is
in `frontend/`; the API is in `backend/`.

## Task 2: lazy-loading and build evidence

The measurements below are from `npm run build` in `frontend/`. The first
measurement is the original starter build before lazy loading; the second is the
API-connected build with `AgentPanel` loaded on demand.

| Build | Main JavaScript bundle |
| --- | ---: |
| Before lazy loading (starter baseline) | 269.31 kB |
| After lazy loading (Task 2 build) | 272.81 kB |

The Task 2 output also contains a separate `AgentPanel` chunk (0.83 kB). The main
bundle grew because API integration was added between these builds; the route
split is confirmed by the separate chunk in the second build.

To capture the requested browser evidence after starting the frontend and API:

1. Run `npm run build` in `frontend/` and capture the terminal output showing
   both `index-*.js` and `AgentPanel-*.js`.
2. Serve the production build with `npm run preview`. Sign in as an agent, open
   browser DevTools, select Network, enable **Slow 3G**, and clear the request
   list.
3. Load a non-agent route and capture the Network list; then open `/agent` and
   capture the list showing `AgentPanel-*.js` downloaded only at that point.

The screenshots must be captured in the local browser; build logs alone do not
represent a DevTools Network screenshot.

## Task 3: REST API

The Express API is mounted at `/api/v1` and provides:

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | `/auth/register` | Public |
| POST | `/auth/login` | Public |
| GET | `/hubs` | Public |
| PATCH | `/hubs/:id` | Agent |
| POST | `/parcels` | Customer |
| GET | `/parcels/my` | Customer |
| PATCH | `/parcels/:id/cancel` | Parcel owner |
| PATCH | `/parcels/:id/status` | Agent |

Richardson Maturity Model: Level 2 — resources have distinct URIs and use
HTTP methods and status codes to express operations and outcomes.
It does not reach Level 3 because responses do not include hypermedia links or
action controls.
