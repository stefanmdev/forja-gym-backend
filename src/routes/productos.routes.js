import { Router } from "express";
import {
  crearProducto,
  editarProducto,
  eliminarProducto,
  listarProductos,
  obtenerProductoPorId,
} from "../controllers/productos.controllers.js";
import { reglasProducto, validarID } from "../middleware/validarProducto.js";

const router = Router();

router
  .route("/")
  .post(reglasProducto, crearProducto)
  .get(listarProductos);

router
  .route("/:id")
  .get(validarID, obtenerProductoPorId)
  .delete(validarID, eliminarProducto)
  .put([...validarID, ...reglasProducto], editarProducto);

export default router;
