import { Router } from "express";
import { registrarUsuario } from "../controllers/auth.controllers.js";
import { validacionRegistro } from "../middleware/validarAuth.js";

const router = Router();

router.route("/registro").post(validacionRegistro, registrarUsuario);

export default router;
