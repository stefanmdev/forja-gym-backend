import { Router } from "express";
import { cancelarReserva, listarMisReservas, reservarClase } from "../controllers/reservas.controllers.js";
import { validarID } from "../middleware/validarClase.js";
import { autenticador } from "../middleware/autenticador.js";

const router = Router();

// http://localhost:3000/api/reservas
// Todas las rutas necesitan sesión: primero se comprueba la sesión
// y después el ID de la clase.
router.route("/").get(autenticador, listarMisReservas);

router
  .route("/:id")
  .post([autenticador, ...validarID], reservarClase)
  .delete([autenticador, ...validarID], cancelarReserva);

export default router;
