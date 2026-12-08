import jwt from "jsonwebtoken";
import Usuario from "../models/usuario.js";

// Comprueba que la solicitud tenga una sesión válida y deja al usuario en req.usuario.
// 401: no hay sesión, o la sesión no es válida (token vencido o alterado, usuario
// borrado o sin verificar). El frontend tiene que mandar al usuario al login.
export const autenticador = async (req, res, next) => {
  try {
    // 1- Leer el token de la cookie httpOnly que se guardó al iniciar sesión
    const { token } = req.cookies;
    if (!token) {
      return res.status(401).json({ mensaje: "Tenés que iniciar sesión" });
    }

    // 2- Verificar la firma y el vencimiento (1 hora). El token solo trae el id.
    const { id } = jwt.verify(token, process.env.JWT_SECRET);

    // 3- Buscar al usuario en la base: así el rol y el estado son siempre los actuales.
    // La contraseña y los datos del código no se traen (select: false).
    const usuario = await Usuario.findById(id);
    if (!usuario || !usuario.verificado) {
      return res.status(401).json({ mensaje: "Tu sesión no es válida. Iniciá sesión de nuevo" });
    }

    // 4- Dejar al usuario disponible para los siguientes middlewares y controladores
    req.usuario = usuario;
    next();
  } catch (error) {
    // jwt.verify falla si el token venció, fue alterado o se firmó con otra clave
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ mensaje: "Tu sesión venció o no es válida. Iniciá sesión de nuevo" });
    }
    // Solo el mensaje del error: nunca el token
    console.error("Error al comprobar la sesión:", error.message);
    res.status(500).json({ mensaje: "Error al comprobar la sesión" });
  }
};

// Permite seguir solo a los administradores. Va siempre después de autenticador,
// que ya dejó al usuario (con su rol actual) en req.usuario.
// 403: el usuario inició sesión, pero no tiene permiso.
export const esAdmin = (req, res, next) => {
  if (req.usuario.rol !== "admin") {
    return res.status(403).json({ mensaje: "No tenés permisos para realizar esta acción" });
  }
  next();
};

// Igual que autenticador, pero la sesión es opcional: lo usan las rutas que
// también sirven para invitados, como el carrito.
// Con una sesión válida deja al usuario en req.usuario. Sin sesión, o con un
// token vencido o alterado, sigue sin usuario (como invitado) en lugar de responder 401.
export const usuarioOpcional = async (req, res, next) => {
  try {
    const { token } = req.cookies;
    if (token) {
      const { id } = jwt.verify(token, process.env.JWT_SECRET);
      const usuario = await Usuario.findById(id);
      if (usuario?.verificado) {
        req.usuario = usuario;
      }
    }
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return next();
    }
    // Solo el mensaje del error: nunca el token
    console.error("Error al comprobar la sesión:", error.message);
    res.status(500).json({ mensaje: "Error al comprobar la sesión" });
  }
};
