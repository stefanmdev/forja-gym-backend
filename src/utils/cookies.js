// Opciones comunes de las cookies del sistema (sesión y carrito de invitado).
// Para borrar una cookie hay que usar las mismas opciones con las que se creó.
export const opcionesCookie = {
  httpOnly: true, // el JavaScript del navegador no la puede leer
  secure: process.env.NODE_ENV === "production", // en producción, solo viaja por HTTPS
  sameSite: "lax", // con el proxy de Netlify, el frontend y la API son del mismo sitio
};
