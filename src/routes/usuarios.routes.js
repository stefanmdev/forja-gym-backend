import { Router } from "express";
import { crearUsuario, editarUsuario, eliminarUsuario, listarUsuarios, obtenerUsuario } from "../controllers/usuarios.controllers.js";
import { validacionCrearUsuario, validacionEditarUsuario, validarID } from "../middleware/validarUsuario.js";
import { autenticador, esAdmin } from "../middleware/autenticador.js";

const router = Router();

// Todas las rutas de la administración de usuarios son del administrador:
// primero se comprueba la sesión y después el rol.
router.use(autenticador, esAdmin);

// http://localhost:3000/api/usuarios
router.route("/").get(listarUsuarios).post(validacionCrearUsuario, crearUsuario);

// http://localhost:3000/api/usuarios/:id
router
  .route("/:id")
  .get(validarID, obtenerUsuario)
  .put([...validarID, ...validacionEditarUsuario], editarUsuario)
  .delete(validarID, eliminarUsuario);

export default router;
