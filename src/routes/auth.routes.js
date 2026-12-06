import { Router } from "express";
import { iniciarSesion, reenviarCodigo, registrarUsuario, verificarCorreo } from "../controllers/auth.controllers.js";
import { validacionLogin, validacionReenviar, validacionRegistro, validacionVerificar } from "../middleware/validarAuth.js";

const router = Router();

router.route("/registro").post(validacionRegistro, registrarUsuario);
router.route("/verificar").post(validacionVerificar, verificarCorreo);
router.route("/reenviar-codigo").post(validacionReenviar, reenviarCodigo);
router.route("/login").post(validacionLogin, iniciarSesion);

export default router;
