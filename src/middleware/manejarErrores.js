// Rutas inexistentes de la API: responde 404 con el mismo formato { mensaje }
// que el resto de los endpoints (sin esto, Express devuelve una página HTML).
export const rutaNoEncontrada = (req, res) => {
  res.status(404).json({ mensaje: "La ruta solicitada no existe" });
};

// Último manejador de errores: Express lo reconoce por sus cuatro parámetros.
// Atiende lo que no resolvió ningún controlador, por ejemplo un JSON mal formado,
// y responde sin mostrar detalles internos (en desarrollo, Express enviaría el stack en HTML).
export const manejarErrores = (error, req, res, _next) => {
  // Errores de la solicitud detectados por Express: JSON mal formado (400) o body demasiado grande (413)
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ mensaje: "La solicitud no tiene un formato válido" });
  }
  console.error(error);
  res.status(500).json({ mensaje: "Ocurrió un error inesperado en el servidor" });
};
