import { randomUUID } from "node:crypto";
import Carrito, { DIAS_CARRITO_INVITADO } from "../models/carrito.js";
import Producto from "../models/producto.js";
import { opcionesCookie } from "../utils/cookies.js";

// La cookie del invitado dura lo mismo que su carrito en la base
const opcionesCookieInvitado = {
  ...opcionesCookie,
  maxAge: DIAS_CARRITO_INVITADO * 24 * 60 * 60 * 1000,
};

// Busca el carrito de quien hace la solicitud: el del usuario con sesión
// o el del invitado de la cookie. Devuelve null si no tiene. No crea nada.
const buscarCarrito = async (req) => {
  if (req.usuario) {
    return Carrito.findOne({ usuario: req.usuario._id });
  }
  const { carritoInvitado } = req.cookies;
  if (typeof carritoInvitado === "string" && carritoInvitado) {
    return Carrito.findOne({ invitado: carritoInvitado });
  }
  return null;
};

// Solo para las acciones que agregan productos (nunca en un GET).
// Si no hay carrito, prepara uno nuevo sin guardarlo: se guarda recién
// cuando la acción es válida. Para un invitado, el identificador lo genera
// el backend con crypto.randomUUID(); nunca se usa uno enviado por el cliente.
const buscarOCrearCarrito = async (req) => {
  const carrito = await buscarCarrito(req);
  if (carrito) return carrito;
  if (req.usuario) return new Carrito({ usuario: req.usuario._id, items: [] });
  return new Carrito({ invitado: randomUUID(), items: [] });
};

// Arma la lista de productos con los datos actuales de la base (precio y stock).
// No incluye los productos borrados u ocultos y no modifica el carrito.
const itemsDelCarrito = async (carrito) => {
  if (!carrito) return [];
  await carrito.populate("items.producto", "nombre precio imagen stock activo");
  return carrito.items
    .filter((item) => item.producto && item.producto.activo)
    .map(({ producto, cantidad }) => ({
      _id: producto._id,
      nombre: producto.nombre,
      precio: producto.precio,
      imagen: producto.imagen,
      stock: producto.stock,
      cantidad,
    }));
};

// Renueva la cookie del invitado en cada cambio, igual que el vencimiento de su carrito
const guardarCookieInvitado = (res, carrito) => {
  if (carrito.invitado) {
    res.cookie("carritoInvitado", carrito.invitado, opcionesCookieInvitado);
  }
};

// GET /api/carrito: devuelve el carrito con los precios y el stock actuales.
// Un GET no modifica nada: no crea carritos, no guarda y no renueva la cookie.
// Si no hay carrito (o la cookie del invitado no corresponde a ninguno), responde { items: [] }.
export const obtenerCarrito = async (req, res) => {
  try {
    const carrito = await buscarCarrito(req);
    res.status(200).json({ items: await itemsDelCarrito(carrito) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al obtener el carrito" });
  }
};

export const agregarAlCarrito = async (req, res) => {
  try {
    const { producto: idProducto, cantidad = 1 } = req.body;

    // 1- El producto tiene que existir y estar a la venta
    const producto = await Producto.findById(idProducto);
    if (!producto || !producto.activo) {
      return res.status(404).json({ mensaje: "El producto no existe o no está disponible" });
    }

    // 2- Sumar la cantidad a la que ya había, sin superar el stock
    const carrito = await buscarOCrearCarrito(req);
    const item = carrito.items.find((item) => item.producto.equals(producto._id));
    const cantidadNueva = (item?.cantidad ?? 0) + cantidad;

    if (cantidadNueva > producto.stock) {
      const mensaje = producto.stock === 0 ? "No hay stock de este producto" : `Solo hay ${producto.stock} unidades disponibles de este producto`;
      return res.status(409).json({ mensaje });
    }

    if (item) {
      item.cantidad = cantidadNueva;
    } else {
      carrito.items.push({ producto: producto._id, cantidad });
    }

    // 3- Guardar el carrito y, si es de un invitado, la cookie que lo identifica
    await carrito.save();
    guardarCookieInvitado(res, carrito);

    res.status(200).json({ mensaje: "Producto agregado al carrito", items: await itemsDelCarrito(carrito) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al agregar el producto al carrito" });
  }
};

// PATCH /api/carrito/:productoId/restar: resta una unidad del producto.
// Si la cantidad llega a cero, el producto se quita del carrito.
export const restarDelCarrito = async (req, res) => {
  try {
    const { productoId } = req.params;

    // 1- El producto tiene que estar en el carrito (sin carrito, tampoco está)
    const carrito = await buscarCarrito(req);
    const item = carrito?.items.find((item) => item.producto.equals(productoId));
    if (!item) {
      return res.status(404).json({ mensaje: "El producto no está en el carrito" });
    }

    // 2- Restar una unidad o, si era la última, quitar el producto
    if (item.cantidad > 1) {
      item.cantidad -= 1;
    } else {
      carrito.items = carrito.items.filter((otroItem) => otroItem !== item);
    }

    // 3- Guardar el carrito y renovar la cookie del invitado
    await carrito.save();
    guardarCookieInvitado(res, carrito);

    res.status(200).json({ items: await itemsDelCarrito(carrito) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al restar el producto del carrito" });
  }
};

// DELETE /api/carrito/:productoId: quita el producto del carrito, sin importar su cantidad.
export const eliminarDelCarrito = async (req, res) => {
  try {
    const { productoId } = req.params;

    // 1- El producto tiene que estar en el carrito (sin carrito, tampoco está)
    const carrito = await buscarCarrito(req);
    const item = carrito?.items.find((item) => item.producto.equals(productoId));
    if (!item) {
      return res.status(404).json({ mensaje: "El producto no está en el carrito" });
    }

    // 2- Quitar el producto, guardar el carrito y renovar la cookie del invitado
    carrito.items = carrito.items.filter((otroItem) => otroItem !== item);
    await carrito.save();
    guardarCookieInvitado(res, carrito);

    res.status(200).json({ items: await itemsDelCarrito(carrito) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al eliminar el producto del carrito" });
  }
};

// DELETE /api/carrito: quita todos los productos del carrito.
// Sin carrito no hay nada que vaciar: responde { items: [] } sin crear uno.
export const vaciarCarrito = async (req, res) => {
  try {
    const carrito = await buscarCarrito(req);
    if (carrito) {
      carrito.items = [];
      await carrito.save();
      guardarCookieInvitado(res, carrito);
    }

    res.status(200).json({ items: [] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al vaciar el carrito" });
  }
};
