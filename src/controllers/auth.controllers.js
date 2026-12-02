import Usuario from "../models/usuario.js";

export const registrarUsuario = async (req, res) => {
  try {
    // Se toman solo los campos permitidos. Si el body trae "rol" o
    // "planVigenteHasta", se ignoran y quedan los valores por defecto.
    const { nombre, apellido, email, telefono, plan, password } = req.body;

    const usuarioExistente = await Usuario.findOne({ email });
    if (usuarioExistente) {
      return res.status(409).json({ mensaje: "El email ya está registrado" });
    }

    const nuevoUsuario = await Usuario.create({
      nombre,
      apellido,
      email,
      telefono,
      plan,
      password,
    });

    // El modelo quita la contraseña al convertir el usuario a JSON
    res.status(201).json({
      mensaje: "Usuario registrado correctamente",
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
