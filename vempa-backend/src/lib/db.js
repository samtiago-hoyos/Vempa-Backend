import mysql from 'mysql2/promise'
import 'dotenv/config'

// Filess.io (y la mayoría de hosts MySQL gratuitos) requieren SSL.
// rejectUnauthorized: false porque los free tiers suelen usar certificados
// que Node no valida por defecto contra una CA conocida.
export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 5,
  ssl: { rejectUnauthorized: false },
})

export async function probarConexion() {
  const conn = await pool.getConnection()
  await conn.ping()
  conn.release()
}
