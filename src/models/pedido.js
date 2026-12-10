import mongoose, { Schema } from "mongoose";

// Cada producto del pedido guarda una copia de sus datos al momento de la compra:
// si después cambia el precio o se borra el producto, el pedido no cambia.
const itemPedidoSchema = new Schema(
  {
    producto: {
      type: Schema.Types.ObjectId,
      ref: "Producto",
      required: true,
    },
    nombre: {
      type: String,
      required: true,
      trim: true,
    },
    precioUnitario: {
      type: Number,
      required: true,
      min: 0,
    },
    cantidad: {
      type: Number,
      required: true,
      min: 1,
    },
    imagen: {
      type: String,
      default: "",
    },
  },
  { _id: false },
);

const pedidoSchema = new Schema(
  {
    usuario: {
      type: Schema.Types.ObjectId,
      ref: "Usuario",
      required: true,
    },
    items: {
      type: [itemPedidoSchema],
      validate: {
        validator: (items) => items.length > 0,
        message: "El pedido tiene que tener al menos un producto",
      },
    },
    // Calculado en el backend con los precios de la base
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    // pendiente: esperando el pago. El resto lo define el webhook de Mercado Pago.
    estado: {
      type: String,
      enum: ["pendiente", "aprobado", "rechazado", "cancelado"],
      default: "pendiente",
    },
    // Vínculo con Mercado Pago: el id de la orden (ORD...) y el id del pago
    orderIdMP: {
      type: String,
    },
    paymentId: {
      type: String,
    },
    // true si el pago se aprobó pero no alcanzó el stock: el gimnasio tiene
    // que revisar el pedido (reponer el stock o devolver el dinero)
    requiereRevision: {
      type: Boolean,
      default: false,
    },
    motivoRevision: {
      type: String,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_documento, pedido) => {
        delete pedido.__v;
        return pedido;
      },
    },
  },
);

const Pedido = mongoose.model("Pedido", pedidoSchema);
export default Pedido;
