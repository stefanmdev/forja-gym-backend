import { Router } from "express";
import { crearConsultaPlan } from "../controllers/consultasPlanes.controllers.js";
import { validacionConsultaPlan } from "../middleware/validarContacto.js";

const router = Router();

// http://localhost:3000/api/consultas-planes
// Ruta pública: se puede consultar por un plan sin iniciar sesión.
router.route("/").post(validacionConsultaPlan, crearConsultaPlan);

export default router;
