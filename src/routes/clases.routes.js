import { Router } from "express";
import {
  obtenerClases,
  obtenerClasePorId,
  crearClase,
  actualizarClase,
  eliminarClase,
  reservarClase,
  cancelarReserva,
} from "../controllers/clases.controller.js";

const router = Router();

// Rutas públicas
router.get("/", obtenerClases);
router.get("/:id", obtenerClasePorId);

// Rutas de administración (CRUD)
router.post("/", crearClase);
router.put("/:id", actualizarClase);
router.delete("/:id", eliminarClase);

// Rutas de reservas de usuarios
router.post("/:id/reservar", reservarClase);
router.post("/:id/cancelar", cancelarReserva);

export default router;