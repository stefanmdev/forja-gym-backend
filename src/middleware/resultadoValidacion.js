import { validationResult } from "express-validator";

// Cierra cada array de validaciones: si alguna regla falló, responde 400 con la lista
// de errores de express-validator y la solicitud no llega al controlador.
const resultadoValidacion = (req, res, next) => {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    return res.status(400).json(errores.array());
  }
  next();
};

export default resultadoValidacion;
