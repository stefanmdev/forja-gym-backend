import { MercadoPagoConfig, Order } from "mercadopago";

if (!process.env.MP_ACCESS_TOKEN) {
  console.warn("Falta MP_ACCESS_TOKEN: el servidor funciona, pero no puede iniciar pagos con Mercado Pago");
}
// Con CLIENT_URL se arman las URLs a las que Mercado Pago devuelve al comprador
if (!process.env.CLIENT_URL) {
  console.warn("Falta CLIENT_URL: Mercado Pago no va a poder volver al frontend después del pago");
}

// Único cliente de Mercado Pago del backend. El Access Token es privado:
// solo se usa acá, nunca en el frontend.
// timeout: cada intento espera hasta 10 segundos (el SDK trae 60 por defecto).
const clienteMP = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN ?? "",
  options: { timeout: 10000 },
});

// Órdenes de la Orders API: crear (pedidos) y consultar (webhook)
export const ordenesMP = new Order(clienteMP);
