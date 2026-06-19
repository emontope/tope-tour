import { createServer } from 'http'
import { Server } from 'socket.io'

const PORT = 3001

// 1. Create a bare HTTP server. We deliberately do NOT pass a request handler
//    to createServer(), because with `path: '/'` Socket.io's engine.io
//    intercepts every HTTP request via prefix match (every URL starts with '/'),
//    which would prevent our handler from running. Instead, we register our
//    own dispatcher AFTER attaching Socket.io (see step 3) so it runs first.
const httpServer = createServer()

// 2. Attach Socket.io. `path: '/'` is REQUIRED so the Caddy gateway can
//    forward browser connections (io("/?XTransformPort=3001")) to this service.
const io = new Server(httpServer, {
  path: '/',
  cors: { origin: '*', methods: ['GET', 'POST'] },
  pingTimeout: 60000,
  pingInterval: 25000,
  // We serve the client via the npm `socket.io-client` package, so disable
  // the built-in static file handler. This also keeps the request-listener
  // chain minimal (only engine.io's handler), simplifying step 3.
  serveClient: false,
})

// 3. Reclaim control of HTTP routing.
//    After `new Server(httpServer, ...)`, engine.io has registered a single
//    'request' listener that intercepts every URL (because path === '/').
//    We save that listener, remove it, and install our own dispatcher that:
//      - handles POST /emit (broadcast events to all connected clients)
//      - handles GET /health (liveness probe)
//      - delegates everything else to Socket.io's engine.io handler
//        (covers /?EIO=4&transport=polling handshakes and WebSocket upgrades).
const socketIoListeners = httpServer.listeners('request').slice()
httpServer.removeAllListeners('request')

httpServer.on('request', (req, res) => {
  // --- POST /emit : internal broadcast endpoint used by Next.js API routes ---
  if (req.method === 'POST' && req.url === '/emit') {
    let body = ''
    req.on('data', (chunk) => {
      body += chunk
    })
    req.on('end', () => {
      try {
        const parsed = JSON.parse(body || '{}')
        const { event, data } = parsed
        if (event && typeof event === 'string') {
          io.emit(event, data)
          console.log(`[emit] ${event}`, data)
        } else {
          console.warn('[emit] missing/invalid "event" field in payload', parsed)
        }
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ ok: true }))
      } catch (e) {
        console.error('[emit] invalid JSON', e)
        res.writeHead(400, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: 'Invalid JSON' }))
      }
    })
    req.on('error', (e) => {
      console.error('[emit] request stream error', e)
      res.writeHead(500, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: 'Request error' }))
    })
    return
  }

  // --- GET /health : simple liveness probe ---
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ ok: true, service: 'tope-tour-realtime', port: PORT }))
    return
  }

  // --- Everything else: delegate to Socket.io's engine.io handler ---
  // This handles polling handshakes (/?EIO=4&transport=polling) and any other
  // engine.io URL. For unrelated paths, engine.io responds with its standard
  // 400 "Transport unknown" — which is acceptable for an internal service.
  for (const listener of socketIoListeners) {
    listener.call(httpServer, req, res)
  }
})

io.on('connection', (socket) => {
  console.log(`[socket] connected: ${socket.id}`)
  socket.on('disconnect', (reason) => {
    console.log(`[socket] disconnected: ${socket.id} (${reason})`)
  })
  socket.on('error', (err) => {
    console.error(`[socket] error (${socket.id}):`, err)
  })
})

httpServer.listen(PORT, () => {
  console.log(`[realtime] Socket.io server running on port ${PORT}`)
})

// Graceful shutdown
const shutdown = (signal: string) => {
  console.log(`[realtime] ${signal} received, shutting down...`)
  io.close(() => {
    httpServer.close(() => {
      console.log('[realtime] server closed')
      process.exit(0)
    })
  })
}
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
