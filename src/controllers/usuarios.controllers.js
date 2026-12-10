import mongoose from "mongoose";
import Usuario, { PLANES } from "../models/usuario.js";
import Pedido from "../models/pedido.js";
import Clase from "../models/clase.js";
import Carrito from "../models/carrito.js";

// Cantidad de usuarios por página que pide la consigna
const USUARIOS_POR_PAGINA = 15;

// Escapa los caracteres especiales para buscar el texto tal como se escribió
const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Convierte la fecha del formulario ("2026-12-31") en el final de ese día en
// Argentina (UTC-3). Vacía o null = el plan no está pagado.
const convertirVigencia = (fecha) => (fecha ? new Date(`${fecha}T23:59:59-03:00`) : null);

// GET /api/usuarios?termino=&plan=&pagina=&limite=
// Lista paginada, con búsqueda por nombre, apellido o email y filtro por plan.
export const listarUsuarios = async (req, res) => {
  try {
    const { termino, plan, pagina = "1", limite = String(USUARIOS_POR_PAGINA) } = req.query;

    const paginaActual = Math.max(1, Number.parseInt(pagina, 10) || 1);
    const limiteNum = Math.min(100, Math.max(1, Number.parseInt(limite, 10) || USUARIOS_POR_PAGINA));
    const skip = (paginaActual - 1) * limiteNum;

    const filtro = {};
    if (PLANES.includes(plan)) {
      filtro.plan = plan;
    }
    if (typeof termino === "string" && termino.trim()) {
      const regexTermino = new RegExp(escaparRegex(termino.trim()), "i");
      filtro.$or = [{ nombre: regexTermino }, { apellido: regexTermino }, { email: regexTermino }];
    }

    // Orden alfabético por apellido y nombre. La collation "es" ordena bien las
    // mayúsculas y los acentos, y el _id desempata para que las páginas no se mezclen.
    const [usuarios, cantidadUsuarios] = await Promise.all([
      Usuario.find(filtro).sort({ apellido: 1, nombre: 1, _id: 1 }).collation({ locale: "es" }).skip(skip).limit(limiteNum),
      Usuario.countDocuments(filtro),
    ]);

    res.status(200).json({
      usuarios,
      cantidadUsuarios,
      paginaActual,
      totalPaginas: Math.ceil(cantidadUsuarios / limiteNum),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al intentar listar los usuarios" });
  }
};

// GET /api/usuarios/:id
export const obtenerUsuario = async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.params.id);
    if (!usuario) {
      return res.status(404).json({ mensaje: "Usuario no encontrado" });
    }
    res.status(200).json({ usuario });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al intentar buscar el usuario" });
  }
};

// POST /api/usuarios: alta de un socio desde la administración (por ejemplo, en recepción).
// La cuenta queda verificada porque el administrador ya comprobó los datos en persona.
export const crearUsuario = async (req, res) => {
  try {
    // Se toman solo los campos permitidos: el resto del body se ignora
    const { nombre, apellido, email, telefono, plan, password, rol, planVigenteHasta } = req.body;

    const usuarioExistente = await Usuario.exists({ email });
    if (usuarioExistente) {
      return res.status(409).json({ mensaje: "El email ya está registrado" });
    }

    // La contraseña se encripta en el hook pre("save") del modelo
    const nuevoUsuario = await Usuario.create({
      nombre,
      apellido,
      email,
      telefono,
      plan,
      password,
      rol,
      planVigenteHasta: convertirVigencia(planVigenteHasta),
      verificado: true,
    });

    // El modelo quita la contraseña al convertir el usuario a JSON
    res.status(201).json({ mensaje: "Usuario creado correctamente", usuario: nuevoUsuario });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ mensaje: "El email ya está registrado" });
    }
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al intentar crear el usuario" });
  }
};

// PUT /api/usuarios/:id: edita los datos del usuario. Nunca cambia la contraseña.
export const editarUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    // "password", "verificado" y cualquier otro campo del body se ignoran
    const { nombre, apellido, email, telefono, plan, rol, planVigenteHasta } = req.body;

    const usuario = await Usuario.findById(id);
    if (!usuario) {
      return res.status(404).json({ mensaje: "Usuario no encontrado" });
    }

    // El administrador no puede quitarse su propio rol: así siempre queda al menos uno
    if (usuario._id.equals(req.usuario._id) && rol !== usuario.rol) {
      return res.status(403).json({ mensaje: "No podés cambiar tu propio rol" });
    }

    const emailEnUso = await Usuario.exists({ email, _id: { $ne: id } });
    if (emailEnUso) {
      return res.status(409).json({ mensaje: "El email ya está registrado por otro usuario" });
    }

    const datosActualizados = {
      nombre,
      apellido,
      email,
      telefono,
      plan,
      rol,
      // Si no llega la fecha, se conserva la que tenía
      ...(planVigenteHasta !== undefined ? { planVigenteHasta: convertirVigencia(planVigenteHasta) } : {}),
    };

    const usuarioEditado = await Usuario.findByIdAndUpdate(id, datosActualizados, {
      returnDocument: "after",
      runValidators: true,
    });

    res.status(200).json({ mensaje: "Usuario actualizado correctamente", usuario: usuarioEditado });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ mensaje: "El email ya está registrado por otro usuario" });
    }
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al intentar editar el usuario" });
  }
};

// DELETE /api/usuarios/:id: eliminación segura
export const eliminarUsuario = async (req, res) => {
  try {
    const { id } = req.params;

    // 1- El administrador no puede eliminar su propia cuenta
    if (req.usuario._id.equals(id)) {
      return res.status(403).json({ mensaje: "No podés eliminar tu propia cuenta" });
    }

    const usuario = await Usuario.findById(id);
    if (!usuario) {
      return res.status(404).json({ mensaje: "No se encontró el usuario para eliminar" });
    }

    // 2- Los pedidos forman parte del historial de ventas: un usuario con
    // pedidos no se elimina, para no dejarlos sin comprador.
    const tienePedidos = await Pedido.exists({ usuario: id });
    if (tienePedidos) {
      return res.status(409).json({ mensaje: "No se puede eliminar un usuario con pedidos registrados" });
    }

    // 3- Liberar sus lugares en las clases, borrar su carrito y eliminar al usuario.
    // Van en una transacción, como la confirmación de los pedidos: si una de las
    // operaciones falla, se deshacen todas y no quedan datos a medio borrar.
    await mongoose.connection.transaction(async (session) => {
      await Clase.updateMany({ inscriptos: id }, { $pull: { inscriptos: id } }, { session });
      await Carrito.deleteOne({ usuario: id }, { session });
      await Usuario.deleteOne({ _id: id }, { session });
    });

    res.status(200).json({ mensaje: "El usuario fue eliminado correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al intentar eliminar el usuario" });
  }
};
