import nodemailer from "nodemailer";

const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM } = process.env;

// true solo si están todas las variables necesarias para enviar correos
const correoConfigurado = Boolean(
  SMTP_HOST && SMTP_PORT && SMTP_USER && SMTP_PASS && EMAIL_FROM,
);

if (!correoConfigurado) {
  console.warn(
    "Faltan variables SMTP o EMAIL_FROM: el servidor funciona, pero no puede enviar correos",
  );
}

// Único transporter de todo el backend: lo usan la confirmación de compra,
// la verificación de cuentas y cualquier otro correo del sistema.
const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: Number(SMTP_PORT),
  // El puerto 465 usa TLS desde el inicio; 587 y 2525 (Mailtrap) usan STARTTLS
  secure: Number(SMTP_PORT) === 465,
  auth: {
    user: SMTP_USER,
    pass: SMTP_PASS,
  },
});

// Envía un correo con el remitente del proyecto (EMAIL_FROM).
// Si falla, lanza el error para que quien la llame decida qué hacer.
export const enviarCorreo = async ({ para, asunto, texto, html }) => {
  if (!correoConfigurado) {
    throw new Error(
      "El envío de correos no está configurado: revisar las variables SMTP y EMAIL_FROM del .env",
    );
  }
  await transporter.sendMail({
    from: EMAIL_FROM,
    to: para,
    subject: asunto,
    text: texto,
    html,
  });
};

// Convierte los caracteres especiales para mostrar datos de forma segura
// dentro del HTML de un correo (evita que un nombre como "<b>Ana</b>" se
// interprete como código).
export const escaparHtml = (valor) =>
  String(valor)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

