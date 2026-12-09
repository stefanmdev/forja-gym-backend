import { Router } from "express";
import { enviarMensajeContacto } from "../controllers/contacto.controllers.js";
import { validacionContacto } from "../middleware/validarContacto.js";

const router = Router();

// http://localhost:3000/api/contacto
// Ruta pública: el formulario de contacto se puede enviar sin iniciar sesión.
router.route("/").post(validacionContacto, enviarMensajeContacto);

export default router;
