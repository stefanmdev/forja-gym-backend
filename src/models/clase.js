import mongoose, { Schema } from "mongoose";

const claseSchema = new Schema(
  {
    servicio: {
      type: Schema.Types.ObjectId,
      ref: "Servicio",
      required: [true, "El servicio de la clase es obligatorio"],
    },
    profesor: {
      type: String,
      required: [true, "El profesor de la clase es obligatorio"],
      trim: true,
      minlength: [3, "El nombre del profesor debe tener al menos 3 caracteres"],
      maxlength: [60, "El nombre del profesor no puede superar los 60 caracteres"],
    },
    // Fecha y horario se guardan como texto con formato fijo ("2026-12-24" y "08:00"):
    // son los valores que envían <input type="date"> y <input type="time">,
    // se ordenan correctamente como texto y no dependen de la zona horaria.
    fecha: {
      type: String,
      required: [true, "La fecha de la clase es obligatoria"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "La fecha debe tener el formato AAAA-MM-DD"],
    },
    horario: {
      type: String,
      required: [true, "El horario de la clase es obligatorio"],
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, "El horario debe tener el formato HH:mm"],
    },
    cupoMaximo: {
      type: Number,
      required: [true, "El cupo máximo es obligatorio"],
      min: [1, "El cupo máximo debe ser al menos 1"],
      max: [100, "El cupo máximo no puede superar las 100 personas"],
      validate: {
        validator: Number.isInteger,
        message: "El cupo máximo debe ser un número entero",
      },
    },
    // Usuarios que reservaron la clase. Solo lo modifican las reservas y la
    // eliminación de usuarios; nunca llega desde el body.
    inscriptos: [
      {
        type: Schema.Types.ObjectId,
        ref: "Usuario",
      },
    ],
  },
  {
    timestamps: true,
    toJSON: {
      // Las respuestas muestran cuántos inscriptos hay, pero no quiénes son.
      transform: (_documento, clase) => {
        clase.cantidadInscriptos = clase.inscriptos.length;
        delete clase.inscriptos;
        delete clase.__v;
        return clase;
      },
    },
  },
);

const Clase = mongoose.model("Clase", claseSchema);
export default Clase;
