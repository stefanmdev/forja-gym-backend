import Servicio from "../models/servicio.js";
import Clase from "../models/clase.js";
import { subirImagen } from "../utils/subirImagen.js";
import { parsearBooleano } from "../utils/parsearCampos.js";

// Evita que los caracteres especiales de una búsqueda se interpreten como expresión regular
const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Busca un servicio con el mismo nombre sin distinguir mayúsculas de minúsculas.
// Al editar se excluye el propio servicio.
const buscarServicioPorNombre = (nombre, idExcluido = null) => {
  const filtro = {
    nombre: { $regex: `^${escaparRegex(nombre.trim())}$`, $options: "i" },
  };
  if (idExcluido) {
    filtro._id = { $ne: idExcluido };
  }
  return Servicio.findOne(filtro);
};

export const crearServicio = async (req, res) => {
  try {
    const { nombre, descripcion, visibleEnHome } = req.body;
    const visibleEnHomeParseado = parsearBooleano(visibleEnHome);

    const servicioExistente = await buscarServicioPorNombre(nombre);
    if (servicioExistente) {
      return res.status(409).json({ mensaje: "Ya existe un servicio con ese nombre" });
    }

    // Si se adjuntó una imagen, se sube a Cloudinary; si no, queda "" y el frontend muestra su imagen de respaldo
    let urlImagen = "";
    if (req.file) {
      // Si Cloudinary falla, no se guarda nada: se responde 502 con un mensaje claro
      // y, en una edición, el servicio conserva su imagen anterior.
      try {
        const resultado = await subirImagen(req.file.buffer, "forja-gym/servicios");
        urlImagen = resultado.secure_url;
      } catch (error) {
        console.error("Error al subir la imagen del servicio a Cloudinary:", error.message);
        return res.status(502).json({ mensaje: "No se pudo subir la imagen. Intentá de nuevo más tarde" });
      }
    }

    const nuevoServicio = await Servicio.create({
      nombre,
      descripcion,
      imagen: urlImagen,
      ...(visibleEnHomeParseado !== undefined ? { visibleEnHome: visibleEnHomeParseado } : {}),
    });

    res.status(201).json({
      mensaje: "Servicio creado correctamente",
      servicio: nuevoServicio,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ mensaje: "Ya existe un servicio con ese nombre" });
    }
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al intentar crear un servicio" });
  }
};

export const listarServicios = async (req, res) => {
  try {
    const { termino, pagina = "1", limite = "10", visibleEnHome } = req.query;

    const paginaActual = Math.max(1, Number.parseInt(pagina, 10) || 1);
    const limiteNum = Math.min(100, Math.max(1, Number.parseInt(limite, 10) || 10));
    const skip = (paginaActual - 1) * limiteNum;

    const filtro = {};

    if (visibleEnHome === "true" || visibleEnHome === "false") {
      filtro.visibleEnHome = visibleEnHome === "true";
    }

    if (typeof termino === "string" && termino.trim()) {
      const regexTermino = new RegExp(escaparRegex(termino.trim()), "i");
      filtro.$or = [{ nombre: regexTermino }, { descripcion: regexTermino }];
    }

    const [servicios, cantidadServicios] = await Promise.all([Servicio.find(filtro).sort({ createdAt: -1 }).skip(skip).limit(limiteNum), Servicio.countDocuments(filtro)]);

    res.status(200).json({
      servicios,
      cantidadServicios,
      paginaActual,
      totalPaginas: Math.ceil(cantidadServicios / limiteNum),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al intentar listar los servicios" });
  }
};

export const servicioBuscado = async (req, res) => {
  try {
    const servicio = await Servicio.findById(req.params.id);
    if (!servicio) {
      return res.status(404).json({ mensaje: "Servicio no encontrado" });
    }
    res.status(200).json(servicio);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al intentar buscar un servicio" });
  }
};

export const borrarServicio = async (req, res) => {
  try {
    const servicio = await Servicio.findById(req.params.id);
    if (!servicio) {
      return res.status(404).json({ mensaje: "No se encontró el servicio para borrar" });
    }

    // Cada clase pertenece a un servicio: si se borrara, sus clases quedarían sin
    // servicio y el listado de clases y las reservas no podrían mostrar su nombre
    const tieneClases = await Clase.exists({ servicio: servicio._id });
    if (tieneClases) {
      return res.status(409).json({
        mensaje: "No se puede borrar un servicio que tiene clases. Primero eliminá sus clases",
      });
    }

    await servicio.deleteOne();
    res.status(200).json({ mensaje: "El servicio fue borrado correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al intentar borrar un servicio" });
  }
};

export const editarServicio = async (req, res) => {
  try {
    const { nombre, descripcion, visibleEnHome } = req.body;
    const visibleEnHomeParseado = parsearBooleano(visibleEnHome);

    const servicioActual = await Servicio.findById(req.params.id);
    if (!servicioActual) {
      return res.status(404).json({ mensaje: "El servicio no fue encontrado" });
    }

    const duplicado = await buscarServicioPorNombre(nombre, req.params.id);
    if (duplicado) {
      return res.status(409).json({ mensaje: "Ya existe otro servicio con ese nombre" });
    }

    // Si llega un archivo nuevo se sube a Cloudinary; si no, se conserva la imagen actual
    let urlImagen = servicioActual.imagen || "";
    if (req.file) {
      // Si Cloudinary falla, no se guarda nada: se responde 502 con un mensaje claro
      // y, en una edición, el servicio conserva su imagen anterior.
      try {
        const resultado = await subirImagen(req.file.buffer, "forja-gym/servicios");
        urlImagen = resultado.secure_url;
      } catch (error) {
        console.error("Error al subir la imagen del servicio a Cloudinary:", error.message);
        return res.status(502).json({ mensaje: "No se pudo subir la imagen. Intentá de nuevo más tarde" });
      }
    }

    const datosActualizados = {
      nombre,
      descripcion,
      imagen: urlImagen,
      ...(visibleEnHomeParseado !== undefined ? { visibleEnHome: visibleEnHomeParseado } : {}),
    };

    const servicioEditado = await Servicio.findByIdAndUpdate(req.params.id, datosActualizados, { returnDocument: "after", runValidators: true });

    res.status(200).json({
      mensaje: "Servicio actualizado correctamente",
      servicio: servicioEditado,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ mensaje: "Ya existe otro servicio con ese nombre" });
    }
    console.error(error);
    res.status(500).json({ mensaje: "Ocurrió un error al intentar editar un servicio" });
  }
};
