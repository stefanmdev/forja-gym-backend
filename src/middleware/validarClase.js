import { body, param } from "express-validator";
import resultadoValidacion from "./resultadoValidacion.js";
import Servicio from "../models/servicio.js";
import { claseYaEmpezo } from "../utils/fechaClase.js";

export const reglasClase = [
  body("servicio")
    .isString()
    .withMessage("El servicio de la clase es obligatorio")
    .bail()
    .isMongoId()
    .withMessage("Elegí un servicio válido")
    .bail()
    .custom(async (idServicio) => {
      const servicioExistente = await Servicio.exists({ _id: idServicio });
      if (!servicioExistente) {
        throw new Error("El servicio elegido no existe");
      }
      return true;
    }),
  body("profesor")
    .isString()
    .withMessage("El profesor de la clase es obligatorio")
    .bail()
    .trim()
    .isLength({ min: 3, max: 60 })
    .withMessage("El nombre del profesor debe tener entre 3 y 60 caracteres"),
  body("fecha")
    .isString()
    .withMessage("La fecha de la clase es obligatoria")
    .bail()
    .isDate({ format: "YYYY-MM-DD", strictMode: true })
    .withMessage("La fecha debe ser válida y tener el formato AAAA-MM-DD"),
  body("horario")
    .isString()
    .withMessage("El horario de la clase es obligatorio")
    .bail()
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage("El horario debe tener el formato HH:mm")
    .bail()
    .custom((horario, { req }) => {
      if (claseYaEmpezo(req.body.fecha, horario)) {
        throw new Error("La clase tiene que ser en una fecha y un horario futuros");
      }
      return true;
    }),
  body("cupoMaximo")
    .not()
    .isArray()
    .withMessage("El cupo máximo debe ser un número entero entre 1 y 100")
    .bail()
    .isInt({ min: 1, max: 100 })
    .withMessage("El cupo máximo debe ser un número entero entre 1 y 100")
    .toInt(),
  resultadoValidacion,
];

export const validarID = [
  param("id")
    .isMongoId()
    .withMessage("El ID enviado no tiene el formato esperado"),
  resultadoValidacion,
];
