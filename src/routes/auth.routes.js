import { Router } from "express";
import { cerrarSesion, iniciarSesion, obtenerPerfil, reenviarCodigo, registrarUsuario, verificarCorreo } from "../controllers/auth.controllers.js";
import { validacionLogin, validacionReenviar, validacionRegistro, validacionVerificar } from "../middleware/validarAuth.js";
import { autenticador } from "../middleware/autenticador.js";

const router = Router();

router.route("/registro").post(validacionRegistro, registrarUsuario);
router.route("/verificar").post(validacionVerificar, verificarCorreo);
router.route("/reenviar-codigo").post(validacionReenviar, reenviarCodigo);
router.route("/login").post(validacionLogin, iniciarSesion);
// Ruta pública: sin autenticador, para poder cerrar también una sesión vencida o inválida
router.route("/logout").post(cerrarSesion);
// Ruta privada: necesita una sesión válida
router.route("/perfil").get(autenticador, obtenerPerfil);

export default router;
