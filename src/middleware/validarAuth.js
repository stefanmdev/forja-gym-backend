import { body } from "express-validator";
import resultadoValidacion from "./resultadoValidacion.js";
import { PLANES } from "../models/usuario.js";

// Letras (incluidas las acentuadas y la ñ) y espacios
const regexNombre = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]+$/;
// De 8 a 64 caracteres, con al menos una letra y un número
const regexPassword = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;

// Reglas de los datos personales del usuario. Las usan el registro y la
// administración de usuarios, para que los dos validen exactamente lo mismo.
export const reglasDatosUsuario = [
  body("nombre")
    .isString()
    .withMessage("El nombre es obligatorio")
    .bail()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage("El nombre debe tener entre 2 y 50 caracteres")
    .bail()
    .matches(regexNombre)
    .withMessage("El nombre solo puede contener letras y espacios"),
  body("apellido")
    .isString()
    .withMessage("El apellido es obligatorio")
    .bail()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage("El apellido debe tener entre 2 y 50 caracteres")
    .bail()
    .matches(regexNombre)
    .withMessage("El apellido solo puede contener letras y espacios"),
  body("email")
    .isString()
    .withMessage("El email es obligatorio")
    .bail()
    .trim()
    .isEmail()
    .withMessage("El email no tiene un formato válido")
    .bail()
    .isLength({ max: 100 })
    .withMessage("El email no puede superar los 100 caracteres")
    .toLowerCase(),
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
    .custom((valor) => {
      // Se cuentan solo los dígitos, sin los espacios
      const cantidadDigitos = valor.replaceAll(" ", "").length;
      if (cantidadDigitos < 8 || cantidadDigitos > 15) {
        throw new Error("El teléfono debe tener entre 8 y 15 dígitos");
      }
      return true;
    }),
  // isString() rechaza un array como ["full"], que isIn() aceptaría elemento por elemento
  body("plan").isString().withMessage("El plan es obligatorio").bail().notEmpty().withMessage("El plan es obligatorio").bail().isIn(PLANES).withMessage("El plan seleccionado no es válido"),
];

// Contraseña nueva (registro y alta desde la administración).
// No se recorta: los espacios forman parte de ella. hide() evita que el valor
// enviado aparezca en la respuesta de los errores de validación, como en el login.
export const reglaPasswordNueva = body("password")
  .hide()
  .isString()
  .withMessage("La contraseña es obligatoria")
  .bail()
  .matches(regexPassword)
  .withMessage("La contraseña debe tener entre 8 y 64 caracteres, con al menos una letra y un número");

export const validacionRegistro = [...reglasDatosUsuario, reglaPasswordNueva, resultadoValidacion];

export const validacionVerificar = [
  body("email").isString().withMessage("El email es obligatorio").bail().trim().isEmail().withMessage("El email no tiene un formato válido").toLowerCase(),
  // El código llega como texto, igual que se guarda en la base
  body("codigo")
    .isString()
    .withMessage("El código es obligatorio")
    .bail()
    .trim()
    .matches(/^\d{6}$/)
    .withMessage("El código debe tener 6 dígitos"),
  resultadoValidacion,
];

export const validacionReenviar = [
  body("email").isString().withMessage("El email es obligatorio").bail().trim().isEmail().withMessage("El email no tiene un formato válido").toLowerCase(),
  resultadoValidacion,
];

export const validacionLogin = [
  body("email").isString().withMessage("El email es obligatorio").bail().trim().isEmail().withMessage("El email no tiene un formato válido").toLowerCase(),
  // La contraseña solo se compara con la guardada: no se recorta ni se le aplica
  // la regla del registro. hide() evita que aparezca en los errores de validación.
  body("password")
    .hide()
    .isString()
    .withMessage("La contraseña es obligatoria")
    .bail()
    .notEmpty()
    .withMessage("La contraseña es obligatoria")
    .bail()
    .isLength({ max: 64 })
    .withMessage("La contraseña no puede superar los 64 caracteres"),
  resultadoValidacion,
];
