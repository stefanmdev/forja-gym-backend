import { Router } from "express";
import { agregarAlCarrito, obtenerCarrito } from "../controllers/carrito.controllers.js";
import { validarAgregar } from "../middleware/validarCarrito.js";
import { usuarioOpcional } from "../middleware/autenticador.js";

const router = Router();

// El carrito funciona con sesión o como invitado: primero se identifica
// al usuario (si tiene sesión) y después se validan los datos.
router
  .route("/")
  .get(usuarioOpcional, obtenerCarrito)
  .post([usuarioOpcional, ...validarAgregar], agregarAlCarrito);

export default router;
