import { body, param } from "express-validator";
import resultadoValidacion from "./resultadoValidacion.js";

export const reglasServicio = [
  body("nombre")
    .isString()
    .withMessage("El nombre del servicio es obligatorio")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("El nombre del servicio es obligatorio")
    .bail()
    .isLength({ min: 3, max: 60 })
    .withMessage("El nombre debe tener entre 3 y 60 caracteres"),
  body("descripcion")
    .isString()
    .withMessage("La descripción del servicio es obligatoria")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("La descripción del servicio es obligatoria")
    .bail()
    .isLength({ min: 10, max: 500 })
    .withMessage("La descripción debe tener entre 10 y 500 caracteres"),
  // La imagen llega opcionalmente como archivo en req.file (Multer) y se sube a Cloudinary
  body("visibleEnHome")
    .optional()
    .not()
    .isArray()
    .withMessage("El campo visibleEnHome debe ser booleano (true o false)")
    .bail()
    .isBoolean()
    .withMessage("El campo visibleEnHome debe ser booleano (true o false)")
    .toBoolean(),
  resultadoValidacion,
];

export const validarID = [param("id").isMongoId().withMessage("El ID enviado no tiene el formato esperado"), resultadoValidacion];
