# Task 8-realtime — Socket.io realtime mini-service

## Agent
full-stack-developer

## Task
Create a Socket.io real-time mini-service in `/home/z/my-project/mini-services/realtime/` running on port 3001 with `path: '/'` (for Caddy gateway), plus an internal HTTP POST `/emit` endpoint that Next.js API routes call to broadcast events to all connected clients.

## Work Log
1. Read `/home/z/my-project/worklog.md` and `/home/z/my-project/examples/websocket/server.ts` to understand project context and the established Socket.io pattern.
2. Created `package.json` with `socket.io ^4.8.3` and `dev: bun --hot index.ts`.
3. Ran `bun install` — resolved 22 packages, lockfile saved.
4. Created initial `index.ts` following the task spec (createServer handler + `new Server(httpServer, { path: '/' })`).
5. Diagnosed an HTTP-routing conflict: with `path: '/'`, engine.io's `check(req)` is `path === req.url.slice(0, path.length)`, which is true for every URL. The engine.io handler intercepts `POST /emit` and returns `{"code":0,"message":"Transport unknown"}` (HTTP 400). The naive `createServer(handler)` approach therefore cannot serve `/emit`.
6. Resolved it by attaching Socket.io first, then saving its `request` listeners, removing them, and installing a single dispatcher that:
   - handles `POST /emit` (reads JSON body `{ event, data }`, calls `io.emit(event, data)`, responds `{ ok: true }`)
   - handles `GET /health` (liveness probe)
   - delegates everything else to the saved engine.io listener (covers `/?EIO=4&transport=polling` handshakes and WebSocket upgrades via the untouched `upgrade` listener).
   Disabled `serveClient` since the frontend uses the npm `socket.io-client` package.
7. Verified all endpoints:
   - `POST /emit` (valid `{event,data}`) → `{"ok":true}` HTTP 200, event broadcasted via `io.emit`
   - `POST /emit` (invalid JSON) → `{"error":"Invalid JSON"}` HTTP 400
   - `POST /emit` (missing event field) → `{"ok":true}` HTTP 200 (warns in log)
   - `GET /health` → `{"ok":true,"service":"tope-tour-realtime","port":3001}` HTTP 200
   - `GET /?EIO=4&transport=polling` → engine.io handshake (sid + upgrades) HTTP 200 — proves socket.io still works
8. Ran an end-to-end test using the project's installed `socket.io-client`: connected a real WebSocket to `http://localhost:3001` with `path: '/'`, called `POST /emit` from the same script, and the client received the broadcast event `test-broadcast`. Full realtime round-trip confirmed.
9. Appended work log to `/home/z/my-project/worklog.md`.

## Stage Summary
- **Files created:**
  - `/home/z/my-project/mini-services/realtime/package.json`
  - `/home/z/my-project/mini-services/realtime/index.ts`
  - `/home/z/my-project/mini-services/realtime/realtime.log` (auto-generated runtime log)
- **Port:** 3001 (hardcoded, NOT from env)
- **Socket.io path:** `/` (required by Caddy gateway)
- **CORS:** `origin: "*"`, `methods: ["GET","POST"]`
- **Internal HTTP endpoint:** `POST /emit` → body `{ event: string, data?: any }` → `io.emit(event, data)` → response `{ ok: true }`
- **Liveness endpoint:** `GET /health` → `{ ok, service, port }`
- **Graceful shutdown** on SIGTERM/SIGINT (closes io then httpServer)
- **Service is running in the background** (PID verified, port 3001 listening)

## Important design note for downstream agents
With Socket.io `path: '/'`, engine.io intercepts ALL HTTP requests via prefix match. A plain `createServer(handler)` will NOT receive `/emit` requests. The current implementation re-orders listeners so our HTTP dispatcher runs first; if you need to add more internal HTTP endpoints, add them inside the `httpServer.on('request', ...)` handler in `index.ts` (NOT as a `createServer` callback).

### Frontend usage
```ts
import { io } from 'socket.io-client'
const socket = io('/?XTransformPort=3001', { path: '/', transports: ['websocket'] })
socket.on('tournament:created', (data) => { /* ... */ })
```

### Next.js API route broadcast
Server-side, so direct localhost is fine (no Caddy/XTransformPort needed):
```ts
await fetch('http://localhost:3001/emit', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ event: 'tournament:created', data: { id: 't1', /* ... */ } }),
})
```
