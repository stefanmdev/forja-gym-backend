import { Router } from "express";
import { crearPedido, obtenerPedido, recibirWebhook } from "../controllers/pedidos.controllers.js";
import { autenticador } from "../middleware/autenticador.js";
import { validarID } from "../middleware/validarPedido.js";

const router = Router();

// http://localhost:3000/api/pedidos
// Para comprar hay que iniciar sesión. El pedido se arma con el carrito
// guardado en la base: no se lee nada del body.
router.route("/").post(autenticador, crearPedido);

// http://localhost:3000/api/pedidos/webhook
// Ruta pública: la llama Mercado Pago. Se protege validando la firma.
router.route("/webhook").post(recibirWebhook);

// http://localhost:3000/api/pedidos/:id
// Solo los pedidos propios: lo usan las pantallas de resultado del pago.
router.route("/:id").get(autenticador, validarID, obtenerPedido);

export default router;
