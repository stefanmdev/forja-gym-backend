import { Router } from "express";
import { borrarServicio, crearServicio, editarServicio, listarServicios, servicioBuscado } from "../controllers/servicios.controllers.js";
import { reglasServicio, validarID } from "../middleware/validarServicio.js";
import { autenticador, esAdmin } from "../middleware/autenticador.js";
import { subirImagen, manejarErroresMulter } from "../middleware/multer.js";

const router = Router();

// GET es público. POST, PUT y DELETE son del administrador:
// primero se comprueba la sesión y el rol, luego Multer procesa la imagen y el FormData,
// se capturan errores de Multer y después se validan los campos del body.
router
  .route("/")
  .post(
    [autenticador, esAdmin, subirImagen, manejarErroresMulter, ...reglasServicio],
    crearServicio,
  )
  .get(listarServicios);

router
  .route("/:id")
  .get(validarID, servicioBuscado)
  .delete([autenticador, esAdmin, ...validarID], borrarServicio)
  .put(
    [
      autenticador,
      esAdmin,
      ...validarID,
      subirImagen,
      manejarErroresMulter,
      ...reglasServicio,
    ],
    editarServicio,
  );

export default router;
