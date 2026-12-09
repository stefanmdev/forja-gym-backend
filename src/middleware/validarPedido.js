import { param } from "express-validator";
import resultadoValidacion from "./resultadoValidacion.js";

// GET /api/pedidos/:id
export const validarID = [param("id").isMongoId().withMessage("El ID enviado no tiene el formato esperado"), resultadoValidacion];
