import Clase from "../models/clase.js";

// 1. OBTENER TODAS LAS CLASES (con filtros opcionales por fecha o servicio)
export const obtenerClases = async (req, res) => {
  try {
    const { fecha, servicio } = req.query;
    const filtro = {};

    if (fecha) filtro.fecha = fecha;
    if (servicio) filtro.servicio = servicio;

    const clases = await Clase.find(filtro).populate("servicio", "nombre");
    res.status(200).json(clases);
  } catch (error) {
    res.status(500).json({ mensaje: "Error al obtener las clases", error: error.message });
  }
};

// 2. OBTENER UNA CLASE POR ID
export const obtenerClasePorId = async (req, res) => {
  try {
    const { id } = req.params;
    const clase = await Clase.findById(id).populate("servicio", "nombre");

    if (!clase) {
      return res.status(404).json({ mensaje: "Clase no encontrada" });
    }

    res.status(200).json(clase);
  } catch (error) {
    res.status(500).json({ mensaje: "Error al obtener la clase", error: error.message });
  }
};

// 3. CREAR UNA NUEVA CLASE (Admin)
export const crearClase = async (req, res) => {
  try {
    const { servicio, profesor, fecha, horario, cupoMaximo } = req.body;

    const nuevaClase = new Clase({
      servicio,
      profesor,
      fecha,
      horario,
      cupoMaximo: cupoMaximo || 20,
    });

    const claseGuardada = await nuevaClase.save();
    res.status(201).json(claseGuardada);
  } catch (error) {
    res.status(400).json({ mensaje: "Error al crear la clase", error: error.message });
  }
};

// 4. ACTUALIZAR UNA CLASE (Admin)
export const actualizarClase = async (req, res) => {
  try {
    const { id } = req.params;
    const claseActualizada = await Clase.findByIdAndUpdate(id, req.body, { new: true });

    if (!claseActualizada) {
      return res.status(404).json({ mensaje: "Clase no encontrada para actualizar" });
    }

    res.status(200).json(claseActualizada);
  } catch (error) {
    res.status(400).json({ mensaje: "Error al actualizar la clase", error: error.message });
  }
};

// 5. ELIMINAR UNA CLASE (Admin)
export const eliminarClase = async (req, res) => {
  try {
    const { id } = req.params;
    const claseEliminada = await Clase.findByIdAndDelete(id);

    if (!claseEliminada) {
      return res.status(404).json({ mensaje: "Clase no encontrada para eliminar" });
    }

    res.status(200).json({ mensaje: "Clase eliminada correctamente" });
  } catch (error) {
    res.status(500).json({ mensaje: "Error al eliminar la clase", error: error.message });
  }
};
