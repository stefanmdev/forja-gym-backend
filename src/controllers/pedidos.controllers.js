import Carrito from "../models/carrito.js";
import Pedido from "../models/pedido.js";
import { ordenesMP } from "../config/mercadopago.js";

// POST /api/pedidos: crea el pedido con el carrito guardado en la base
// y la orden de pago en Mercado Pago (Orders API). Responde con el
// checkout_url al que el frontend redirige al usuario.
export const crearPedido = async (req, res) => {
  try {
    // 1- Carrito del usuario con los datos actuales de cada producto.
    // Igual que en GET /api/carrito, los productos borrados u ocultos no se compran.
    const carrito = await Carrito.findOne({ usuario: req.usuario._id }).populate("items.producto", "nombre precio imagen stock activo");
    const disponibles = (carrito?.items ?? []).filter((item) => item.producto && item.producto.activo);
    if (disponibles.length === 0) {
      return res.status(400).json({ mensaje: "Tu carrito está vacío" });
    }

    // 2- Validar el stock actual. El stock se descuenta recién cuando
    // Mercado Pago confirma el pago (webhook).
    const sinStock = disponibles.find(({ producto, cantidad }) => cantidad > producto.stock);
    if (sinStock) {
      const { nombre, stock } = sinStock.producto;
      return res.status(409).json({
        mensaje: `No hay stock suficiente de ${nombre} (stock disponible: ${stock}). Ajustá la cantidad en tu carrito`,
      });
    }

    // 3- Armar el pedido con los precios de la base: nunca con datos del cliente
    const items = disponibles.map(({ producto, cantidad }) => ({
      producto: producto._id,
      nombre: producto.nombre,
      precioUnitario: producto.precio,
      cantidad,
      imagen: producto.imagen,
    }));
    const suma = items.reduce((acumulado, item) => acumulado + item.precioUnitario * item.cantidad, 0);
    const total = Math.round(suma * 100) / 100;

    // 4- Guardar el pedido local como pendiente
    const pedido = await Pedido.create({ usuario: req.usuario._id, items, total });
    const idPedido = pedido._id.toString();

    // 5- Crear la orden en Mercado Pago.
    // external_reference vincula la orden con el pedido local.
    // La clave de idempotencia es el id del pedido: si el SDK reintenta
    // (por un timeout o un error de red), Mercado Pago no crea otra orden.
    // Para Checkout Pro, la Orders API solo admite processing_mode "manual".
    const urlPago = `${process.env.CLIENT_URL}/pago`;
    let ordenMP;
    try {
      ordenMP = await ordenesMP.create({
        body: {
          type: "online",
          processing_mode: "manual",
          external_reference: idPedido,
          total_amount: total.toFixed(2),
          currency: "ARS",
          items: items.map((item) => ({
            external_code: item.producto.toString(),
            title: item.nombre,
            unit_price: item.precioUnitario.toFixed(2),
            quantity: item.cantidad,
            picture_url: item.imagen || undefined,
          })),
          config: {
            online: {
              success_url: `${urlPago}/aprobado?pedido=${idPedido}`,
              pending_url: `${urlPago}/pendiente?pedido=${idPedido}`,
              failure_url: `${urlPago}/rechazado?pedido=${idPedido}`,
              auto_return: "approved",
            },
          },
        },
        requestOptions: { idempotencyKey: idPedido },
      });
    } catch (error) {
      // El pedido no se borra: queda pendiente y sin orden asociada.
      // Si la orden se hubiera creado igual, el webhook la encuentra por external_reference.
      console.error(`Error al crear la orden de Mercado Pago del pedido ${idPedido}:`, error.message);
      return res.status(502).json({
        mensaje: "No pudimos iniciar el pago con Mercado Pago. Probá de nuevo en unos minutos",
      });
    }

    // 6- Comprobar que la orden de Mercado Pago corresponde a este pedido
    const ordenCorrecta = ordenMP.external_reference === idPedido && Number(ordenMP.total_amount) === total && Boolean(ordenMP.checkout_url);
    if (!ordenCorrecta) {
      console.error(`La orden ${ordenMP.id} de Mercado Pago no coincide con el pedido ${idPedido}`);
      return res.status(502).json({
        mensaje: "No pudimos iniciar el pago con Mercado Pago. Probá de nuevo en unos minutos",
      });
    }

    // 7- Guardar el id de la orden de Mercado Pago en el pedido
    pedido.orderIdMP = ordenMP.id;
    await pedido.save();

    res.status(201).json({
      mensaje: "Pedido creado correctamente",
      pedidoId: pedido._id,
      checkout_url: ordenMP.checkout_url,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al intentar crear el pedido" });
  }
};
