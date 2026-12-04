import multer from "multer";

// Tamaño máximo permitido para la imagen: 2MB
const LIMITE_TAMANO = 2 * 1024 * 1024;

// Formatos de imagen aceptados (el mimetype que envía el navegador)
const TIPOS_PERMITIDOS = ["image/jpeg", "image/png", "image/webp"];

// Configuración de Multer en memoria para luego subir el buffer a Cloudinary
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: LIMITE_TAMANO,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!TIPOS_PERMITIDOS.includes(file.mimetype)) {
      const error = new Error(
        "Formato no permitido. Solo se aceptan imágenes jpg, png y webp"
      );
      error.status = 400;
      return cb(error);
    }
    cb(null, true);
  },
});

// Middleware que procesa un único archivo bajo el campo "imagen"
export const subirImagen = upload.single("imagen");

// Middleware de errores propio de Multer
export const manejarErroresMulter = (err, _req, res, next) => {
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({
      mensaje: "La imagen supera el tamaño máximo permitido de 2MB",
    });
  }

  if (err.code === "LIMIT_UNEXPECTED_FILE") {
    return res.status(400).json({
      mensaje: "El campo de la imagen debe llamarse 'imagen'",
    });
  }

  if (err.status === 400) {
    return res.status(400).json({ mensaje: err.message });
  }

  next(err);
};
