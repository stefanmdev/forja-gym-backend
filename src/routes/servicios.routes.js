import { Router } from "express";
import { borrarServicio, crearServicio, editarServicio, listarServicios, servicioBuscado } from "../controllers/servicios.controllers.js";
import { reglasServicio, validarID } from "../middleware/validarServicio.js";
import { autenticador, esAdmin } from "../middleware/autenticador.js";

const router = Router();

// GET es público. POST, PUT y DELETE son del administrador:
// primero se comprueba la sesión y el rol, y después los datos.
router
  .route("/")
  .post([autenticador, esAdmin, ...reglasServicio], crearServicio)
  .get(listarServicios);

router
  .route("/:id")
  .get(validarID, servicioBuscado)
  .delete([autenticador, esAdmin, ...validarID], borrarServicio)
  .put([autenticador, esAdmin, ...validarID, ...reglasServicio], editarServicio);

export default router;
