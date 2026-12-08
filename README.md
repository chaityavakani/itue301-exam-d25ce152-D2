# SwiftParcel Courier Booking and Tracking

SwiftParcel is a React/Vite frontend with an Express/Mongoose API. The frontend is
in `frontend/`; the API is in `backend/`.

## Run locally (Windows PowerShell)

In the `backend/` directory, install dependencies, copy `.env.example` to `.env`,
set a private `JWT_SECRET` and your `MONGO_URI`, then run `npm run seed` and
`npm start`. In a second terminal, run `npm install` and `npm run dev` from
`frontend/`; the frontend defaults to `http://localhost:5000/api/v1`, or set
`$env:VITE_API_URL` before starting Vite to use another API URL.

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
| GET | `/hubs/manage` | Agent or Admin |
| POST | `/hubs` | Agent or Admin |
| PATCH | `/hubs/:id` | Agent or Admin |
| PUT | `/hubs/:id` | Agent or Admin |
| PATCH | `/hubs/:id/archive` | Agent or Admin |
| POST | `/parcels` | Customer |
| GET | `/parcels/my` | Customer |
| PATCH | `/parcels/:id/cancel` | Parcel owner |
| PATCH | `/parcels/:id/status` | Agent or Admin |
| GET | `/agent/overview` | Agent |
| GET | `/admin/overview` | Admin |
| GET | `/admin/parcels` | Admin |
| GET | `/admin/hubs` | Admin |
| GET | `/admin/customers` | Admin |
| PATCH | `/admin/customers/:id/role` | Admin |

Richardson Maturity Model: Level 2 — resource URIs and HTTP methods/status codes express operations.  
It is not Level 3 because responses do not include hypermedia links or action controls.

The separate lazy-loaded `/admin` page provides overview counts, parcel status
management, hub operations, and customer-role management. Admin-only API routes
are protected by `authGuard` and `authorize('admin')`. The server checks the
account's current database role on protected requests so role changes take
effect for existing tokens too. To access the dashboard locally, register an
account, change its role to `admin` in Compass, then sign out and back in.

The lazy-loaded `/agent` page loads its parcel queue and hub list from
`GET /api/v1/agent/overview`. Agents can advance parcels by one status through
`PATCH /api/v1/parcels/:id/status` and toggle hub operations through
`PATCH /api/v1/hubs/:id`. Both agent and admin hub panels support creating,
editing, pausing/resuming, and archiving/restoring hubs. Archiving marks a hub
non-operational and removes it from parcel-booking choices without deleting it
or breaking existing parcel references.

## Task 4: MongoDB setup and business rules

### Connect MongoDB Compass

Compass is a database client, not the MongoDB server. Install and start MongoDB
Community Server for a local database, or create an Atlas cluster for a hosted
database. No API key is needed for this project; use a MongoDB connection URI and
keep its password private.

For a local database:

1. Start the MongoDB Community Server service and open MongoDB Compass.
2. Connect with `mongodb://127.0.0.1:27017/swiftparcel`. The database is created
   when the seed script writes its first documents.
3. In `backend/`, copy `.env.example` to `.env`; keep the local URI in
   `MONGO_URI` and replace `JWT_SECRET` with a long random value.
4. Run `npm run seed` from `backend/`. This safely upserts three hubs, including
   one non-operational hub.

For MongoDB Atlas, create a database user and allow your current IP in Atlas
Network Access, then choose **Connect → Compass** and copy the provided URI.
Replace the password placeholder locally, use that URI as `MONGO_URI`, and paste
the same URI into Compass. Never paste the URI, database password, or Atlas API
key into chat or commit it to source control.

To create an agent through Compass, register a normal account first, open the
`swiftparcel` database's `customers` collection, find that customer's document,
change `role` from `customer` to `agent`, and save. Registration always creates
customers and deliberately ignores a client-supplied role.

### Validation and business rules

Parcel charges are computed on the server as `round((50 + 20 × weightKg) ×
serviceMultiplier)`, where express uses `1.5`. Parcel booking rejects unknown or
non-operational hubs; status updates must advance exactly one step. The
`customerId + createdAt` compound index supports newest-first customer queries.

Mongoose validation errors return HTTP 400 with a list of messages; duplicate
keys return 409 and invalid ObjectIds return 400. Example validation response:

```json
{
  "success": false,
  "message": "Validation failed.",
  "errors": ["Pincode must contain exactly 6 digits."]
}
```

Run the backend checks from `backend/` with `npm test`. Start the API with
`npm start` after setting `MONGO_URI` and `JWT_SECRET` in `.env`.

## Task 5: caching, background notification, and scaling

`GET /api/v1/hubs` caches its response for 60 seconds and returns
`X-Cache: MISS` when MongoDB is queried or `X-Cache: HIT` when served from
memory. An agent's hub toggle invalidates the shared in-process key
`hubs:all`.

Response-time evidence from three local HTTP requests per cache state (Node
fetch client, local MongoDB):

| Cache state | Request 1 | Request 2 | Request 3 | Average |
| --- | ---: | ---: | ---: | ---: |
| MISS | 9.95 ms | 11.12 ms | 48.96 ms | 23.34 ms |
| HIT | 4.56 ms | 7.51 ms | 7.31 ms | 6.46 ms |

The HIT average was about 72% lower in this run; the slower third MISS shows
local timing variability. For the required Postman/Thunder Client evidence,
repeat the six requests in that client and capture its response-time display;
toggle an agent-accessible hub between MISS batches to invalidate the cache.

After a parcel is saved, the API emits `parcel-booked` with its tracking ID,
destination, and customer email. The registered listener simulates a two-second
SMS operation without delaying the 201 response; the expected console ordering
is the completed POST request log before `[NOTIFY] done`.

Verified local log order:

```text
[POST] [/api/v1/parcels] [201] [23ms]
[NOTIFY] done 2026-12-08T08:40:33.394Z trackingId=SP1796719231379890582
```

With three backend instances:

- Each `node-cache` is isolated and can hold stale hub data; replace it with
  shared Redis caching and cross-instance invalidation.
- An in-process `EventEmitter` is instance-local and loses work when a process
  exits; replace it with a durable queue or broker and separate workers.
- Keeping cache and job state outside the API instances lets the HTTP services
  remain stateless behind the load balancer.
