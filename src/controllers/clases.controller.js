import Clase from "../models/clase.model.js";

// 1. OBTENER TODAS LAS CLASES (con filtros opcionales por fecha o servicio)
export const obtenerClases = async (req, res) => {
  try {
    const { fecha, servicio } = req.query;
    const filtro = {};

    if (fecha) filtro.fecha = fecha;
    if (servicio) filtro.nombre = new RegExp(servicio, "i"); // Búsqueda flexible

    const clases = await Clase.find(filtro).populate("inscriptos", "nombre email");
    res.status(200).json(clases);
  } catch (error) {
    res.status(500).json({ mensaje: "Error al obtener las clases", error: error.message });
  }
};
