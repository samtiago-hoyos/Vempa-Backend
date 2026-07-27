# VEMPA — Backend (Node.js + Express + MySQL)

API REST para el catálogo VEMPA: productos, variantes (color/talla/stock), login del admin y subida de imágenes.

## Stack (100% gratis, sin tarjeta)

- **Servidor**: Node.js + Express → **Render** (Web Service free)
- **Base de datos**: MySQL → **Filess.io** (free tier permanente)
- **Imágenes**: **Cloudinary** (free tier permanente: 25 créditos/mes ≈ 25GB storage+bandwidth)
- **Autenticación admin**: JWT propio (sin costo, no depende de terceros)

---

## 1. Crear la base de datos MySQL gratis en Filess.io

1. Entra a https://www.filess.io y crea una cuenta gratis (no pide tarjeta).
2. **Create Database** → elige **MySQL**, dale un nombre (ej. `vempadb`).
3. Filess te da: **Host**, **Port**, **Database name**, **Username**, **Password**. Guárdalos.

⚠️ **Límite del free tier de Filess.io**: espacio de almacenamiento reducido (revisa el límite exacto en tu dashboard al crear la DB, varía según su plan gratuito vigente) y límite de conexiones simultáneas. Para un catálogo de este tamaño (decenas/cientos de productos) sobra.

## 2. Crear las tablas

Conéctate con cualquier cliente MySQL (DBeaver, TablePlus, MySQL Workbench — todos gratis) usando los datos de Filess.io, o revisa si Filess.io ofrece un editor SQL en su propio dashboard.

Ejecuta el contenido de `sql/schema.sql` (incluido en este proyecto). Crea las tablas `admins`, `productos` y `variantes`.

## 3. Crear cuenta gratis en Cloudinary (imágenes)

1. Entra a https://cloudinary.com/users/register/free y crea una cuenta gratis.
2. En el **Dashboard**, copia: **Cloud name**, **API Key**, **API Secret**.

⚠️ **Límite del free tier de Cloudinary**: 25 créditos mensuales (aprox. 25GB combinados entre almacenamiento, ancho de banda y transformaciones). Para fotos de producto comprimidas (~150-300KB c/u), esto alcanza para miles de vistas al mes sin problema.

## 4. Configurar el proyecto localmente

```bash
cp .env.example .env
```

Completa `.env` con:
- Tus credenciales de Filess.io (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`)
- Tus credenciales de Cloudinary (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`)
- Un `JWT_SECRET` (cadena aleatoria larga, puedes generarla en https://generate-secret.vercel.app/32)
- `FRONTEND_URL` (mientras desarrollas local: `http://localhost:5173`)

Instala dependencias y crea tu usuario admin:

```bash
npm install
npm run crear-admin -- tu-correo@ejemplo.com tuContraseñaSegura
```

Esto inserta tu usuario en la tabla `admins` con la contraseña ya encriptada (bcrypt) — nunca se guarda en texto plano.

Levanta el servidor:

```bash
npm run dev
```

Corre en http://localhost:3000. Prueba: http://localhost:3000/api/health debe responder `{"ok":true}`.

## 5. Conectar el frontend

En el proyecto `vempa-app` (frontend), en su `.env`:

```
VITE_API_URL=http://localhost:3000
```

Con ambos corriendo (`npm run dev` en cada carpeta), el catálogo en http://localhost:5173 ya debería cargar productos desde tu backend, y `/admin/login` debería dejarte entrar con el usuario que creaste.

## 6. Desplegar el backend gratis en Render

1. Sube esta carpeta (`vempa-backend`) a un repositorio de GitHub (puede ser el mismo repo del frontend, en una subcarpeta, o uno aparte — más simple si es aparte).
2. Entra a https://render.com, crea cuenta gratis con GitHub (sin tarjeta).
3. **New** → **Web Service** → conecta tu repo.
4. Configuración:
   - **Root Directory**: `vempa-backend` (si está en el mismo repo que el frontend) o vacío si es su propio repo.
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: Free
5. En **Environment**, agrega las mismas variables de tu `.env` (DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, CLOUDINARY_*, JWT_SECRET, FRONTEND_URL — esta última con la URL real de tu frontend en Vercel).
6. **Create Web Service**. Render te da una URL pública, ej. `https://vempa-backend.onrender.com`.
7. Corre el comando de crear-admin apuntando a la base ya en producción (puedes correrlo local, ya que tu `.env` local ya apunta a Filess.io, que es la misma base que usará Render).

⚠️ **Limitación importante de Render free**: el servicio **se "duerme" tras 15 minutos sin tráfico**, y la primera petición después de dormido tarda ~30-50 segundos en responder mientras despierta. Para una tienda con visitas esporádicas esto es aceptable (el cliente ve una carga un poco lenta la primera vez); si te molesta, existen servicios gratuitos tipo "ping" (ej. cron-job.org, gratis) que hacen una petición cada 10 minutos para mantenerlo despierto — te lo puedo configurar si quieres.

## 7. Actualizar el frontend en Vercel

En las variables de entorno de tu proyecto en Vercel, actualiza:
```
VITE_API_URL=https://vempa-backend.onrender.com
```
Y vuelve a desplegar (o espera al próximo `git push`).

---

## Endpoints de la API

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| POST | `/api/auth/login` | No | `{ email, password }` → `{ token }` |
| GET | `/api/productos` | No | Catálogo público (solo activos) |
| GET | `/api/admin/productos` | Sí | Todos los productos (incluye inactivos) |
| POST | `/api/admin/productos` | Sí | Crear producto + variantes |
| PUT | `/api/admin/productos/:id` | Sí | Editar producto + variantes |
| DELETE | `/api/admin/productos/:id` | Sí | Eliminar producto |
| POST | `/api/admin/upload` | Sí | Subir imagen (`multipart/form-data`, campo `imagen`) → `{ url }` |

Auth: header `Authorization: Bearer <token>` obtenido en el login.

## Estructura

```
src/
├── index.js              # Servidor Express, monta rutas y CORS
├── lib/
│   ├── db.js             # Pool de conexión MySQL (Filess.io)
│   └── cloudinary.js     # Subida de imágenes
├── middleware/auth.js    # Verifica el JWT en rutas protegidas
├── routes/
│   ├── auth.js           # POST /api/auth/login
│   ├── productos.js      # CRUD de productos + variantes
│   └── upload.js         # POST /api/admin/upload
└── scripts/crear-admin.js
sql/schema.sql            # Tablas: admins, productos, variantes
```
