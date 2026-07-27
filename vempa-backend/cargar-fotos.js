// cargar-fotos.js
// Sube todas las fotos de una carpeta como productos nuevos en VEMPA.
// Requiere Node.js 18+ (usa fetch, FormData y Blob nativos).
//
// USO:
//   1. Coloca este archivo dentro de la carpeta vempa-backend/vempa-backend
//   2. Ajusta la configuración de abajo (CONFIG)
//   3. Asegúrate de que el backend esté corriendo (npm run dev, puerto 3000)
//   4. Corre:  node cargar-fotos.js

import { readdirSync, readFileSync } from 'fs'
import { extname, join } from 'path'

// ====================== CONFIGURACIÓN ======================
const CONFIG = {
API_URL: 'http://127.0.0.1:3000',
  ADMIN_EMAIL: 'Vempasport@gmail.com',
  ADMIN_PASSWORD: 'ValentinayJuanpablo1723',
  // Carpeta donde descomprimiste vempa-fotos-jpg.zip (ajusta esta ruta):
  FOTOS_DIR: 'C:\\Users\\ASUS\\Documents\\vempa-fotos-jpg',
  // Categoría por defecto para todas (la puedes cambiar luego en el panel admin):
  CATEGORIA_DEFECTO: 'tops',
  // Precio placeholder (ajústalo luego producto por producto):
  PRECIO_DEFECTO: 50000,
}
// =============================================================

async function login() {
  const res = await fetch(`${CONFIG.API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: CONFIG.ADMIN_EMAIL, password: CONFIG.ADMIN_PASSWORD }),
  })
  if (!res.ok) throw new Error(`Login falló: ${res.status} ${await res.text()}`)
  const data = await res.json()
  return data.token
}

async function subirImagen(token, filePath) {
  const buffer = readFileSync(filePath)
  const blob = new Blob([buffer])
  const form = new FormData()
  form.append('imagen', blob, filePath.split(/[\\/]/).pop())

  const res = await fetch(`${CONFIG.API_URL}/api/admin/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })
  if (!res.ok) throw new Error(`Subida de imagen falló: ${res.status} ${await res.text()}`)
  const data = await res.json()
  return data.url
}

async function crearProducto(token, { nombre, imagen_url }) {
  const res = await fetch(`${CONFIG.API_URL}/api/admin/productos`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      nombre,
      descripcion: '',
      precio: CONFIG.PRECIO_DEFECTO,
      categoria: CONFIG.CATEGORIA_DEFECTO,
      imagen_url,
      activo: true,
      variantes: [{ color: 'Único', talla: null, stock: 1 }],
    }),
  })
  if (!res.ok) throw new Error(`Crear producto falló: ${res.status} ${await res.text()}`)
  return res.json()
}

async function main() {
  console.log('Iniciando sesión como admin...')
  const token = await login()
  console.log('Sesión iniciada correctamente.\n')

  const archivos = readdirSync(CONFIG.FOTOS_DIR).filter((f) =>
    ['.jpg', '.jpeg', '.png'].includes(extname(f).toLowerCase())
  )

  console.log(`Se encontraron ${archivos.length} fotos en ${CONFIG.FOTOS_DIR}\n`)

  let contador = 0
  for (const archivo of archivos) {
    contador++
    const rutaCompleta = join(CONFIG.FOTOS_DIR, archivo)
    const nombreProducto = `Prenda ${contador}`

    try {
      process.stdout.write(`[${contador}/${archivos.length}] Subiendo ${archivo}... `)
      const imagen_url = await subirImagen(token, rutaCompleta)
      const producto = await crearProducto(token, { nombre: nombreProducto, imagen_url })
      console.log(`OK (id ${producto.id}) -> "${nombreProducto}"`)
    } catch (err) {
      console.log(`ERROR: ${err.message}`)
    }
  }

  console.log('\nListo. Entra al panel admin (http://localhost:5173/admin) para editar cada producto:')
  console.log('nombre real, categoría, precio y variantes (color/talla/stock).')
}

main().catch((err) => {
  console.error('Error general:', err.message)
})