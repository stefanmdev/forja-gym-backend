import { body, param } from "express-validator";
import resultadoValidacion from "./resultadoValidacion.js";
import { CATEGORIAS_PRODUCTO } from "../models/producto.js";

export const reglasProducto = [
  body("nombre")
    .isString()
    .withMessage("El nombre del producto es obligatorio")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("El nombre del producto es obligatorio")
    .bail()
    .isLength({ min: 2, max: 80 })
    .withMessage("El nombre debe tener entre 2 y 80 caracteres"),
  body("descripcion")
    .isString()
    .withMessage("La descripción del producto es obligatoria")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("La descripción del producto es obligatoria")
    .bail()
    .isLength({ min: 10, max: 500 })
    .withMessage("La descripción debe tener entre 10 y 500 caracteres"),
  body("precio")
    .notEmpty()
    .withMessage("El precio del producto es obligatorio")
    .bail()
    .not()
    .isArray()
    .withMessage("El campo no puede ser un array")
    .bail()
    .isFloat({ gt: 0, max: 10000000 })
    .withMessage("El precio debe ser mayor a 0 y menor o igual a 10000000")
    .toFloat(),
  body("stock")
    .optional()
    .not()
    .isArray()
    .withMessage("El campo no puede ser un array")
    .bail()
    .isInt({ min: 0 })
    .withMessage("El stock debe ser un número entero mayor o igual a 0")
    .toInt(),
  body("categoria")
    .isString()
    .withMessage("La categoría del producto es obligatoria")
    .bail()
    .trim()
    .isIn(CATEGORIAS_PRODUCTO)
    .withMessage("La categoría debe ser Suplementos, Equipamiento o Accesorios"),
  body("imagen")
    .isString()
    .withMessage("La imagen del producto es obligatoria")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("La imagen del producto es obligatoria")
    .bail()
    .isURL({ protocols: ["https"], require_protocol: true })
    .withMessage("La imagen debe ser una URL válida"),
  body("destacado")
    .optional()
    .not()
    .isArray()
    .withMessage("El campo no puede ser un array")
    .bail()
    .isBoolean()
    .withMessage("El campo destacado debe ser booleano (true o false)")
    .toBoolean(),
  body("activo")
    .optional()
    .not()
    .isArray()
    .withMessage("El campo no puede ser un array")
    .bail()
    .isBoolean()
    .withMessage("El campo activo debe ser booleano (true o false)")
    .toBoolean(),
  resultadoValidacion,
];

export const validarID = [
  param("id")
    .isMongoId()
    .withMessage("El ID enviado no tiene el formato esperado"),
  resultadoValidacion,
];
