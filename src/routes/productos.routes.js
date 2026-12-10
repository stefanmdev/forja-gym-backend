import { Router } from "express";
import { crearProducto, editarProducto, eliminarProducto, listarProductos, obtenerProductoPorId } from "../controllers/productos.controllers.js";
import { reglasProducto, validarID } from "../middleware/validarProducto.js";
import { autenticador, esAdmin } from "../middleware/autenticador.js";
import { subirImagen, manejarErroresMulter } from "../middleware/multer.js";

const router = Router();

// GET es público. POST, PUT y DELETE son del administrador:
// primero se comprueba la sesión y el rol, luego Multer procesa la imagen y el FormData,
// se capturan errores de Multer y después se validan los campos del body.
router
  .route("/")
  .post(
    [autenticador, esAdmin, subirImagen, manejarErroresMulter, ...reglasProducto],
    crearProducto,
  )
  .get(listarProductos);

router
  .route("/:id")
  .get(validarID, obtenerProductoPorId)
  .delete([autenticador, esAdmin, ...validarID], eliminarProducto)
  .put(
    [
      autenticador,
      esAdmin,
      ...validarID,
      subirImagen,
      manejarErroresMulter,
      ...reglasProducto,
    ],
    editarProducto,
  );

export default router;
