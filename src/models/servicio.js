import mongoose, { Schema } from "mongoose";

const servicioSchema = new Schema(
  {
    nombre: {
      type: String,
      required: [true, "El nombre del servicio es obligatorio"],
      trim: true,
      minlength: [3, "El nombre debe tener al menos 3 caracteres"],
      maxlength: [60, "El nombre no puede superar los 60 caracteres"],
      unique: true,
    },
    descripcion: {
      type: String,
      required: [true, "La descripción del servicio es obligatoria"],
      trim: true,
      minlength: [10, "La descripción debe tener al menos 10 caracteres"],
      maxlength: [500, "La descripción no puede superar los 500 caracteres"],
    },
    // URL de Cloudinary; si queda vacía, el frontend muestra el placeholder por defecto
    imagen: {
      type: String,
      required: false,
      default: "",
      trim: true,
    },
    visibleEnHome: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_documento, servicio) => {
        delete servicio.__v;
        return servicio;
      },
    },
  }
);

const Servicio = mongoose.model("Servicio", servicioSchema);
export default Servicio;
