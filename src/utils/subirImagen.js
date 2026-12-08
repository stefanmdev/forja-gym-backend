import cloudinary from "../config/cloudinary.js";

/**
 * Sube el buffer de una imagen a Cloudinary mediante upload_stream.
 * Devuelve una Promesa que resuelve con el objeto de respuesta (incluye secure_url).
 */
export const subirImagen = (buffer, carpeta = "forja-gym") => {
  return new Promise((resolve, reject) => {
    if (
      !process.env.CLOUDINARY_CLOUD_NAME ||
      !process.env.CLOUDINARY_API_KEY ||
      !process.env.CLOUDINARY_API_SECRET
    ) {
      return reject(
        new Error(
          "Cloudinary no está configurado: revisar CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET en el .env",
        ),
      );
    }

    if (!buffer) {
      return reject(new Error("No se recibió el archivo de imagen para subir"));
    }

    // Abre un stream hacia Cloudinary en la carpeta indicada y escribe el buffer en memoria
    const stream = cloudinary.uploader.upload_stream(
      { folder: carpeta, resource_type: "image" },
      (error, resultado) => {
        if (error) {
          return reject(error);
        }
        resolve(resultado);
      },
    );

    stream.end(buffer);
  });
};
