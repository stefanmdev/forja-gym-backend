import { randomInt } from "node:crypto";
import Usuario from "../models/usuario.js";
import { enviarCodigoVerificacion } from "../utils/correoVerificacion.js";

// Minutos de validez del código de verificación
const MINUTOS_CODIGO = 15;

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
