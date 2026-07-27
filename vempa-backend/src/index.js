import express from 'express'
import cors from 'cors'
import 'dotenv/config'
import authRoutes from './routes/auth.js'
import productosRoutes from './routes/productos.js'
import uploadRoutes from './routes/upload.js'

const app = express()

const origenesPermitidos = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

app.use(cors({
  origin: origenesPermitidos.length > 0 ? origenesPermitidos : true,
}))
app.use(express.json())

app.get('/', (_req, res) => res.json({ ok: true, servicio: 'vempa-backend' }))
app.get('/api/health', (_req, res) => res.json({ ok: true }))

app.use('/api/auth', authRoutes)
app.use('/api', productosRoutes)
app.use('/api', uploadRoutes)

app.use((_req, res) => res.status(404).json({ error: 'Ruta no encontrada.' }))

const puerto = process.env.PORT || 3000
app.listen(puerto, () => {
  console.log(`vempa-backend escuchando en el puerto ${puerto}`)
})
