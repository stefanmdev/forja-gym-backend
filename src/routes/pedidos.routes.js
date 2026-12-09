import { Router } from "express";
import { crearPedido, recibirWebhook } from "../controllers/pedidos.controllers.js";
import { autenticador } from "../middleware/autenticador.js";

const router = Router();

// http://localhost:3000/api/pedidos
// Para comprar hay que iniciar sesión. El pedido se arma con el carrito
// guardado en la base: no se lee nada del body.
router.route("/").post(autenticador, crearPedido);

// http://localhost:3000/api/pedidos/webhook
// Ruta pública: la llama Mercado Pago. Se protege validando la firma.
router.route("/webhook").post(recibirWebhook);

export default router;
