import Contacto from "../models/contacto.js";
import { enviarCorreosContacto } from "../utils/correoContacto.js";

// POST /api/contacto: guarda el mensaje del formulario de contacto y envía los correos.
// Es pública: no hace falta iniciar sesión para escribirle al gimnasio.
export const enviarMensajeContacto = async (req, res) => {
  try {
    // Se toman solo los campos permitidos: el resto del body se ignora
    const { nombreCompleto, email, telefono, asunto, mensaje } = req.body;

    // 1- Guardar el mensaje en la base
    const contacto = await Contacto.create({ nombreCompleto, email, telefono: telefono || "", asunto, mensaje });

    // 2- Enviar los correos. Si fallan, el mensaje ya quedó guardado y el
    // gimnasio lo puede ver igual: se responde 201 con un aviso.
    try {
      await enviarCorreosContacto(contacto);
    } catch (error) {
      console.error("No se pudo enviar el correo de contacto:", error.message);
      return res.status(201).json({
        mensaje: "Recibimos tu mensaje, pero no pudimos enviarte la confirmación por correo. Te vamos a responder a la brevedad.",
      });
    }

    res.status(201).json({ mensaje: "Recibimos tu mensaje. Te enviamos una confirmación por correo y te vamos a responder a la brevedad." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al enviar tu mensaje. Intentá de nuevo más tarde" });
  }
};
