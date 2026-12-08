import multer from "multer";

const TAMANO_MAXIMO_BYTES = 2 * 1024 * 1024;
const TIPOS_PERMITIDOS = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: TAMANO_MAXIMO_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!TIPOS_PERMITIDOS.has(file.mimetype)) {
      const error = new Error(
        "Formato de imagen no válido. Solo se permiten archivos JPG, PNG o WebP",
      );
      error.codigo = "FORMATO_IMAGEN_INVALIDO";
      return cb(error);
    }

    cb(null, true);
  },
});

export const subirImagen = upload.single("imagen");

export const manejarErroresMulter = (error, _req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res
        .status(400)
        .json({ mensaje: "La imagen no puede superar los 2 MB" });
    }
    if (error.code === "LIMIT_FILE_COUNT") {
      return res
        .status(400)
        .json({ mensaje: "Solo se permite subir una imagen a la vez" });
    }
    if (error.code === "LIMIT_UNEXPECTED_FILE") {
      return res.status(400).json({
        mensaje: "Solo se permite enviar una imagen bajo el campo 'imagen'",
      });
    }
    return res
      .status(400)
      .json({ mensaje: `Error al procesar la imagen: ${error.message}` });
  }

  if (error?.codigo === "FORMATO_IMAGEN_INVALIDO") {
    return res.status(400).json({ mensaje: error.message });
  }

  next(error);
};
