import { body, param } from "express-validator";
import resultadoValidacion from "./resultadoValidacion.js";

// POST /api/carrito { producto, cantidad? }. El precio nunca se recibe: sale de la base.
export const validarAgregar = [
  body("producto").isString().withMessage("El producto es obligatorio").bail().isMongoId().withMessage("El producto enviado no es válido"),
  body("cantidad")
    .optional()
    .not()
    .isArray()
    .withMessage("La cantidad no puede ser un array")
    .bail()
    .isInt({ min: 1, max: 99 })
    .withMessage("La cantidad debe ser un número entero entre 1 y 99")
    .toInt(),
  resultadoValidacion,
];

// Rutas con el producto en la URL, por ejemplo PATCH /api/carrito/:productoId/restar
export const validarProductoId = [param("productoId").isMongoId().withMessage("El producto enviado no es válido"), resultadoValidacion];
