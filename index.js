import Server from "./src/server/config.js";
import router from "./src/routes/index.routes.js";
import { manejarErrores, rutaNoEncontrada } from "./src/middleware/manejarErrores.js";

// Crear el servidor
const server = new Server();

// Montar las rutas de la API: http://localhost:3000/api
server.app.use("/api", router);

// Después de las rutas: respuesta JSON para las rutas inexistentes de la API
// y para los errores que no manejó ningún controlador
server.app.use("/api", rutaNoEncontrada);
server.app.use(manejarErrores);

// Escuchar el puerto
server.listen();
