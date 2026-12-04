import Servicio, { IMAGEN_POR_DEFECTO } from "../models/servicio.js";
import subirImagenACloudinary, {
  eliminarImagenDeCloudinary,
} from "../utils/subirImagen.js";

const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buscarServicioPorNombre = (nombre, idExcluido = null) => {
  const filtro = {
    nombre: { $regex: `^${escaparRegex(nombre.trim())}$`, $options: "i" },
  };
  if (idExcluido) {
    filtro._id = { $ne: idExcluido };
  }
  return Servicio.findOne(filtro);
};

const procesarImagenSubida = async (req) => {
  if (req.file) {
    const resultado = await subirImagenACloudinary(req.file.buffer);
    return {
      imagen: resultado.secure_url,
      imagenPublicId: resultado.public_id,
      subidaNueva: true,
    };
  }

  if (typeof req.body.imagen === "string" && req.body.imagen.trim()) {
    return {
      imagen: req.body.imagen.trim(),
      imagenPublicId: null,
      subidaNueva: false,
    };
  }

  return null;
};

export const crearServicio = async (req, res) => {
  let publicIdNuevo = null;

  try {
    const { nombre, descripcion, visibleEnHome } = req.body;

    const servicioExistente = await buscarServicioPorNombre(nombre);
    if (servicioExistente) {
      return res
        .status(409)
        .json({ mensaje: "Ya existe un servicio con ese nombre" });
    }

    const datosImagen = await procesarImagenSubida(req);
    if (datosImagen?.subidaNueva) {
      publicIdNuevo = datosImagen.imagenPublicId;
    }

    const nuevoServicio = await Servicio.create({
      nombre,
      descripcion,
      imagen: datosImagen?.imagen ?? IMAGEN_POR_DEFECTO,
      imagenPublicId: datosImagen?.imagenPublicId ?? null,
      ...(visibleEnHome !== undefined ? { visibleEnHome } : {}),
    });

    res.status(201).json({
      mensaje: "Servicio creado correctamente",
      servicio: nuevoServicio,
    });
  } catch (error) {
    await eliminarImagenDeCloudinary(publicIdNuevo);

    if (error.code === 11000) {
      return res
        .status(409)
        .json({ mensaje: "Ya existe un servicio con ese nombre" });
    }
    if (error.statusCode) {
      return res.status(error.statusCode).json({ mensaje: error.message });
    }
    console.error(error);
    res
      .status(500)
      .json({ mensaje: "Ocurrió un error al intentar crear un servicio" });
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

    const [servicios, cantidadServicios] = await Promise.all([
      Servicio.find(filtro).sort({ createdAt: -1 }).skip(skip).limit(limiteNum),
      Servicio.countDocuments(filtro),
    ]);

    res.status(200).json({
      servicios,
      cantidadServicios,
      paginaActual,
      totalPaginas: Math.ceil(cantidadServicios / limiteNum),
    });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ mensaje: "Ocurrió un error al intentar listar los servicios" });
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
    res
      .status(500)
      .json({ mensaje: "Ocurrió un error al intentar buscar un servicio" });
  }
};

export const borrarServicio = async (req, res) => {
  try {
    const servicioBorrado = await Servicio.findByIdAndDelete(req.params.id);
    if (!servicioBorrado) {
      return res
        .status(404)
        .json({ mensaje: "No se encontró el servicio para borrar" });
    }

    await eliminarImagenDeCloudinary(servicioBorrado.imagenPublicId);

    res.status(200).json({ mensaje: "El servicio fue borrado correctamente" });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ mensaje: "Ocurrió un error al intentar borrar un servicio" });
  }
};

export const editarServicio = async (req, res) => {
  let publicIdNuevo = null;

  try {
    const servicioActual = await Servicio.findById(req.params.id);
    if (!servicioActual) {
      return res.status(404).json({ mensaje: "El servicio no fue encontrado" });
    }

    const { nombre, descripcion, visibleEnHome } = req.body;

    const duplicado = await buscarServicioPorNombre(nombre, req.params.id);
    if (duplicado) {
      return res
        .status(409)
        .json({ mensaje: "Ya existe otro servicio con ese nombre" });
    }

    const datosActualizados = {
      nombre,
      descripcion,
    };

    if (visibleEnHome !== undefined) {
      datosActualizados.visibleEnHome = visibleEnHome;
    }

    const datosImagen = await procesarImagenSubida(req);
    const imagenCambio =
      datosImagen &&
      (datosImagen.subidaNueva || datosImagen.imagen !== servicioActual.imagen);

    if (imagenCambio) {
      datosActualizados.imagen = datosImagen.imagen;
      datosActualizados.imagenPublicId = datosImagen.imagenPublicId;
      if (datosImagen.subidaNueva) {
        publicIdNuevo = datosImagen.imagenPublicId;
      }
    }

    const servicioEditado = await Servicio.findByIdAndUpdate(
      req.params.id,
      datosActualizados,
      { new: true, runValidators: true }
    );

    if (
      imagenCambio &&
      servicioActual.imagenPublicId &&
      servicioActual.imagenPublicId !== datosImagen.imagenPublicId
    ) {
      await eliminarImagenDeCloudinary(servicioActual.imagenPublicId);
    }

    res.status(200).json({
      mensaje: "Servicio actualizado correctamente",
      servicio: servicioEditado,
    });
  } catch (error) {
    await eliminarImagenDeCloudinary(publicIdNuevo);

    if (error.code === 11000) {
      return res
        .status(409)
        .json({ mensaje: "Ya existe otro servicio con ese nombre" });
    }
    if (error.statusCode) {
      return res.status(error.statusCode).json({ mensaje: error.message });
    }
    console.error(error);
    res
      .status(500)
      .json({ mensaje: "Ocurrió un error al intentar editar un servicio" });
  }
};
