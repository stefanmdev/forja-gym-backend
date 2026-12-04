import multer from "multer";

const TAMANIO_MAXIMO_BYTES = 2 * 1024 * 1024; // 2MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: TAMANIO_MAXIMO_BYTES,
  },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("El archivo debe ser una imagen"));
    }
    cb(null, true);
  },
});

const subirImagen = (req, res, next) => {
  upload.single("imagen")(req, res, (error) => {
    if (!error) {
      return next();
    }

    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      return res
        .status(400)
        .json({ mensaje: "La imagen no puede superar los 2MB" });
    }

    return res
      .status(400)
      .json({ mensaje: error.message || "Error al procesar la imagen" });
  });
};

export default subirImagen;
