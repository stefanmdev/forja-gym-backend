import mongoose from "mongoose";
import Clase from "../models/clase.js";
import Servicio from "../models/servicio.js";

const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const formatoFecha = /^\d{4}-\d{2}-\d{2}$/;

export const crearClase = async (req, res) => {
  try {
    // Solo se toman los campos permitidos: inscriptos nunca llega desde el body
    const { servicio, profesor, fecha, horario, cupoMaximo } = req.body;

    const nuevaClase = await Clase.create({
      servicio,
      profesor,
      fecha,
      horario,
      cupoMaximo,
    });
    await nuevaClase.populate("servicio", "nombre");

    res.status(201).json({
      mensaje: "Clase creada correctamente",
      clase: nuevaClase,
    });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ mensaje: "Ocurrió un error al intentar crear la clase" });
  }
};

export const listarClases = async (req, res) => {
  try {
    const {
      termino,
      servicio,
      fecha,
      desde,
      pagina = "1",
      limite = "10",
    } = req.query;

    const paginaActual = Math.max(1, Number.parseInt(pagina, 10) || 1);
    const limiteNum = Math.min(
      100,
      Math.max(1, Number.parseInt(limite, 10) || 10),
    );
    const skip = (paginaActual - 1) * limiteNum;

    const filtro = {};

    // fecha: las clases de un día (reservas y dashboard).
    // desde: las clases a partir de un día (administración).
    if (typeof fecha === "string" && formatoFecha.test(fecha)) {
      filtro.fecha = fecha;
    } else if (typeof desde === "string" && formatoFecha.test(desde)) {
      filtro.fecha = { $gte: desde };
    }

    if (typeof servicio === "string" && mongoose.isObjectIdOrHexString(servicio)) {
      filtro.servicio = servicio;
    }

    // termino: busca por el nombre del servicio o por el profesor
    if (typeof termino === "string" && termino.trim()) {
      const regexTermino = new RegExp(escaparRegex(termino.trim()), "i");
      const idsServicios = await Servicio.distinct("_id", {
        nombre: regexTermino,
      });
      filtro.$or = [
        { profesor: regexTermino },
        { servicio: { $in: idsServicios } },
      ];
    }

    const [clases, cantidadClases] = await Promise.all([
      Clase.find(filtro)
        .populate("servicio", "nombre")
        .sort({ fecha: 1, horario: 1 })
        .skip(skip)
        .limit(limiteNum),
      Clase.countDocuments(filtro),
    ]);

    res.status(200).json({
      clases,
      cantidadClases,
      paginaActual,
      totalPaginas: Math.ceil(cantidadClases / limiteNum),
    });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ mensaje: "Ocurrió un error al intentar listar las clases" });
  }
};

export const claseBuscada = async (req, res) => {
  try {
    const clase = await Clase.findById(req.params.id).populate(
      "servicio",
      "nombre",
    );
    if (!clase) {
      return res.status(404).json({ mensaje: "Clase no encontrada" });
    }
    res.status(200).json(clase);
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ mensaje: "Ocurrió un error al intentar buscar la clase" });
  }
};

export const editarClase = async (req, res) => {
  try {
    const { servicio, profesor, fecha, horario, cupoMaximo } = req.body;

    const claseActual = await Clase.findById(req.params.id);
    if (!claseActual) {
      return res.status(404).json({ mensaje: "La clase no fue encontrada" });
    }

    // El cupo no puede quedar por debajo de las reservas que ya existen
    const cantidadInscriptos = claseActual.inscriptos.length;
    if (cupoMaximo < cantidadInscriptos) {
      return res.status(409).json({
        mensaje: `El cupo máximo no puede ser menor que la cantidad de inscriptos (${cantidadInscriptos})`,
      });
    }

    const claseEditada = await Clase.findByIdAndUpdate(
      req.params.id,
      { servicio, profesor, fecha, horario, cupoMaximo },
      { returnDocument: "after", runValidators: true },
    ).populate("servicio", "nombre");

    if (!claseEditada) {
      return res.status(404).json({ mensaje: "La clase no fue encontrada" });
    }

    res.status(200).json({
      mensaje: "Clase actualizada correctamente",
      clase: claseEditada,
    });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ mensaje: "Ocurrió un error al intentar editar la clase" });
  }
};

export const borrarClase = async (req, res) => {
  try {
    // Borra la clase solo si no tiene inscriptos, en una única operación
    const claseBorrada = await Clase.findOneAndDelete({
      _id: req.params.id,
      inscriptos: { $size: 0 },
    });

    if (!claseBorrada) {
      const claseExistente = await Clase.exists({ _id: req.params.id });
      if (!claseExistente) {
        return res
          .status(404)
          .json({ mensaje: "No se encontró la clase para eliminar" });
      }
      return res.status(409).json({
        mensaje:
          "No se puede eliminar una clase con usuarios inscriptos. Primero tienen que cancelar sus reservas",
      });
    }

    res.status(200).json({ mensaje: "La clase fue eliminada correctamente" });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ mensaje: "Ocurrió un error al intentar eliminar la clase" });
  }
};

// GET /api/clases/:id/inscriptos (solo administradores).
// Devuelve únicamente los datos de contacto de los usuarios inscriptos.
export const listarInscriptos = async (req, res) => {
  try {
    const clase = await Clase.findById(req.params.id).populate(
      "inscriptos",
      "nombre apellido email telefono",
    );

    if (!clase) {
      return res.status(404).json({ mensaje: "Clase no encontrada" });
    }

    res.status(200).json({ inscriptos: clase.inscriptos });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      mensaje: "Ocurrió un error al intentar listar los inscriptos de la clase",
    });
  }
};
