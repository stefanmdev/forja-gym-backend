import { Router } from "express";
import { borrarClase, claseBuscada, crearClase, editarClase, listarClases, listarInscriptos } from "../controllers/clases.controllers.js";
import { reglasClase, validarID } from "../middleware/validarClase.js";
import { autenticador, esAdmin } from "../middleware/autenticador.js";

const router = Router();

// http://localhost:3000/api/clases
// GET es público. POST, PUT y DELETE son del administrador:
// primero se comprueba la sesión y el rol, y después los datos.
router
  .route("/")
  .get(listarClases)
  .post([autenticador, esAdmin, ...reglasClase], crearClase);

router
  .route("/:id")
  .get(validarID, claseBuscada)
  .put([autenticador, esAdmin, ...validarID, ...reglasClase], editarClase)
  .delete([autenticador, esAdmin, ...validarID], borrarClase);

// Solo el administrador puede ver quiénes reservaron una clase
router.route("/:id/inscriptos").get([autenticador, esAdmin, ...validarID], listarInscriptos);

export default router;
