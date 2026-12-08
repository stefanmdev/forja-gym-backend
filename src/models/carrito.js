import mongoose, { Schema } from "mongoose";

// Días que se conserva un carrito de invitado que no tuvo cambios
export const DIAS_CARRITO_INVITADO = 30;

// Cada producto del carrito guarda solo su id y la cantidad.
// El precio y el stock se leen siempre del modelo Producto.
const itemSchema = new Schema(
  {
    producto: {
      type: Schema.Types.ObjectId,
      ref: "Producto",
      required: true,
    },
    cantidad: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  { _id: false },
);

const carritoSchema = new Schema(
  {
    // Carrito de un usuario con sesión iniciada
    usuario: {
      type: Schema.Types.ObjectId,
      ref: "Usuario",
    },
    // Carrito de un invitado: identificador al azar que viaja en la cookie carritoInvitado
    invitado: {
      type: String,
    },
    items: [itemSchema],
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_documento, carrito) => {
        delete carrito.__v;
        return carrito;
      },
    },
  },
);

// Índices únicos parciales: solo se aplican a los documentos que tienen el campo.
// Así hay un único carrito por usuario y por invitado, y puede haber muchos
// carritos sin usuario (los de invitados) y muchos sin invitado (los de usuarios).
carritoSchema.index({ usuario: 1 }, { unique: true, partialFilterExpression: { usuario: { $type: "objectId" } } });
carritoSchema.index({ invitado: 1 }, { unique: true, partialFilterExpression: { invitado: { $type: "string" } } });

// Índice TTL parcial: MongoDB borra solo los carritos de invitados que no
// cambiaron en 30 días. Los carritos de usuarios no tienen el campo invitado,
// así que nunca vencen.
carritoSchema.index(
  { updatedAt: 1 },
  {
    expireAfterSeconds: DIAS_CARRITO_INVITADO * 24 * 60 * 60,
    partialFilterExpression: { invitado: { $type: "string" } },
  },
);

const Carrito = mongoose.model("Carrito", carritoSchema);
export default Carrito;
