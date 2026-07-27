// Uso: node src/scripts/crear-admin.js correo@ejemplo.com miContraseña
import bcrypt from 'bcryptjs'
import { pool } from '../lib/db.js'

async function main() {
  const [, , email, password] = process.argv
  if (!email || !password) {
    console.error('Uso: node src/scripts/crear-admin.js correo@ejemplo.com miContraseña')
    process.exit(1)
  }

  const hash = await bcrypt.hash(password, 10)
  await pool.query(
    'INSERT INTO admins (email, password_hash) VALUES (?, ?) ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)',
    [email, hash]
  )
  console.log(`Listo. Admin creado/actualizado: ${email}`)
  process.exit(0)
}

main().catch((err) => {
  console.error('Error creando el admin:', err)
  process.exit(1)
})
