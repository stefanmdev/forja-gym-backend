import cloudinary from "../config/cloudinary.js";

const cloudinaryConfigurado = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

// Helper que recibe el buffer de una imagen (req.file.buffer) y la sube a Cloudinary
// mediante upload_stream, que acepta un stream en lugar de una ruta de archivo.
// Devuelve una Promesa que resuelve con el resultado del upload (incluye secure_url y public_id).
const subirImagenACloudinary = (buffer) => {
  if (!cloudinaryConfigurado()) {
    const error = new Error("Cloudinary no está configurado en el servidor");
    error.statusCode = 500;
    return Promise.reject(error);
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "forja-gym/servicios",
        resource_type: "image",
      },
      (error, resultado) => {
        if (error) {
          return reject(error);
        }
        resolve(resultado);
      }
    );

    stream.end(buffer);
  });
};

export const eliminarImagenDeCloudinary = async (publicId) => {
  if (!publicId || !cloudinaryConfigurado()) {
    return;
  }

  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error("Error al eliminar la imagen en Cloudinary:", error);
  }
};

export default subirImagenACloudinary;
