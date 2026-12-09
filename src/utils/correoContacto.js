import { enviarCorreo, escaparHtml } from "../config/mailer.js";

// Escapa el texto y respeta los saltos de línea del mensaje dentro del HTML
const textoAHtml = (texto) => escaparHtml(texto).replaceAll("\n", "<br>");

/*
  Responde automáticamente a quien escribió desde el formulario de contacto
  y, si EMAIL_GYM está definida, le avisa al gimnasio.
  Si falla la respuesta al usuario, lanza el error para que el controlador decida qué responder.

  Datos que recibe (el mensaje ya guardado en la base):
  {
    nombreCompleto: "Martín Gómez",
    email: "martin@mail.com",
    telefono: "381 555 1234", // "" si no lo completó
    asunto: "Planes",
    mensaje: "Hola, quería saber...",
  }
*/
export const enviarCorreosContacto = async ({ nombreCompleto, email, telefono, asunto, mensaje }) => {
  // 1- Respuesta automática al usuario
  await enviarCorreo({
    para: email,
    asunto: "Recibimos tu mensaje - FORJA GYM",
    texto: `Hola, ${nombreCompleto}:

Recibimos tu mensaje sobre «${asunto}». Te vamos a responder a la brevedad.

Tu mensaje:
${mensaje}

FORJA GYM`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
        <h2 style="color: #111;">¡Hola, ${escaparHtml(nombreCompleto)}!</h2>
        <p style="color: #444; font-size: 16px;">Recibimos tu mensaje sobre <strong>${escaparHtml(asunto)}</strong>. Te vamos a responder a la brevedad.</p>
        <p style="color: #888; font-size: 13px;">Tu mensaje:</p>
        <p style="background-color: #f4f4f4; padding: 15px; color: #333; border-radius: 4px;">${textoAHtml(mensaje)}</p>
        <p style="color: #888; font-size: 13px;">FORJA GYM</p>
      </div>
    `,
  });

  // 2- Aviso interno al gimnasio (opcional: solo si EMAIL_GYM está definida).
  // Si falla, se registra el error sin interrumpir nada: el mensaje ya está
  // guardado en la base y el usuario ya recibió la respuesta.
  if (process.env.EMAIL_GYM) {
    try {
      await enviarCorreo({
        para: process.env.EMAIL_GYM,
        asunto: `Nuevo mensaje de contacto: ${asunto}`,
        texto: `Nuevo mensaje desde el formulario de contacto.

Nombre: ${nombreCompleto}
Email: ${email}
Teléfono: ${telefono || "No lo completó"}
Asunto: ${asunto}

${mensaje}`,
      });
    } catch (error) {
      console.error("No se pudo enviar el aviso de contacto al gimnasio:", error.message);
    }
  }
};
