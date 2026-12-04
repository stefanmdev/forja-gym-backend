import { v2 as cloudinary } from "cloudinary";

export const cloudinaryConfigurado = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

const configurarCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
};

export const subirImagenCloudinary = (buffer, carpeta = "forja-gym/servicios") => {
  configurarCloudinary();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: carpeta,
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

export const eliminarImagenCloudinary = async (publicId) => {
  if (!publicId || !cloudinaryConfigurado()) {
    return;
  }

  try {
    configurarCloudinary();
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error("Error al eliminar la imagen en Cloudinary:", error);
  }
};
