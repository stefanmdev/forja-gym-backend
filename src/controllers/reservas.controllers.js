import Clase from "../models/clase.js";
import { claseYaEmpezo, fechaDeHoy } from "../utils/fechaClase.js";

// GET /api/reservas: las clases que reservó el usuario y que todavía no empezaron,
// ordenadas y con la misma forma que las de GET /api/clases.
export const listarMisReservas = async (req, res) => {
  try {
    // Desde hoy en adelante: las reservas de días anteriores no se traen
    const clases = await Clase.find({
      inscriptos: req.usuario._id,
      fecha: { $gte: fechaDeHoy() },
    })
      .populate("servicio", "nombre")
      .sort({ fecha: 1, horario: 1 });

    // De las de hoy, se quitan las que ya empezaron
    const reservas = clases.filter((clase) => !claseYaEmpezo(clase.fecha, clase.horario));

    res.status(200).json({ reservas });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al intentar listar tus reservas" });
  }
};

// POST /api/reservas/:id: reserva un lugar en la clase para el usuario con sesión.
// El plan del usuario no restringe las reservas.
export const reservarClase = async (req, res) => {
  try {
    const idUsuario = req.usuario._id;

    // 1- La clase tiene que existir y no haber empezado
    const clase = await Clase.findById(req.params.id);
    if (!clase) {
      return res.status(404).json({ mensaje: "Clase no encontrada" });
    }
    if (claseYaEmpezo(clase.fecha, clase.horario)) {
      return res.status(400).json({ mensaje: "No se puede reservar una clase que ya empezó" });
    }

    // 2- Reservar en una sola operación: el usuario se agrega solo si todavía
    // no está inscripto y si queda cupo. Así, aunque lleguen dos reservas
    // al mismo tiempo, nunca se supera el cupo ni se duplica la reserva.
    const claseReservada = await Clase.findOneAndUpdate(
      {
        _id: clase._id,
        inscriptos: { $ne: idUsuario },
        $expr: { $lt: [{ $size: "$inscriptos" }, "$cupoMaximo"] },
      },
      { $push: { inscriptos: idUsuario } },
      { returnDocument: "after" },
    ).populate("servicio", "nombre");

    // 3- Si no se pudo reservar, se informa el motivo
    if (!claseReservada) {
      const yaReservada = await Clase.exists({
        _id: clase._id,
        inscriptos: idUsuario,
      });
      return res.status(409).json({
        mensaje: yaReservada ? "Ya reservaste esta clase" : "La clase no tiene cupos disponibles",
      });
    }

    res.status(201).json({
      mensaje: "Reserva realizada correctamente",
      clase: claseReservada,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al intentar reservar la clase" });
  }
};
