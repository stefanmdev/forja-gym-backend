import mongoose from "mongoose";

const claseSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: true,
      trim: true, // Ej: "Funcional", "Spinning", "Yoga", "HIIT", "Boxeo recreativo"
    },
    profesor: {
      type: String,
      required: true,
      trim: true, // Ej: "Prof. [Nombre Apellido]"
    },
    fecha: {
      type: String, // O Date, según prefieras manejarlo. Ej: "2026-11-24" o formato legible
      required: true,
    },
    horario: {
      type: String,
      required: true, // Ej: "08:00", "19:00"
    },
    cupoMaximo: {
      type: Number,
      required: true,
      default: 20,
    },
    inscriptos: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Usuario", // Se vinculará al modelo de usuarios que hace Stefan
      },
    ],
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Clase", claseSchema);