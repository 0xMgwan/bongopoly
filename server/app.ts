// The Express app — served by Vercel (api/index.ts) and by server/local.ts in dev.
import express, { NextFunction, Request, Response } from 'express'
import { ensureSchema } from './db.js'
import { ApiError, rooms } from './rooms.js'

const app = express()
app.disable('x-powered-by')
app.set('trust proxy', 1)
app.use((_req, _res, next) => { ensureSchema().then(() => next(), next) })
app.use(express.json({ limit: '40kb' }))
app.get('/api/health', (_req, res) => res.json({ ok: true }))
app.use('/api', rooms)

app.use((_req, res) => res.status(404).json({ error: 'Haipo', code: 'not_found' }))
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ApiError) return res.status(err.status).json({ error: err.message, code: err.code })
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON si sahihi' })
  console.error(err)
  res.status(500).json({ error: 'Hitilafu ya seva. Jaribu tena.' })
})

export default app
