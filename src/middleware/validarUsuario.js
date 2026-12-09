import { body, param } from "express-validator";
import resultadoValidacion from "./resultadoValidacion.js";
import { ROLES } from "../models/usuario.js";
import { reglaPasswordNueva, reglasDatosUsuario } from "./validarAuth.js";

// Rol que asigna el administrador
// isString() rechaza un array como ["admin"], que isIn() aceptaría elemento por elemento
const reglaRol = body("rol").isString().withMessage("El rol es obligatorio").bail().isIn(ROLES).withMessage("El rol seleccionado no es válido");

// Fecha hasta la que el plan está pagado (AAAA-MM-DD). Es opcional:
// vacía o null significa que el plan no está pagado.
const reglaPlanVigenteHasta = body("planVigenteHasta")
  .optional({ values: "falsy" })
  .isDate({ format: "YYYY-MM-DD", strictMode: true })
  .withMessage("La fecha de vigencia del plan debe tener el formato AAAA-MM-DD");

// Alta desde la administración: los mismos datos del registro, más el rol
export const validacionCrearUsuario = [...reglasDatosUsuario, reglaPasswordNueva, reglaRol, reglaPlanVigenteHasta, resultadoValidacion];

// Edición: los mismos datos, sin contraseña. Si el body trae "password", se ignora.
export const validacionEditarUsuario = [...reglasDatosUsuario, reglaRol, reglaPlanVigenteHasta, resultadoValidacion];

export const validarID = [param("id").isMongoId().withMessage("El ID enviado no tiene el formato esperado"), resultadoValidacion];
