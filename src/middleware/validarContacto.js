import { body } from "express-validator";
import resultadoValidacion from "./resultadoValidacion.js";
import { ASUNTOS_CONTACTO } from "../models/contacto.js";
import { PLANES_CONSULTA } from "../models/consultaPlan.js";

// Validaciones de los formularios públicos: contacto (/contacto) y consulta
// de un plan (/planes/:slug). Son las mismas reglas que valida el frontend.

// Letras (incluidas las acentuadas y la ñ) y espacios, como en el registro
const regexNombre = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]+$/;

// El teléfono debe tener entre 8 y 15 dígitos, sin contar los espacios
const comprobarDigitos = (valor) => {
  const cantidadDigitos = valor.replaceAll(" ", "").length;
  if (cantidadDigitos < 8 || cantidadDigitos > 15) {
    throw new Error("El teléfono debe tener entre 8 y 15 dígitos");
  }
  return true;
};

const reglaNombreCompleto = body("nombreCompleto")
  .isString()
  .withMessage("El nombre es obligatorio")
  .bail()
  .trim()
  .isLength({ min: 3, max: 80 })
  .withMessage("El nombre debe tener entre 3 y 80 caracteres")
  .bail()
  .matches(regexNombre)
  .withMessage("El nombre solo puede contener letras y espacios");

const reglaEmail = body("email")
  .isString()
  .withMessage("El email es obligatorio")
  .bail()
  .trim()
  .isEmail()
  .withMessage("El email no tiene un formato válido")
  .bail()
  .isLength({ max: 100 })
  .withMessage("El email no puede superar los 100 caracteres")
  .toLowerCase();

export const validacionContacto = [
  reglaNombreCompleto,
  reglaEmail,
  // Opcional: solo se valida si se completó
  body("telefono")
    .optional({ values: "falsy" })
    .isString()
    .withMessage("El teléfono no es válido")
    .bail()
    .trim()
    .matches(/^[\d ]+$/)
    .withMessage("El teléfono solo puede contener números y espacios")
    .bail()
    .custom(comprobarDigitos),
  // isString() rechaza un array como ["Planes"], que isIn() aceptaría elemento por elemento
  body("asunto").isString().withMessage("Elegí un asunto válido").bail().isIn(ASUNTOS_CONTACTO).withMessage("Elegí un asunto válido"),
  body("mensaje").isString().withMessage("El mensaje es obligatorio").bail().trim().isLength({ min: 20, max: 500 }).withMessage("El mensaje debe tener entre 20 y 500 caracteres"),
  resultadoValidacion,
];

export const validacionConsultaPlan = [
  reglaNombreCompleto,
  reglaEmail,
  // Obligatorio: el gimnasio lo usa para contactar a la persona interesada
  body("telefono")
    .isString()
    .withMessage("El teléfono es obligatorio")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("El teléfono es obligatorio")
    .bail()
    .matches(/^[\d ]+$/)
    .withMessage("El teléfono solo puede contener números y espacios")
    .bail()
    .custom(comprobarDigitos),
  body("plan").isString().withMessage("Elegí un plan válido").bail().isIn(PLANES_CONSULTA).withMessage("Elegí un plan válido"),
  // Opcional: hasta 500 caracteres
  body("mensaje").optional({ values: "falsy" }).isString().withMessage("El mensaje no es válido").bail().trim().isLength({ max: 500 }).withMessage("El mensaje no puede superar los 500 caracteres"),
  resultadoValidacion,
];
