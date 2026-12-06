import { Router } from "express";
import {
  obtenerClases,
  obtenerClasePorId,
  crearClase,
  actualizarClase,
  eliminarClase,
} from "../controllers/clases.controller.js";

const router = Router();

// Rutas públicas
router.get("/", obtenerClases);
router.get("/:id", obtenerClasePorId);

// Rutas de administración (CRUD)
router.post("/", crearClase);
router.put("/:id", actualizarClase);
router.delete("/:id", eliminarClase);

export default router;