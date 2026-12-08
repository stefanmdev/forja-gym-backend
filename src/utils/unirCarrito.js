import mongoose from "mongoose";
import Carrito from "../models/carrito.js";

/*
  Une el carrito del invitado con el del usuario que acaba de iniciar sesión.
  Se usa en el login, después de validar las credenciales y la cuenta.

  - Solo pasan los productos que hoy se pueden comprar: los borrados, ocultos
    o sin stock se descartan junto con el carrito del invitado.
  - Si un producto está en los dos carritos, se suman las cantidades sin superar
    el stock actual. Lo que el usuario ya tenía no se modifica.
  - Borrar el carrito del invitado y guardar el del usuario se hace en una
    transacción: se confirman las dos cosas juntas o no se aplica ninguna.
  Si falla, lanza el error para que el login decida qué responder.

  Datos que recibe:
  - invitado: el identificador de la cookie carritoInvitado
  - idUsuario: el _id del usuario que inició sesión
*/
export const unirCarritoInvitado = async (invitado, idUsuario) => {
  const session = await mongoose.startSession();
  try {
    // Todo lo que pasa dentro de withTransaction se confirma al final, junto.
    // Si dos logins tocan los mismos carritos al mismo tiempo, MongoDB detecta
    // el conflicto y withTransaction vuelve a ejecutar esta función con los datos
    // actualizados: los productos del invitado se unen una sola vez.
    await session.withTransaction(async () => {
      // 1- Retirar el carrito del invitado. Sin carrito (cookie vencida o inventada), no hay nada que unir
      const carritoInvitado = await Carrito.findOneAndDelete({ invitado }, { session });
      if (!carritoInvitado) return;

      // 2- Usar el carrito del usuario o preparar uno nuevo (se guarda en el paso 4)
      const carritoUsuario = (await Carrito.findOne({ usuario: idUsuario }).session(session)) ?? new Carrito({ usuario: idUsuario, items: [] });

      // 3- Pasar los productos del invitado, con el stock y el estado actuales
      await carritoInvitado.populate({ path: "items.producto", select: "stock activo", options: { session } });
      for (const { producto, cantidad } of carritoInvitado.items) {
        if (!producto || !producto.activo) continue;

        // Unidades que todavía entran en el stock, contando las que ya tenía el usuario
        const item = carritoUsuario.items.find((item) => item.producto.equals(producto._id));
        const unidades = Math.min(cantidad, producto.stock - (item?.cantidad ?? 0));
        if (unidades <= 0) continue;

        if (item) {
          item.cantidad += unidades;
        } else {
          carritoUsuario.items.push({ producto: producto._id, cantidad: unidades });
        }
      }

      // 4- Guardar el carrito del usuario (si quedó vacío, no se crea)
      if (carritoUsuario.items.length > 0) {
        await carritoUsuario.save({ session });
      }
    });
  } finally {
    await session.endSession();
  }
};
