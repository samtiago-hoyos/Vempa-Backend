import { Router } from 'express'
import { pool } from '../lib/db.js'
import { requiereAdmin } from '../middleware/auth.js'

const router = Router()

async function obtenerProductosConVariantes(soloActivos) {
  const [productos] = await pool.query(
    soloActivos
      ? 'SELECT * FROM productos WHERE activo = 1 ORDER BY created_at DESC'
      : 'SELECT * FROM productos ORDER BY created_at DESC'
  )
  if (productos.length === 0) return []

  const ids = productos.map((p) => p.id)
  const [variantes] = await pool.query(
    `SELECT * FROM variantes WHERE producto_id IN (${ids.map(() => '?').join(',')})`,
    ids
  )
  const [imagenes] = await pool.query(
    `SELECT * FROM producto_imagenes WHERE producto_id IN (${ids.map(() => '?').join(',')}) ORDER BY orden ASC, id ASC`,
    ids
  )

  return productos.map((p) => ({
    ...p,
    variantes: variantes.filter((v) => v.producto_id === p.id),
    imagenes: imagenes.filter((img) => img.producto_id === p.id).map((img) => img.url),
  }))
}

// ---------- Público: catálogo ----------
router.get('/productos', async (_req, res) => {
  try {
    const productos = await obtenerProductosConVariantes(true)
    res.json(productos)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'No se pudo cargar el catálogo.' })
  }
})

// ---------- Admin: ver todos (incluye inactivos) ----------
router.get('/admin/productos', requiereAdmin, async (_req, res) => {
  try {
    const productos = await obtenerProductosConVariantes(false)
    res.json(productos)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'No se pudo cargar los productos.' })
  }
})

// ---------- Admin: crear producto ----------
router.post('/admin/productos', requiereAdmin, async (req, res) => {
  const { nombre, descripcion, precio, categoria, imagen_url, activo, variantes, imagenes } = req.body || {}
  if (!nombre || precio === undefined || !categoria) {
    return res.status(400).json({ error: 'Nombre, precio y categoría son requeridos.' })
  }

  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    const [resultado] = await conn.query(
      'INSERT INTO productos (nombre, descripcion, precio, categoria, imagen_url, activo) VALUES (?, ?, ?, ?, ?, ?)',
      [nombre, descripcion ?? null, precio, categoria, imagen_url ?? null, activo ?? true]
    )
    const productoId = resultado.insertId

    for (const v of variantes || []) {
      if (!v.color) continue
      await conn.query(
        'INSERT INTO variantes (producto_id, color, talla, stock) VALUES (?, ?, ?, ?)',
        [productoId, v.color, v.talla || null, Number(v.stock) || 0]
      )
    }

    let orden = 0
    for (const url of imagenes || []) {
      if (!url) continue
      await conn.query(
        'INSERT INTO producto_imagenes (producto_id, url, orden) VALUES (?, ?, ?)',
        [productoId, url, orden++]
      )
    }

    await conn.commit()
    res.status(201).json({ id: productoId })
  } catch (err) {
    await conn.rollback()
    console.error(err)
    res.status(500).json({ error: 'No se pudo crear el producto.' })
  } finally {
    conn.release()
  }
})

// ---------- Admin: editar producto ----------
router.put('/admin/productos/:id', requiereAdmin, async (req, res) => {
  const { id } = req.params
  const { nombre, descripcion, precio, categoria, imagen_url, activo, variantes, imagenes } = req.body || {}

  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    await conn.query(
      `UPDATE productos SET nombre = ?, descripcion = ?, precio = ?, categoria = ?,
       imagen_url = ?, activo = ? WHERE id = ?`,
      [nombre, descripcion ?? null, precio, categoria, imagen_url ?? null, activo ?? true, id]
    )

    await conn.query('DELETE FROM variantes WHERE producto_id = ?', [id])
    for (const v of variantes || []) {
      if (!v.color) continue
      await conn.query(
        'INSERT INTO variantes (producto_id, color, talla, stock) VALUES (?, ?, ?, ?)',
        [id, v.color, v.talla || null, Number(v.stock) || 0]
      )
    }

    await conn.query('DELETE FROM producto_imagenes WHERE producto_id = ?', [id])
    let orden = 0
    for (const url of imagenes || []) {
      if (!url) continue
      await conn.query(
        'INSERT INTO producto_imagenes (producto_id, url, orden) VALUES (?, ?, ?)',
        [id, url, orden++]
      )
    }

    await conn.commit()
    res.json({ ok: true })
  } catch (err) {
    await conn.rollback()
    console.error(err)
    res.status(500).json({ error: 'No se pudo actualizar el producto.' })
  } finally {
    conn.release()
  }
})

// ---------- Admin: eliminar producto ----------
router.delete('/admin/productos/:id', requiereAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM productos WHERE id = ?', [req.params.id])
    res.json({ ok: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'No se pudo eliminar el producto.' })
  }
})

export default router