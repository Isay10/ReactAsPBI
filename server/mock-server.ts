// Servidor SSE local para la demo (sin dependencias). Ejecutar: npm run mock-server
// Emite los mismos eventos que emitiría el backend real de la plataforma, generados por el simulador.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { createPacer, createSimulator } from '../src/live/simulator.ts'
import type { HelloMessage, LiveEvent } from '../src/live/protocol.ts'

const PORT = Number(process.env.PORT ?? 8787)
const RING_SIZE = 1000
const TICK_MS = 100
const PING_MS = 15_000

/** Identifica esta ejecución: si el servidor se reinicia, los clientes lo detectan y reinician sus datos. */
const epoch = String(Date.now())
const sim = createSimulator()
let rate = 1
const ring: LiveEvent[] = []
const clients = new Set<ServerResponse>()

const write = (res: ServerResponse, e: LiveEvent) => res.write(`id: ${e.id}\ndata: ${JSON.stringify(e)}\n\n`)

// Un único simulador compartido por todos los clientes
const ticksDue = createPacer(() => rate, TICK_MS)
setInterval(() => {
  const n = ticksDue()
  for (let i = 0; i < n; i++) {
    for (const e of sim.tick(Date.now())) {
      ring.push(e)
      if (ring.length > RING_SIZE) ring.shift()
      for (const c of clients) write(c, e)
    }
  }
}, TICK_MS)

// Comentario SSE periódico para que proxies y balanceadores no corten conexiones inactivas
setInterval(() => {
  for (const c of clients) c.write(': ping\n\n')
}, PING_MS)

function stream(req: IncomingMessage, res: ServerResponse, url: URL) {
  res.writeHead(200, {
    'content-type': 'text/event-stream; charset=utf-8',
    'cache-control': 'no-cache, no-transform',
    connection: 'keep-alive',
  })
  res.write('retry: 2000\n\n')
  const hello: HelloMessage = { epoch }
  res.write(`event: hello\ndata: ${JSON.stringify(hello)}\n\n`)

  // Reanudación: header estándar Last-Event-ID o parámetro (para reconexiones manuales).
  const lastId = Number(req.headers['last-event-id'] ?? url.searchParams.get('lastEventId') ?? 0)
  const clientEpoch = url.searchParams.get('epoch')
  let from: number
  if (clientEpoch && clientEpoch !== epoch) from = 0 // el servidor se reinició: el cliente necesita todo
  else if (lastId) from = lastId // reanudación normal
  else if (url.searchParams.has('replay')) from = 0 // primera conexión: lo que haya en el buffer
  else from = Infinity // solo eventos nuevos
  let replayed = 0
  for (const e of ring) if (e.id > from) { write(res, e); replayed++ }

  clients.add(res)
  console.log(`+ cliente (${clients.size} conectados) · reenviados ${replayed} eventos`)
  req.on('close', () => {
    clients.delete(res)
    console.log(`- cliente (${clients.size} conectados)`)
  })
}

function setRate(req: IncomingMessage, res: ServerResponse) {
  let body = ''
  req.on('data', (chunk) => (body += chunk))
  req.on('end', () => {
    try {
      const value = Number(JSON.parse(body).rate)
      if (!Number.isFinite(value) || value <= 0) throw new Error('rate inválido')
      rate = Math.min(500, value)
      console.log(`ritmo: ${rate} eventos/s`)
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ rate }))
    } catch {
      res.writeHead(400, { 'content-type': 'application/json' }).end(JSON.stringify({ error: 'Se espera {"rate": número > 0}' }))
    }
  })
}

createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`)
  if (req.method === 'GET' && url.pathname === '/api/stream') return stream(req, res, url)
  if (req.method === 'POST' && url.pathname === '/api/rate') return setRate(req, res)
  if (req.method === 'GET' && url.pathname === '/api/health') {
    return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ epoch, rate, clients: clients.size, lastId: ring.at(-1)?.id ?? 0 }))
  }
  res.writeHead(404).end()
}).listen(PORT, () => {
  console.log(`Servidor SSE de demo en http://localhost:${PORT}/api/stream (ritmo ${rate} eventos/s)`)
})
