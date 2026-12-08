import { Router } from "express";
import { agregarAlCarrito, eliminarDelCarrito, obtenerCarrito, restarDelCarrito, vaciarCarrito } from "../controllers/carrito.controllers.js";
import { validarAgregar, validarProductoId } from "../middleware/validarCarrito.js";
import { usuarioOpcional } from "../middleware/autenticador.js";

const router = Router();

// El carrito funciona con sesión o como invitado: primero se identifica
// al usuario (si tiene sesión) y después se validan los datos.
router
  .route("/")
  .get(usuarioOpcional, obtenerCarrito)
  .post([usuarioOpcional, ...validarAgregar], agregarAlCarrito)
  .delete(usuarioOpcional, vaciarCarrito);

router.route("/:productoId").delete([usuarioOpcional, ...validarProductoId], eliminarDelCarrito);

router.route("/:productoId/restar").patch([usuarioOpcional, ...validarProductoId], restarDelCarrito);

export default router;
