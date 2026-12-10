# FORJA GYM · Backend

API REST de **FORJA GYM**, un sistema web para un gimnasio con registro de usuarios, reserva de clases, tienda con carrito y pagos con Mercado Pago. Es el Proyecto Final del Módulo 03 de RollingCode School, desarrollado por el Grupo 1.

|                              |                                                            |
| ---------------------------- | ---------------------------------------------------------- |
| **Frontend**                 | https://forja-gym-rc.netlify.app                           |
| **API**                      | https://forja-gym-backend.onrender.com/api                 |
| **Documentación (Postman)**  | https://documenter.getpostman.com/view/29495394/2sBYPy1BHm |
| **Repositorio del frontend** | https://github.com/stefanmdev/forja-gym-frontend           |

## Funcionalidades

- **Autenticación:** registro con verificación del correo (código de 6 dígitos que vence a los 15 minutos y se puede reenviar), inicio y cierre de sesión, y perfil. La sesión es un JWT de 1 hora guardado en una cookie `httpOnly`.
- **Roles:** `usuario` y `admin`. Las rutas de administración comprueban la sesión y el rol.
- **Servicios, productos y clases:** CRUD para administradores. Las imágenes se suben a Cloudinary.
- **Catálogo público:** productos activos con búsqueda, filtro por categoría, destacados, orden por precio y paginación.
- **Reservas:** el usuario reserva y cancela clases, y consulta sus reservas. Se respeta el cupo de cada clase. El administrador ve los inscriptos.
- **Carrito:** se guarda en MongoDB y funciona sin iniciar sesión. Al iniciar sesión, el carrito de invitado se une al del usuario.
- **Pedidos y pagos:** el pedido se arma con el carrito guardado, recalculando precios y validando el stock. El pago se hace con Mercado Pago (Orders API). El webhook valida la firma y, cuando el pago se aprueba, descuenta el stock y envía el correo de confirmación.
- **Administración de usuarios:** listado con búsqueda, filtro por plan y paginación; alta, edición y baja.
- **Contacto y consultas sobre planes:** se guardan en la base y se responden por correo.

## Tecnologías

- Node.js (ES Modules) y Express 5
- MongoDB Atlas con Mongoose
- express-validator, bcryptjs, jsonwebtoken y cookie-parser
- Multer y Cloudinary
- Mercado Pago SDK
- Nodemailer
- cors y morgan

## Requisitos

- Node.js 22.22 o superior
- pnpm 12
- Una base de MongoDB, y cuentas de Cloudinary, Mercado Pago (credenciales de prueba) y un servidor SMTP (en desarrollo, Mailtrap)

## Instalación y ejecución

```bash
git clone https://github.com/stefanmdev/forja-gym-backend.git
cd forja-gym-backend
pnpm install
cp .env.example .env   # completar los valores
pnpm dev
```

| Script       | Qué hace                                                           |
| ------------ | ------------------------------------------------------------------ |
| `pnpm dev`   | Inicia el servidor leyendo `.env` y lo reinicia al guardar cambios |
| `pnpm start` | Inicia el servidor en producción (las variables las da el hosting) |

Con el servidor en marcha, `http://localhost:3000/api` responde `{ "mensaje": "API de FORJA GYM funcionando" }`.

## Variables de entorno

Los nombres y su explicación están en `.env.example`. El archivo `.env` nunca se sube al repositorio.

| Variable                                                               | Uso                                                                |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `PORT`                                                                 | Puerto local (en Render lo asigna la plataforma)                   |
| `MONGO_URI`                                                            | Cadena de conexión a la base `forja_gym`                           |
| `CORS_ORIGINS`                                                         | Orígenes permitidos, separados por coma                            |
| `CLIENT_URL`                                                           | URL del frontend, para las páginas de retorno del pago             |
| `NODE_ENV`                                                             | `development` o `production` (en producción la cookie es `secure`) |
| `JWT_SECRET`                                                           | Clave para firmar los JWT, distinta en cada entorno                |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Subida de imágenes                                                 |
| `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`                                 | Mercado Pago y validación del webhook                              |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`       | Envío de correos                                                   |
| `EMAIL_GYM`                                                            | Opcional: casilla del gimnasio que recibe los avisos               |

## Endpoints

Todas las rutas empiezan con `/api`. El detalle de cada solicitud está en la [documentación de Postman](https://documenter.getpostman.com/view/29495394/2sBYPy1BHm).

| Recurso                           | Ruta                                  | Acceso                                                  |
| --------------------------------- | ------------------------------------- | ------------------------------------------------------- |
| Autenticación                     | `/auth`                               | Público (perfil con sesión)                             |
| Catálogo                          | `/catalogo`                           | Público                                                 |
| Servicios, productos y clases     | `/servicios`, `/productos`, `/clases` | Lectura pública; escritura del administrador            |
| Carrito                           | `/carrito`                            | Público (invitado o usuario)                            |
| Reservas                          | `/reservas`                           | Con sesión                                              |
| Pedidos                           | `/pedidos`                            | Con sesión (el webhook valida la firma de Mercado Pago) |
| Usuarios                          | `/usuarios`                           | Administrador                                           |
| Contacto y consultas sobre planes | `/contacto`, `/consultas-planes`      | Público                                                 |

## Estructura

```text
forja-gym-backend/
├── index.js            # Punto de entrada: monta /api y el manejo de errores
└── src/
    ├── config/         # Cloudinary, Mercado Pago y correo
    ├── controllers/    # Lógica de cada endpoint
    ├── database/       # Conexión con MongoDB
    ├── middleware/     # Sesión, roles, validaciones, Multer y errores
    ├── models/         # Modelos de Mongoose
    ├── routes/         # Rutas de la API
    ├── server/         # Configuración de Express
    └── utils/          # Correos, cookies y funciones auxiliares
```

## Despliegue

La API está en **Render**, con `pnpm start` y las variables de entorno cargadas en el panel. El frontend, en Netlify, reenvía `/api/*` a Render, así la cookie de sesión es del mismo sitio. La URL del webhook de Mercado Pago es `<URL del backend>/api/pedidos/webhook`.

## Integrantes

Grupo 1 · RollingCode School

- Stefan Dios (Scrum Master)
- Samuel Gallardo
- Agustín Beltrán
- Naza Villafañez
- Flor Molina
