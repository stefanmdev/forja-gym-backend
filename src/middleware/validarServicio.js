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
  body("imagen")
    .isString()
    .withMessage("La imagen del servicio es obligatoria")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("La imagen del servicio es obligatoria")
    .bail()
    .isURL({ protocols: ["https"], require_protocol: true })
    .withMessage("La imagen debe ser una URL válida"),
  body("visibleEnHome")
    .optional()
    .isBoolean()
    .withMessage("El campo visibleEnHome debe ser booleano (true o false)")
    .toBoolean(),
  resultadoValidacion,
];

export const validarID = [
  param("id")
    .isMongoId()
    .withMessage("El ID enviado no tiene el formato esperado"),
  resultadoValidacion,
];
