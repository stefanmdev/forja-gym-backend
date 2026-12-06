import { Router } from "express";
import { registrarUsuario, verificarCorreo } from "../controllers/auth.controllers.js";
import { validacionRegistro, validacionVerificar } from "../middleware/validarAuth.js";

const router = Router();

router.route("/registro").post(validacionRegistro, registrarUsuario);
router.route("/verificar").post(validacionVerificar, verificarCorreo);

export default router;
