import { Router } from "express";
import {
  borrarServicio,
  crearServicio,
  editarServicio,
  listarServicios,
  servicioBuscado,
} from "../controllers/servicios.controllers.js";
import { reglasServicio, validarID } from "../middleware/validarServicio.js";

const router = Router();

router
  .route("/")
  .post(reglasServicio, crearServicio)
  .get(listarServicios);

router
  .route("/:id")
  .get(validarID, servicioBuscado)
  .delete(validarID, borrarServicio)
  .put([...validarID, ...reglasServicio], editarServicio);

export default router;
