import { Router } from "express";
import { reenviarCodigo, registrarUsuario, verificarCorreo } from "../controllers/auth.controllers.js";
import { validacionReenviar, validacionRegistro, validacionVerificar } from "../middleware/validarAuth.js";

const router = Router();

router.route("/registro").post(validacionRegistro, registrarUsuario);
router.route("/verificar").post(validacionVerificar, verificarCorreo);
router.route("/reenviar-codigo").post(validacionReenviar, reenviarCodigo);

export default router;
