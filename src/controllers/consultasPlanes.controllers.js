import ConsultaPlan from "../models/consultaPlan.js";
import { enviarCorreosConsultaPlan } from "../utils/correoConsultaPlan.js";

// POST /api/consultas-planes: guarda la consulta sobre un plan y responde
// automáticamente por correo. Es pública: no hace falta iniciar sesión.
export const crearConsultaPlan = async (req, res) => {
  try {
    // Se toman solo los campos permitidos: el resto del body se ignora
    const { nombreCompleto, email, telefono, plan, mensaje } = req.body;

    // 1- Guardar la consulta en la base
    const consulta = await ConsultaPlan.create({ nombreCompleto, email, telefono, plan, mensaje: mensaje || "" });

    // 2- Enviar los correos. Si fallan, la consulta ya quedó guardada y el
    // gimnasio la puede ver igual: se responde 201 con un aviso.
    try {
      await enviarCorreosConsultaPlan(consulta);
    } catch (error) {
      console.error("No se pudo enviar el correo de la consulta:", error.message);
      return res.status(201).json({
        mensaje: "Recibimos tu consulta, pero no pudimos enviarte la confirmación por correo. Próximamente nos vamos a contactar con vos.",
      });
    }

    res.status(201).json({ mensaje: "Recibimos tu consulta. Te enviamos una confirmación por correo y próximamente nos vamos a contactar con vos." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al enviar tu consulta. Intentá de nuevo más tarde" });
  }
};
