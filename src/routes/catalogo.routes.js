import { Router } from "express";
import {
  listarCatalogo,
  obtenerProductoCatalogoPorId,
} from "../controllers/catalogo.controllers.js";
import { validarID } from "../middleware/validarProducto.js";

const router = Router();

// GET /api/catalogo
router.get("/", listarCatalogo);

// GET /api/catalogo/:id
router.get("/:id", validarID, obtenerProductoCatalogoPorId);

export default router;
