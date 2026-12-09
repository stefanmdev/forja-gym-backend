import mongoose, { Schema } from "mongoose";

// Asuntos del formulario de contacto. Se exportan para validarlos.
export const ASUNTOS_CONTACTO = ["Consulta general", "Planes", "Clases", "Tienda", "Otro"];

// Mensaje enviado desde el formulario de contacto (/contacto).
// Queda guardado en la base aunque falle el envío del correo.
const contactoSchema = new Schema(
  {
    nombreCompleto: {
      type: String,
      required: true,
      trim: true,
      minLength: 3,
      maxLength: 80,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxLength: 100,
    },
    // Opcional: "" si no se completó
    telefono: {
      type: String,
      trim: true,
      default: "",
    },
    asunto: {
      type: String,
      enum: ASUNTOS_CONTACTO,
      required: true,
    },
    mensaje: {
      type: String,
      required: true,
      trim: true,
      minLength: 20,
      maxLength: 500,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_documento, contacto) => {
        delete contacto.__v;
        return contacto;
      },
    },
  },
);

const Contacto = mongoose.model("Contacto", contactoSchema);
export default Contacto;
