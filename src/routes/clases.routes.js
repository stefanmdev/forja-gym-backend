import { Router } from "express";
import {
  borrarClase,
  claseBuscada,
  crearClase,
  editarClase,
  listarClases,
} from "../controllers/clases.controllers.js";
import { reglasClase, validarID } from "../middleware/validarClase.js";

const router = Router();

// http://localhost:3000/api/clases
// POST, PUT y DELETE son del administrador: se protegen en feat/proteccion-rutas.
router
  .route("/")
  .get(listarClases)
  .post(reglasClase, crearClase);

router
  .route("/:id")
  .get(validarID, claseBuscada)
  .put([...validarID, ...reglasClase], editarClase)
  .delete(validarID, borrarClase);

export default router;
