import multer from "multer";

// Imágenes de productos y servicios: una por solicitud, de hasta 2 MB, en JPG, PNG o WebP
const TAMANO_MAXIMO_BYTES = 2 * 1024 * 1024;
const TIPOS_PERMITIDOS = new Set(["image/jpeg", "image/png", "image/webp"]);

// memoryStorage: el archivo queda en memoria (req.file.buffer) y se envía directo a
// Cloudinary, sin guardar nada en el disco del servidor.
// files: 1 hace que Multer rechace la solicitud si llega más de un archivo.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: TAMANO_MAXIMO_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!TIPOS_PERMITIDOS.has(file.mimetype)) {
      const error = new Error("Formato de imagen no válido. Solo se permiten archivos JPG, PNG o WebP");
      error.codigo = "FORMATO_IMAGEN_INVALIDO";
      return cb(error);
    }

    cb(null, true);
  },
});

// Procesa el form-data y deja la imagen del campo "imagen" en req.file (si se envió)
export const subirImagen = upload.single("imagen");

// Traduce los errores de Multer a respuestas 400 con { mensaje }. Va justo después de
// subirImagen: Express lo reconoce como manejador de errores por sus cuatro parámetros.
export const manejarErroresMulter = (error, _req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ mensaje: "La imagen no puede superar los 2 MB" });
    }
    if (error.code === "LIMIT_FILE_COUNT") {
      return res.status(400).json({ mensaje: "Solo se permite subir una imagen a la vez" });
    }
    if (error.code === "LIMIT_UNEXPECTED_FILE") {
      return res.status(400).json({
        mensaje: "Solo se permite enviar una imagen bajo el campo 'imagen'",
      });
    }
    return res.status(400).json({ mensaje: `Error al procesar la imagen: ${error.message}` });
  }

  if (error?.codigo === "FORMATO_IMAGEN_INVALIDO") {
    return res.status(400).json({ mensaje: error.message });
  }

  next(error);
};
