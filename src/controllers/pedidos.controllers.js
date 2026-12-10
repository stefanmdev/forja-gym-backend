import mongoose, { isValidObjectId } from "mongoose";
import { InvalidWebhookSignatureError, WebhookSignatureValidator } from "mercadopago";
import Carrito from "../models/carrito.js";
import Pedido from "../models/pedido.js";
import Producto from "../models/producto.js";
import Usuario from "../models/usuario.js";
import { ordenesMP } from "../config/mercadopago.js";
import { enviarConfirmacionCompra } from "../utils/correoCompra.js";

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

// Traduce el estado de la orden de Mercado Pago (Orders API) al estado del pedido.
// processed + accredited: pago acreditado. failed: el pago falló.
// canceled: la orden se canceló o venció.
// created, processing y action_required: el pago sigue en curso, no se cambia nada.
const obtenerEstadoPedido = ({ status, status_detail }) => {
  if (status === "processed" && status_detail === "accredited") return "aprobado";
  if (status === "failed") return "rechazado";
  if (status === "canceled") return "cancelado";
  return null;
};

// Aprueba el pedido en una transacción: se guardan todos los cambios o ninguno.
// Devuelve "aprobado", "revision" (pago aprobado sin stock suficiente)
// o null si el pedido ya no estaba pendiente (notificación repetida).
const aprobarPedido = async (pedido, datosPago) => {
  let resultado = null;
  let faltante = null;

  try {
    await mongoose.connection.transaction(async (session) => {
      // MongoDB puede reintentar la transacción: se reinician los resultados
      resultado = null;
      faltante = null;

      // 1- Aprobar solo si sigue pendiente. Si llegan dos notificaciones
      // juntas, una sola puede hacer este cambio.
      const { modifiedCount } = await Pedido.updateOne({ _id: pedido._id, estado: "pendiente" }, { estado: "aprobado", ...datosPago }, { session });
      if (modifiedCount === 0) return;

      // 2- Descontar el stock solo si alcanza: nunca queda negativo.
      // Si un producto no alcanza (o ya no existe), se cancela toda la transacción.
      for (const item of pedido.items) {
        const { modifiedCount: descontado } = await Producto.updateOne({ _id: item.producto, stock: { $gte: item.cantidad } }, { $inc: { stock: -item.cantidad } }, { session });
        if (descontado === 0) {
          faltante = item;
          throw new Error("Stock insuficiente");
        }
      }

      // 3- Retirar del carrito solo las cantidades compradas
      const carrito = await Carrito.findOne({ usuario: pedido.usuario }).session(session);
      if (carrito) {
        for (const comprado of pedido.items) {
          const item = carrito.items.find((item) => item.producto.equals(comprado.producto));
          if (item) item.cantidad -= comprado.cantidad;
        }
        carrito.items = carrito.items.filter((item) => item.cantidad > 0);
        await carrito.save({ session });
      }

      resultado = "aprobado";
    });
  } catch (error) {
    // Cualquier error que no sea la falta de stock se maneja en el controlador
    if (!faltante) throw error;
  }

  // Pago aprobado sin stock suficiente: el stock y el carrito no cambian,
  // y el pedido queda registrado para que lo revise el gimnasio
  if (faltante) {
    const { modifiedCount } = await Pedido.updateOne(
      { _id: pedido._id, estado: "pendiente" },
      {
        estado: "aprobado",
        ...datosPago,
        requiereRevision: true,
        motivoRevision: `Pago aprobado sin stock suficiente de ${faltante.nombre} (cantidad comprada: ${faltante.cantidad})`,
      },
    );
    if (modifiedCount === 0) return null;
    console.error(`El pedido ${pedido._id} se pagó, pero no hay stock suficiente de ${faltante.nombre}: requiere revisión`);
    resultado = "revision";
  }

  return resultado;
};

// Envía la confirmación de compra al cliente. Si falla, solo se registra el
// error: el pago ya quedó aprobado y la notificación no se vuelve a procesar.
const enviarConfirmacion = async (pedido) => {
  try {
    const usuario = await Usuario.findById(pedido.usuario);
    await enviarConfirmacionCompra({
      nombre: usuario.nombre,
      email: usuario.email,
      numeroPedido: pedido._id.toString(),
      productos: pedido.items,
      total: pedido.total,
      entrega: "Retiro en recepción",
    });
  } catch (error) {
    console.error(`No se pudo enviar la confirmación del pedido ${pedido._id}:`, error.message);
  }
};

// POST /api/pedidos/webhook: recibe las notificaciones de Mercado Pago.
// Nunca se confía en el contenido de la notificación: se valida la firma
// y se consulta la orden directamente a Mercado Pago.
export const recibirWebhook = async (req, res) => {
  try {
    // 1- Mercado Pago envía el id de la orden (ORD...) y el tipo en la query
    const idOrden = req.query["data.id"];
    const tipo = req.query.type ?? req.body?.type;

    // 2- Sin la clave secreta no se puede validar la firma: no se procesa nada
    if (!process.env.MP_WEBHOOK_SECRET) {
      console.error("Webhook: falta configurar MP_WEBHOOK_SECRET");
      return res.status(500).json({ mensaje: "La configuración del webhook está incompleta" });
    }

    // 3- Validar la firma (x-signature) con la clave secreta del panel.
    // La documentación pide el data.id en minúsculas si tiene letras.
    // Si la firma no es válida, el SDK lanza InvalidWebhookSignatureError.
    if (!idOrden) {
      return res.status(400).json({ mensaje: "Falta el id de la notificación" });
    }
    WebhookSignatureValidator.validate({
      xSignature: req.headers["x-signature"],
      xRequestId: req.headers["x-request-id"],
      dataId: idOrden.toLowerCase(),
      secret: process.env.MP_WEBHOOK_SECRET,
    });

    // 4- Solo se procesan las notificaciones de órdenes.
    // Con 200, Mercado Pago no vuelve a enviar las demás.
    if (tipo !== "order") {
      return res.sendStatus(200);
    }

    // 5- Consultar la orden real a Mercado Pago
    const ordenMP = await ordenesMP.get({ id: idOrden });

    // 6- Buscar el pedido por external_reference (el id del pedido)
    const pedido = isValidObjectId(ordenMP.external_reference) ? await Pedido.findById(ordenMP.external_reference) : null;
    if (!pedido) {
      console.warn(`Webhook: no existe un pedido para la orden ${ordenMP.id} de Mercado Pago`);
      return res.sendStatus(200);
    }

    // 7- Verificar que la orden corresponda al pedido: el mismo id de orden
    // (si ya se había guardado) y el mismo importe
    const ordenCorrecta = (!pedido.orderIdMP || pedido.orderIdMP === ordenMP.id) && Number(ordenMP.total_amount) === pedido.total;
    if (!ordenCorrecta) {
      console.error(`Webhook: la orden ${ordenMP.id} de Mercado Pago no coincide con el pedido ${pedido._id}`);
      return res.sendStatus(200);
    }

    // 8- Pago en curso: todavía no hay nada que actualizar
    const estado = obtenerEstadoPedido(ordenMP);
    if (!estado) {
      return res.sendStatus(200);
    }

    // 9- Actualizar el pedido. Solo se modifica si sigue pendiente,
    // así una notificación repetida no se procesa dos veces.
    const pagos = ordenMP.transactions?.payments ?? [];
    const pago = pagos.find((pago) => pago.status === "processed") ?? pagos[0];
    const datosPago = { orderIdMP: ordenMP.id, paymentId: pago?.id };

    let resultado = null;
    if (estado === "aprobado") {
      resultado = await aprobarPedido(pedido, datosPago);
    } else {
      await Pedido.updateOne({ _id: pedido._id, estado: "pendiente" }, { estado, ...datosPago });
    }

    res.sendStatus(200);

    // 10- Confirmación por correo: solo si esta notificación aprobó el pedido
    // (así se envía una sola vez) y la transacción ya se confirmó.
    // Se envía después de responder para no demorar la respuesta a Mercado Pago.
    if (resultado === "aprobado") {
      await enviarConfirmacion(pedido);
    }
  } catch (error) {
    // Firma ausente, mal formada o incorrecta: no viene de Mercado Pago
    if (error instanceof InvalidWebhookSignatureError) {
      console.warn(`Webhook: firma inválida (${error.reason})`);
      return res.status(401).json({ mensaje: "Firma del webhook inválida" });
    }
    // Cualquier otro error (Mercado Pago, red o base de datos): con 500,
    // Mercado Pago vuelve a enviar la notificación más tarde
    console.error("Error al procesar el webhook de Mercado Pago:", error.message);
    res.status(500).json({ mensaje: "Ocurrió un error al procesar la notificación de pago" });
  }
};

// GET /api/pedidos/:id: devuelve un pedido del usuario con sesión, para las
// pantallas de resultado del pago. Solo lee la base: no consulta a Mercado Pago.
export const obtenerPedido = async (req, res) => {
  try {
    // Se busca por id y por usuario: el pedido de otro usuario responde 404,
    // igual que uno inexistente, para no revelar que existe
    const pedido = await Pedido.findOne({ _id: req.params.id, usuario: req.usuario._id });
    if (!pedido) {
      return res.status(404).json({ mensaje: "Pedido no encontrado" });
    }
    res.status(200).json({ pedido });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al intentar obtener el pedido" });
  }
};
