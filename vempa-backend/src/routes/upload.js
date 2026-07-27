import { Router } from 'express'
import multer from 'multer'
import { requiereAdmin } from '../middleware/auth.js'
import { subirImagen } from '../lib/cloudinary.js'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB máximo
})

const router = Router()

router.post('/admin/upload', requiereAdmin, upload.single('imagen'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No se recibió ningún archivo.' })
  }
  try {
    const resultado = await subirImagen(req.file.buffer)
    res.json({ url: resultado.secure_url })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'No se pudo subir la imagen a Cloudinary.' })
  }
})

export default router
