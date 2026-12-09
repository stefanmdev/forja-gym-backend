import { Router } from "express";
import authRouter from "./auth.routes.js";
import carritoRouter from "./carrito.routes.js";
import clasesRouter from "./clases.routes.js";
import productosRouter from "./productos.routes.js";
import serviciosRouter from "./servicios.routes.js";
import catalogoRouter from "./catalogo.routes.js";
import reservasRouter from "./reservas.routes.js";
import pedidosRouter from "./pedidos.routes.js";

const router = Router();

// Ruta de comprobación: http://localhost:3000/api
router.get("/", (req, res) => {
  res.status(200).json({ mensaje: "API de FORJA GYM funcionando" });
});

// Acá se montan los routers de cada recurso a medida que se desarrollen.
// http://localhost:3000/api/auth
router.use("/auth", authRouter);

// http://localhost:3000/api/clases
router.use("/clases", clasesRouter);
router.use("/productos", productosRouter);
router.use("/servicios", serviciosRouter);
router.use("/catalogo", catalogoRouter);

// http://localhost:3000/api/carrito
router.use("/carrito", carritoRouter);

// http://localhost:3000/api/reservas
router.use("/reservas", reservasRouter);

// http://localhost:3000/api/pedidos
router.use("/pedidos", pedidosRouter);

export default router;
