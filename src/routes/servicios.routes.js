import { Router } from "express";
import {
  borrarServicio,
  crearServicio,
  editarServicio,
  listarServicios,
  obtenerServicioPorId,
} from "../controllers/servicios.controllers.js";
import subirImagen from "../middleware/subirImagen.js";
import {
  validacionIdServicio,
  validacionServicio,
} from "../middleware/validacionServicio.js";

const router = Router();

// TODO: Cuando se integre el login con JWT, proteger POST, PUT y DELETE con verificarJWT y esAdmin.
router
  .route("/")
  .get(listarServicios)
  .post(subirImagen, validacionServicio, crearServicio);

router
  .route("/:id")
  .get(validacionIdServicio, obtenerServicioPorId)
  .put(validacionIdServicio, subirImagen, validacionServicio, editarServicio)
  .delete(validacionIdServicio, borrarServicio);

export default router;
