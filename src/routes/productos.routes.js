import { Router } from "express";
import { crearProducto, editarProducto, eliminarProducto, listarProductos, obtenerProductoPorId } from "../controllers/productos.controllers.js";
import { reglasProducto, validarID } from "../middleware/validarProducto.js";
import { autenticador, esAdmin } from "../middleware/autenticador.js";

const router = Router();

// GET es público. POST, PUT y DELETE son del administrador:
// primero se comprueba la sesión y el rol, y después los datos.
router
  .route("/")
  .post([autenticador, esAdmin, ...reglasProducto], crearProducto)
  .get(listarProductos);

router
  .route("/:id")
  .get(validarID, obtenerProductoPorId)
  .delete([autenticador, esAdmin, ...validarID], eliminarProducto)
  .put([autenticador, esAdmin, ...validarID, ...reglasProducto], editarProducto);

export default router;
