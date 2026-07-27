import jwt from 'jsonwebtoken'

export function requiereAdmin(req, res, next) {
  const encabezado = req.headers.authorization || ''
  const token = encabezado.startsWith('Bearer ') ? encabezado.slice(7) : null

  if (!token) {
    return res.status(401).json({ error: 'Falta el token de autenticación.' })
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    req.admin = payload
    next()
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado.' })
  }
}
