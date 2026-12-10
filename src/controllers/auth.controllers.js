import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Usuario from "../models/usuario.js";
import { opcionesCookie } from "../utils/cookies.js";
import { enviarCodigoVerificacion } from "../utils/correoVerificacion.js";
import { unirCarritoInvitado } from "../utils/unirCarrito.js";

// Minutos de validez del código de verificación
const MINUTOS_CODIGO = 15;
// Segundos que hay que esperar entre un envío del código y el siguiente
const SEGUNDOS_ENTRE_ENVIOS = 60;

// Genera un código de 6 dígitos con una función segura de Node.js.
// randomInt no incluye el máximo: devuelve un número de 100000 a 999999.
const generarCodigo = () => randomInt(100000, 1000000).toString();

export const registrarUsuario = async (req, res) => {
  try {
    // Se toman solo los campos permitidos. Si el body trae "rol" o
    // "planVigenteHasta", se ignoran y quedan los valores por defecto.
    const { nombre, apellido, email, telefono, plan, password } = req.body;

    const usuarioExistente = await Usuario.findOne({ email });
    if (usuarioExistente) {
      return res.status(409).json({ mensaje: "El email ya está registrado" });
    }

    // El código se guarda junto con su vencimiento y la fecha de envío
    // (que después sirve para esperar 60 segundos antes de pedir otro).
    const codigo = generarCodigo();
    const nuevoUsuario = await Usuario.create({
      nombre,
      apellido,
      email,
      telefono,
      plan,
      password,
      codigoVerificacion: codigo,
      codigoVence: new Date(Date.now() + MINUTOS_CODIGO * 60 * 1000),
      codigoEnviadoEn: new Date(),
    });

    // Si el correo falla, la cuenta ya está creada: se avisa y el usuario
    // puede pedir un código nuevo. En el log nunca se muestra el código.
    try {
      await enviarCodigoVerificacion({
        nombre: nuevoUsuario.nombre,
        email: nuevoUsuario.email,
        codigo,
        minutos: MINUTOS_CODIGO,
      });
    } catch (error) {
      console.error("No se pudo enviar el código de verificación:", error.message);
      return res.status(201).json({
        mensaje: "Tu cuenta se creó, pero no pudimos enviar el código de verificación. Pedí uno nuevo en un minuto.",
        usuario: nuevoUsuario,
      });
    }

    // El modelo quita la contraseña al convertir el usuario a JSON
    res.status(201).json({
      mensaje: `Usuario registrado. Te enviamos un código de verificación a tu correo, que vence en ${MINUTOS_CODIGO} minutos.`,
      usuario: nuevoUsuario,
    });
  } catch (error) {
    // 11000: email duplicado detectado por el índice único de MongoDB
    // (por ejemplo, si llegan dos registros iguales al mismo tiempo)
    if (error.code === 11000) {
      return res.status(409).json({ mensaje: "El email ya está registrado" });
    }
    console.error(error);
    res.status(500).json({ mensaje: "Error al registrar el usuario" });
  }
};

export const verificarCorreo = async (req, res) => {
  try {
    const { email, codigo } = req.body;

    // 1- Buscar al usuario. Los datos del código tienen select: false,
    // así que se piden explícitamente.
    const usuario = await Usuario.findOne({ email }).select("+codigoVerificacion +codigoVence");

    // Si el email no existe se responde lo mismo que con un código incorrecto,
    // para no revelar qué emails están registrados.
    if (!usuario) {
      return res.status(400).json({ mensaje: "El email o el código no son correctos" });
    }

    // 2- Comprobar que la cuenta todavía no esté verificada
    if (usuario.verificado) {
      return res.status(400).json({ mensaje: "Esta cuenta ya fue verificada. Ya podés iniciar sesión" });
    }

    // 3- Comprobar que el código siga vigente
    if (!usuario.codigoVence || usuario.codigoVence < new Date()) {
      return res.status(400).json({ mensaje: "El código venció. Pedí uno nuevo" });
    }

    // 4- Comprobar que el código sea el que se envió por correo
    if (usuario.codigoVerificacion !== codigo) {
      return res.status(400).json({ mensaje: "El email o el código no son correctos" });
    }

    // 5- Verificar la cuenta y borrar los datos temporales del código
    await Usuario.findByIdAndUpdate(usuario._id, {
      $set: { verificado: true },
      $unset: { codigoVerificacion: 1, codigoVence: 1, codigoEnviadoEn: 1 },
    });

    res.status(200).json({ mensaje: "Tu correo fue verificado. Ya podés iniciar sesión" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al verificar el correo" });
  }
};

export const reenviarCodigo = async (req, res) => {
  try {
    const { email } = req.body;

    // Se responde lo mismo si el email no existe y si el código se envió,
    // para no revelar qué emails están registrados.
    const mensajeEnviado = `Si el email está registrado y no fue verificado, te enviamos un código nuevo que vence en ${MINUTOS_CODIGO} minutos.`;

    // 1- Buscar al usuario. La fecha del último envío tiene select: false,
    // así que se pide explícitamente.
    const usuario = await Usuario.findOne({ email }).select("+codigoEnviadoEn");
    if (!usuario) {
      return res.status(200).json({ mensaje: mensajeEnviado });
    }

    // 2- Comprobar que la cuenta todavía no esté verificada
    if (usuario.verificado) {
      return res.status(400).json({ mensaje: "Esta cuenta ya fue verificada. Ya podés iniciar sesión" });
    }

    // 3- Comprobar que pasaron 60 segundos desde el último envío.
    // Los usuarios anteriores a la verificación no tienen fecha de envío.
    if (usuario.codigoEnviadoEn) {
      const segundosDesdeEnvio = (Date.now() - usuario.codigoEnviadoEn.getTime()) / 1000;
      if (segundosDesdeEnvio < SEGUNDOS_ENTRE_ENVIOS) {
        const segundosRestantes = Math.ceil(SEGUNDOS_ENTRE_ENVIOS - segundosDesdeEnvio);
        return res.status(429).json({ mensaje: `Esperá ${segundosRestantes} segundos antes de pedir otro código` });
      }
    }

    // 4- Guardar un código nuevo. Reemplaza al anterior, que deja de servir.
    const codigo = generarCodigo();
    await Usuario.findByIdAndUpdate(usuario._id, {
      codigoVerificacion: codigo,
      codigoVence: new Date(Date.now() + MINUTOS_CODIGO * 60 * 1000),
      codigoEnviadoEn: new Date(),
    });

    // 5- Enviar el código por correo. En el log nunca se muestra el código.
    try {
      await enviarCodigoVerificacion({
        nombre: usuario.nombre,
        email: usuario.email,
        codigo,
        minutos: MINUTOS_CODIGO,
      });
    } catch (error) {
      console.error("No se pudo enviar el código de verificación:", error.message);
      return res.status(500).json({ mensaje: "No pudimos enviar el código. Intentá de nuevo en un minuto" });
    }

    res.status(200).json({ mensaje: mensajeEnviado });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al reenviar el código de verificación" });
  }
};

export const iniciarSesion = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Se responde lo mismo si el email no existe y si la contraseña no coincide,
    // para no revelar qué emails están registrados.
    const mensajeCredenciales = "El email o la contraseña no son correctos";

    // 1- Buscar al usuario. La contraseña tiene select: false,
    // así que se pide explícitamente.
    const usuario = await Usuario.findOne({ email }).select("+password");
    if (!usuario) {
      return res.status(401).json({ mensaje: mensajeCredenciales });
    }

    // 2- Comparar la contraseña con el hash guardado
    const passwordCorrecta = await bcrypt.compare(password, usuario.password);
    if (!passwordCorrecta) {
      return res.status(401).json({ mensaje: mensajeCredenciales });
    }

    // 3- Comprobar que la cuenta esté verificada. Se hace después de la
    // contraseña, para que solo el dueño de la cuenta sepa que le falta.
    if (!usuario.verificado) {
      return res.status(403).json({ mensaje: "Tenés que verificar tu correo antes de iniciar sesión" });
    }

    // 4- Generar el token. Lleva solo el id: el rol y los demás datos
    // se buscan en la base cada vez que se use la sesión.
    const token = jwt.sign({ id: usuario._id }, process.env.JWT_SECRET, { expiresIn: "1h" });

    // 5- Guardar el token en una cookie httpOnly. No viaja en el body.
    res.cookie("token", token, {
      ...opcionesCookie,
      maxAge: 60 * 60 * 1000, // 1 hora en milisegundos, igual que el token
    });

    // 6- Si el navegador tenía un carrito de invitado, se une al del usuario.
    // La cookie se borra solo si la unión terminó bien. Si falla, la sesión
    // se inicia igual y el carrito del invitado queda guardado como estaba.
    const { carritoInvitado } = req.cookies;
    if (typeof carritoInvitado === "string" && carritoInvitado) {
      try {
        await unirCarritoInvitado(carritoInvitado, usuario._id);
        res.clearCookie("carritoInvitado", opcionesCookie);
      } catch (error) {
        console.error("Error al unir el carrito del invitado:", error.message);
      }
    }

    // El modelo quita la contraseña al convertir el usuario a JSON
    res.status(200).json({ mensaje: "Sesión iniciada correctamente", usuario });
  } catch (error) {
    // Solo el mensaje del error: nunca el body, la contraseña ni el token
    console.error("Error al iniciar sesión:", error.message);
    res.status(500).json({ mensaje: "Error al iniciar sesión" });
  }
};

// Devuelve el usuario de la sesión. El autenticador ya lo buscó en la base,
// así que no hace falta otra consulta. El frontend lo usa para recuperar la sesión.
export const obtenerPerfil = (req, res) => {
  // El modelo quita la contraseña y los datos del código al convertir a JSON
  res.status(200).json({ usuario: req.usuario });
};

// Cierra la sesión borrando la cookie del token. Se usan las mismas opciones
// que al crearla: si no coinciden, el navegador no la borra.
// Responde 200 aunque no haya sesión, así el frontend siempre puede limpiar su estado.
export const cerrarSesion = (req, res) => {
  res.clearCookie("token", opcionesCookie);
  res.status(200).json({ mensaje: "Sesión cerrada correctamente" });
};
