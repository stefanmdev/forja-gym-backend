import mongoose, { Schema } from "mongoose";

export const CATEGORIAS_PRODUCTO = [
  "Suplementos",
  "Equipamiento",
  "Accesorios",
];

const productoSchema = new Schema(
  {
    nombre: {
      type: String,
      required: [true, "El nombre del producto es obligatorio"],
      trim: true,
      minlength: [2, "El nombre debe tener al menos 2 caracteres"],
      maxlength: [80, "El nombre no puede superar los 80 caracteres"],
      unique: true,
    },
    descripcion: {
      type: String,
      required: [true, "La descripción del producto es obligatoria"],
      trim: true,
      minlength: [10, "La descripción debe tener al menos 10 caracteres"],
      maxlength: [500, "La descripción no puede superar los 500 caracteres"],
    },
    precio: {
      type: Number,
      required: [true, "El precio del producto es obligatorio"],
      validate: {
        validator: (valor) => Number.isFinite(valor) && valor > 0,
        message: "El precio debe ser un número mayor a 0",
      },
      max: [10000000, "El precio no puede superar los 10000000"],
    },
    stock: {
      type: Number,
      required: [true, "El stock del producto es obligatorio"],
      min: [0, "El stock no puede ser negativo"],
      validate: {
        validator: Number.isInteger,
        message: "El stock debe ser un número entero",
      },
      default: 0,
    },
    categoria: {
      type: String,
      required: [true, "La categoría del producto es obligatoria"],
      enum: {
        values: CATEGORIAS_PRODUCTO,
        message: "La categoría no es válida",
      },
    },
    // URL de Cloudinary; si queda vacía, el frontend muestra el placeholder por defecto
    imagen: {
      type: String,
      required: false,
      default: "",
      trim: true,
    },
    destacado: {
      type: Boolean,
      default: false,
    },
    activo: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_documento, producto) => {
        delete producto.__v;
        return producto;
      },
    },
  },
);

const Producto = mongoose.model("Producto", productoSchema);
export default Producto;
