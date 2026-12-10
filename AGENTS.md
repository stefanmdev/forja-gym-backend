# AGENTS.md · forja-gym-backend

API REST de FORJA GYM con Node.js, Express 5 y Mongoose 9 (MongoDB Atlas, base `forja_gym`). Proyecto académico: el código tiene que ser simple y fácil de explicar.

## Comandos

```bash
pnpm install --frozen-lockfile   # instalar sin modificar pnpm-lock.yaml
pnpm dev                         # servidor local en http://localhost:3000 (lee .env)
pnpm start                       # producción (Render)
```

No hay tests automatizados. Para verificar un cambio:

- el servidor arranca sin errores y `GET /api` responde 200;
- se prueban en Postman el caso exitoso, los errores de validación (400), sin sesión (401), sin permisos (403) e inexistente (404);
- se revisa en MongoDB lo que quedó guardado.

## Arquitectura

- `index.js` monta las rutas en `/api` y, al final, `rutaNoEncontrada` y `manejarErrores`.
- `src/routes/`: un archivo por recurso, registrado en `index.routes.js`. Se usa `router.route()`.
- `src/middleware/`: `autenticador` (deja el usuario en `req.usuario`), `esAdmin`, `usuarioOpcional` (carrito) y las validaciones `validar*.js`.
- `src/controllers/`: un archivo por recurso, con un `try/catch` por función.
- `src/models/`: modelos de Mongoose.
- `src/config/`: Cloudinary, Mercado Pago y el único `transporter` de correo (`enviarCorreo()`).
- `src/utils/`: cada correo concreto (`correo*.js`), las opciones de la cookie y funciones auxiliares.

## Convenciones

- ES Modules, con la extensión `.js` en los imports.
- Nombres de variables, funciones, archivos y mensajes en español.
- Validaciones con express-validator: arrays que terminan en `resultadoValidacion`. Los errores de validación responden 400 con el array de express-validator; el resto, `{ mensaje }`.
- Códigos HTTP: 201 al crear, 401 sin sesión, 403 sin permisos, 404 inexistente, 409 por conflicto (cupo, stock o datos relacionados).
- Mongoose 9: los hooks `pre` son `async` y no reciben `next()`.
- Las operaciones que modifican varias colecciones usan `mongoose.connection.transaction`.
- Ningún `GET` modifica datos.
- Sin `console.log` de depuración. Solo se registran el arranque, la conexión a la base y los errores (`console.error`), sin datos sensibles.
- No agregar dependencias, abstracciones ni patrones si se puede resolver de forma más simple.

## Seguridad

- Nunca leer, mostrar, registrar ni commitear `.env`, credenciales, tokens, contraseñas ni códigos de verificación. `.env.example` solo lleva nombres y valores de ejemplo.
- La sesión es un JWT de 1 hora en la cookie `httpOnly`, `sameSite: "lax"` y `secure` en producción. El token nunca va en el body.
- El rol nunca se acepta desde el body público: el registro siempre crea `usuario`.
- La contraseña se guarda con bcrypt y `select: false`, y no aparece en ninguna respuesta. La edición de usuarios nunca acepta `password`.
- Los precios y el stock se leen siempre de `Producto`, nunca del body.
- El webhook de Mercado Pago valida la firma y consulta el estado real de la orden antes de aprobar un pedido.
- Las rutas de administración llevan `[autenticador, esAdmin, ...]`.
