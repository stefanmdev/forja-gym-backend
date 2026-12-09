import mongoose, { Schema } from "mongoose";
import { PLANES } from "./usuario.js";

// Planes por los que se puede consultar: todos menos "sin-plan"
export const PLANES_CONSULTA = PLANES.filter((plan) => plan !== "sin-plan");

// Consulta enviada desde la página de un plan (/planes/:slug).
// Queda guardada en la base aunque falle el envío del correo.
const consultaPlanSchema = new Schema(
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
    telefono: {
      type: String,
      required: true,
      trim: true,
    },
    plan: {
      type: String,
      enum: PLANES_CONSULTA,
      required: true,
    },
    // Opcional: "" si no escribió nada
    mensaje: {
      type: String,
      trim: true,
      maxLength: 500,
      default: "",
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_documento, consulta) => {
        delete consulta.__v;
        return consulta;
      },
    },
  },
);

const ConsultaPlan = mongoose.model("ConsultaPlan", consultaPlanSchema);
export default ConsultaPlan;
