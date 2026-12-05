import { enviarCorreo, escaparHtml } from "../config/mailer.js";

/*
  Envía al usuario el código para verificar su correo.
  Se usa al registrarse y cuando pide un código nuevo.
  Si el envío falla, lanza el error para que el controlador decida qué responder.

  Datos que recibe:
  {
    nombre: "Lucía",
    email: "lucia@mail.com",
    codigo: "483920",
    minutos: 15, // minutos de validez del código (los define el controlador)
  }
*/
export const enviarCodigoVerificacion = async ({ nombre, email, codigo, minutos }) => {
  await enviarCorreo({
    para: email,
    asunto: "Tu código de verificación de FORJA GYM",
    texto: `Hola, ${nombre}:

Tu código para verificar tu cuenta de FORJA GYM es: ${codigo}

Vence en ${minutos} minutos. Si no creaste una cuenta en FORJA GYM, ignorá este correo.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
        <h2 style="color: #111; text-align: center;">¡Hola, ${escaparHtml(nombre)}!</h2>
        <p style="color: #444; font-size: 16px;">Usá este código para verificar tu cuenta de FORJA GYM:</p>
        <p style="background-color: #f4f4f4; padding: 15px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #111; border-radius: 4px;">${codigo}</p>
        <p style="color: #888; font-size: 13px; text-align: center;">Vence en ${minutos} minutos. Si no creaste una cuenta en FORJA GYM, ignorá este correo.</p>
      </div>
    `,
  });
};
