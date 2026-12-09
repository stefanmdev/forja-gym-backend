import { enviarCorreo, escaparHtml } from "../config/mailer.js";

// Nombres para mostrar de cada plan (los mismos que usa el frontend)
const NOMBRES_PLAN = {
  "solo-musculacion": "Solo musculación",
  "solo-clases": "Solo clases",
  full: "Plan Full",
};

/*
  Responde automáticamente a quien consultó por un plan (lo pide la consigna)
  y, si EMAIL_GYM está definida, le avisa al gimnasio.
  Si falla la respuesta al usuario, lanza el error para que el controlador decida qué responder.

  Datos que recibe (la consulta ya guardada en la base):
  {
    nombreCompleto: "Lucía Pérez",
    email: "lucia@mail.com",
    telefono: "381 555 1234",
    plan: "full",
    mensaje: "¿Puedo empezar el lunes?", // "" si no escribió nada
  }
*/
export const enviarCorreosConsultaPlan = async ({ nombreCompleto, email, telefono, plan, mensaje }) => {
  const nombrePlan = NOMBRES_PLAN[plan];

  // 1- Respuesta automática al usuario
  await enviarCorreo({
    para: email,
    asunto: `Recibimos tu consulta por ${nombrePlan} - FORJA GYM`,
    texto: `Hola, ${nombreCompleto}:

Gracias por tu interés en el plan ${nombrePlan}. Próximamente nos vamos a contactar con vos para darte más información.

FORJA GYM`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
        <h2 style="color: #111;">¡Hola, ${escaparHtml(nombreCompleto)}!</h2>
        <p style="color: #444; font-size: 16px;">Gracias por tu interés en el plan <strong>${escaparHtml(nombrePlan)}</strong>.</p>
        <p style="color: #444; font-size: 16px;">Próximamente nos vamos a contactar con vos para darte más información.</p>
        <p style="color: #888; font-size: 13px;">FORJA GYM</p>
      </div>
    `,
  });

  // 2- Aviso interno al gimnasio (opcional: solo si EMAIL_GYM está definida).
  // Si falla, se registra el error sin interrumpir nada: la consulta ya está
  // guardada en la base y el usuario ya recibió la respuesta.
  if (process.env.EMAIL_GYM) {
    try {
      await enviarCorreo({
        para: process.env.EMAIL_GYM,
        asunto: `Nueva consulta por el plan ${nombrePlan}`,
        texto: `Nueva consulta desde la página del plan ${nombrePlan}.

Nombre: ${nombreCompleto}
Email: ${email}
Teléfono: ${telefono}

${mensaje || "Sin mensaje"}`,
      });
    } catch (error) {
      console.error("No se pudo enviar el aviso de consulta al gimnasio:", error.message);
    }
  }
};
