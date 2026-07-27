import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { pool } from '../lib/db.js'

const router = Router()

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {}
  if (!email || !password) {
    return res.status(400).json({ error: 'Correo y contraseña son requeridos.' })
  }

  try {
    const [filas] = await pool.query(
      'SELECT id, email, password_hash FROM admins WHERE email = ? LIMIT 1',
      [email]
    )
    const admin = filas[0]
    if (!admin) {
      return res.status(401).json({ error: 'Correo o contraseña incorrectos.' })
    }

    const coincide = await bcrypt.compare(password, admin.password_hash)
    if (!coincide) {
      return res.status(401).json({ error: 'Correo o contraseña incorrectos.' })
    }

    const token = jwt.sign(
      { id: admin.id, email: admin.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    )

    res.json({ token, email: admin.email })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Error del servidor al iniciar sesión.' })
  }
})

export default router
