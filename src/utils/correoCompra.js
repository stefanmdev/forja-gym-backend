import { enviarCorreo, escaparHtml } from "../config/mailer.js";

// Formato de moneda argentina: 54500 -> "$ 54.500,00"
const formatearPrecio = (monto) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(
    monto,
  );

/*
  Envía la confirmación de una compra al cliente.
  Llamarla SOLO cuando el backend ya confirmó con Mercado Pago que el pago
  fue aprobado.

  Datos que recibe:
  {
    nombre: "Lucía",
    email: "lucia@mail.com",
    numeroPedido: "665f1c2b9a...",
    productos: [{ nombre: "Proteína Whey 1 kg", cantidad: 2, precioUnitario: 25000 }],
    total: 50000,
    entrega: "Retiro en el gimnasio",
  }
*/
export const enviarConfirmacionCompra = async ({
  nombre,
  email,
  numeroPedido,
  productos,
  total,
  entrega,
}) => {
  const lineasTexto = productos
    .map(
      (producto) =>
        `- ${producto.nombre} x ${producto.cantidad}: ${formatearPrecio(producto.precioUnitario * producto.cantidad)},`
    )
    .join("\n");

  const filasHtml = productos
    .map(
      (producto) => `
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #eee;">${escaparHtml(producto.nombre)}</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: center;">${escaparHtml(producto.cantidad)}</td>
          <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">${formatearPrecio(producto.precioUnitario * producto.cantidad)}</td>
        </tr>`,
    )
    .join("");

  await enviarCorreo({
    para: email,
    asunto: `Confirmación de tu compra en FORJA GYM (pedido ${numeroPedido})`,
    texto: `Hola, ${nombre}:

¡Gracias por tu compra en FORJA GYM! Tu pago fue aprobado.

Pedido: ${numeroPedido}
${lineasTexto}

Total: ${formatearPrecio(total)}
Entrega: ${entrega}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
        <h2 style="color: #111;">¡Gracias por tu compra, ${escaparHtml(nombre)}!</h2>
        <p style="color: #444;">Tu pago fue aprobado. Este es el detalle de tu pedido <strong>${escaparHtml(numeroPedido)}</strong>:</p>
        <table style="width: 100%; border-collapse: collapse; color: #333;">
          <thead>
            <tr>
              <th style="padding: 8px; text-align: left; border-bottom: 2px solid #111;">Producto</th>
              <th style="padding: 8px; text-align: center; border-bottom: 2px solid #111;">Cantidad</th>
              <th style="padding: 8px; text-align: right; border-bottom: 2px solid #111;">Subtotal</th>
            </tr>
          </thead>
          <tbody>${filasHtml}</tbody>
        </table>
        <p style="font-size: 18px; text-align: right; color: #111;"><strong>Total: ${formatearPrecio(total)}</strong></p>
        <p style="color: #444;">Entrega: ${escaparHtml(entrega)}</p>
      </div>
    `,
  });

  // Aviso interno al gimnasio (opcional: solo si EMAIL_GYM está definida).
  // Si falla, se registra el error pero no se interrumpe nada, porque la
  // confirmación al cliente ya se envió.
  if (process.env.EMAIL_GYM) {
    try {
      await enviarCorreo({
        para: process.env.EMAIL_GYM,
        asunto: `Nueva compra aprobada (pedido ${numeroPedido})`,
        texto: `Nueva compra de ${nombre} (${email}).

Pedido: ${numeroPedido}
${lineasTexto}

Total: ${formatearPrecio(total)}
Entrega: ${entrega}`,
      });
    } catch (error) {
      console.error(
        "No se pudo enviar el aviso de compra al gimnasio:",
        error.message,
      );
    }
  }
};