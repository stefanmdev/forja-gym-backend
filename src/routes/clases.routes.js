import { Router } from "express";
import {
  obtenerClases,
  obtenerClasePorId,
  crearClase,
  actualizarClase,
  eliminarClase,
} from "../controllers/clases.controller.js";
import { reglasClase, validarID } from "../middleware/validarClase.js";

const router = Router();

// Rutas públicas
router.get("/", obtenerClases);
router.get("/:id", validarID, obtenerClasePorId);

// Rutas de administración (CRUD)
router.post("/", reglasClase, crearClase);
router.put("/:id", [...validarID, ...reglasClase], actualizarClase);
router.delete("/:id", validarID, eliminarClase);

export default router;
