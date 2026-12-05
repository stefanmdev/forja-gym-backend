import mongoose, { Schema } from "mongoose";
import bcrypt from "bcryptjs";

// Valores posibles del plan. Se exportan para reutilizarlos en las validaciones.
export const PLANES = ["sin-plan", "solo-musculacion", "solo-clases", "full"];

const usuarioSchema = new Schema(
  {
    nombre: {
      type: String,
      required: true,
      trim: true,
      minLength: 2,
      maxLength: 50,
    },
    apellido: {
      type: String,
      required: true,
      trim: true,
      minLength: 2,
      maxLength: 50,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxLength: 100,
    },
    telefono: {
      type: String,
      required: true,
      trim: true,
    },
    // Plan que eligió el usuario. Es informativo: NO significa que esté pagado.
    plan: {
      type: String,
      enum: PLANES,
      default: "sin-plan",
    },
    // Fecha hasta la que el plan está pagado. null = todavía no se pagó.
    // Un plan está activo solo si esta fecha es futura. Más adelante la
    // completará la confirmación de pago de Mercado Pago.
    planVigenteHasta: {
      type: Date,
      default: null,
    },
    // select: false evita que la contraseña aparezca en las consultas.
    // Cuando haga falta (login), se pide con .select("+password").
    password: {
      type: String,
      required: true,
      select: false,
    },
    rol: {
      type: String,
      enum: ["usuario", "admin"],
      default: "usuario",
    },
    // --- Verificación del correo ---
    // Indica si el usuario ya confirmó su email con el código.
    // Sin verificar, no puede iniciar sesión.
    verificado: {
      type: Boolean,
      default: false,
    },
    // Datos temporales del código. Llevan select: false, como la contraseña,
    // y se borran cuando la cuenta se verifica.
    // Código de 6 dígitos que se envía por correo.
    codigoVerificacion: {
      type: String,
      select: false,
    },
    // Fecha y hora en que vence el código (15 minutos después del envío).
    codigoVence: {
      type: Date,
      select: false,
    },
    // Fecha y hora del último envío: se usa para esperar 60 segundos
    // antes de permitir pedir otro código.
    codigoEnviadoEn: {
      type: Date,
      select: false,
    },
    // Intentos incorrectos con el código actual (máximo 5).
    // Vuelve a 0 cuando se genera un código nuevo o se verifica la cuenta.
    intentosVerificacion: {
      type: Number,
      default: 0,
      select: false,
    },
  },
  {
    timestamps: true,
    // Al convertir el usuario a JSON (por ejemplo, en res.json) se quitan la
    // contraseña y los datos del código de verificación, aunque el documento
    // los tenga cargados (como después de create).
    toJSON: {
      transform: (documento, usuario) => {
        delete usuario.password;
        delete usuario.codigoVerificacion;
        delete usuario.codigoVence;
        delete usuario.codigoEnviadoEn;
        delete usuario.intentosVerificacion;
        return usuario;
      },
    },
  },
);

// Encripta la contraseña antes de guardar, solo si es nueva o cambió.
// Así, editar otros datos con save() no vuelve a encriptar el hash.
// En Mongoose 9 los hooks pre son async y no usan next().
usuarioSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

const Usuario = mongoose.model("Usuario", usuarioSchema);

export default Usuario;
