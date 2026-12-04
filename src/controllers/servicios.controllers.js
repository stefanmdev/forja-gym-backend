import Servicio, { IMAGEN_POR_DEFECTO } from "../models/servicio.js";
import {
  cloudinaryConfigurado,
  eliminarImagenCloudinary,
  subirImagenCloudinary,
} from "../config/cloudinary.js";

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
    if (!cloudinaryConfigurado()) {
      const error = new Error("Cloudinary no está configurado en el servidor");
      error.statusCode = 500;
      throw error;
    }
    const resultado = await subirImagenCloudinary(
      req.file.buffer,
      "forja-gym/servicios"
    );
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
    await eliminarImagenCloudinary(publicIdNuevo);

    if (error.code === 11000) {
      return res
        .status(409)
        .json({ mensaje: "Ya existe un servicio con ese nombre" });
    }
    if (error.statusCode) {
      return res.status(error.statusCode).json({ mensaje: error.message });
    }
    console.error(error);
    res.status(500).json({ mensaje: "Error al crear el servicio" });
  }
};

export const listarServicios = async (req, res) => {
  try {
    const { termino, pagina = "1", limite = "10", visibleEnHome } = req.query;

    const paginaActual = Math.max(1, Number.parseInt(pagina, 10) || 1);
    const limiteNum = Math.min(100, Math.max(1, Number.parseInt(limite, 10) || 10));

    const filtro = {};

    if (visibleEnHome === "true" || visibleEnHome === "false") {
      filtro.visibleEnHome = visibleEnHome === "true";
    }

    if (typeof termino === "string" && termino.trim()) {
      const regexTermino = new RegExp(escaparRegex(termino.trim()), "i");
      filtro.$or = [{ nombre: regexTermino }, { descripcion: regexTermino }];
    }

    const [cantidadServicios, servicios] = await Promise.all([
      Servicio.countDocuments(filtro),
      Servicio.find(filtro)
        .sort({ createdAt: -1 })
        .skip((paginaActual - 1) * limiteNum)
        .limit(limiteNum),
    ]);

    const totalPaginas = Math.ceil(cantidadServicios / limiteNum);

    res.status(200).json({
      cantidadServicios,
      paginaActual,
      totalPaginas,
      servicios,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al obtener los servicios" });
  }
};

export const obtenerServicioPorId = async (req, res) => {
  try {
    const servicio = await Servicio.findById(req.params.id);
    if (!servicio) {
      return res.status(404).json({ mensaje: "Servicio no encontrado" });
    }
    res.status(200).json(servicio);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al buscar el servicio" });
  }
};

export const editarServicio = async (req, res) => {
  let publicIdNuevo = null;

  try {
    const servicioActual = await Servicio.findById(req.params.id);
    if (!servicioActual) {
      return res.status(404).json({ mensaje: "Servicio no encontrado" });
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

    const servicioActualizado = await Servicio.findByIdAndUpdate(
      req.params.id,
      datosActualizados,
      { new: true, runValidators: true }
    );

    if (
      imagenCambio &&
      servicioActual.imagenPublicId &&
      servicioActual.imagenPublicId !== datosImagen.imagenPublicId
    ) {
      await eliminarImagenCloudinary(servicioActual.imagenPublicId);
    }

    res.status(200).json({
      mensaje: "Servicio actualizado correctamente",
      servicio: servicioActualizado,
    });
  } catch (error) {
    await eliminarImagenCloudinary(publicIdNuevo);

    if (error.code === 11000) {
      return res
        .status(409)
        .json({ mensaje: "Ya existe otro servicio con ese nombre" });
    }
    if (error.statusCode) {
      return res.status(error.statusCode).json({ mensaje: error.message });
    }
    console.error(error);
    res.status(500).json({ mensaje: "Error al editar el servicio" });
  }
};

export const borrarServicio = async (req, res) => {
  try {
    const servicioEliminado = await Servicio.findByIdAndDelete(req.params.id);
    if (!servicioEliminado) {
      return res.status(404).json({ mensaje: "Servicio no encontrado" });
    }

    await eliminarImagenCloudinary(servicioEliminado.imagenPublicId);

    res.status(200).json({ mensaje: "Servicio eliminado correctamente" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "Error al eliminar el servicio" });
  }
};
