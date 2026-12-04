import mongoose, { Schema } from "mongoose";

export const IMAGEN_POR_DEFECTO =
  "https://images.pexels.com/photos/1552242/pexels-photo-1552242.jpeg?auto=compress&cs=tinysrgb&w=800";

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
    imagen: {
      type: String,
      trim: true,
      default: IMAGEN_POR_DEFECTO,
    },
    imagenPublicId: {
      type: String,
      default: null,
    },
    visibleEnHome: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (documento, servicio) => {
        delete servicio.imagenPublicId;
        delete servicio.__v;
        return servicio;
      },
    },
  }
);

const Servicio = mongoose.model("Servicio", servicioSchema);
export default Servicio;
