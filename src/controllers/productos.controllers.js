import Producto, { CATEGORIAS_PRODUCTO } from "../models/producto.js";
import { subirImagen } from "../utils/subirImagen.js";
import { parsearBooleano, parsearNumero } from "../utils/parsearCampos.js";

const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buscarProductoPorNombre = (nombre, idExcluido = null) => {
  const filtro = {
    nombre: { $regex: `^${escaparRegex(nombre.trim())}$`, $options: "i" },
  };
  if (idExcluido) {
    filtro._id = { $ne: idExcluido };
  }
  return Producto.findOne(filtro);
};

export const crearProducto = async (req, res) => {
  try {
    const {
      nombre,
      descripcion,
      precio,
      stock,
      categoria,
      destacado,
      activo,
    } = req.body;

    // Convertir campos numéricos y booleanos que llegan como string desde FormData
    const precioParseado = parsearNumero(precio);
    const stockParseado = parsearNumero(stock);
    const destacadoParseado = parsearBooleano(destacado);
    const activoParseado = parsearBooleano(activo);

    const productoExistente = await buscarProductoPorNombre(nombre);
    if (productoExistente) {
      return res
        .status(409)
        .json({ mensaje: "Ya existe un producto con ese nombre" });
    }

    // Si se adjuntó una imagen, se sube a Cloudinary; si no, queda "" para el placeholder
    let urlImagen = "";
    if (req.file) {
      const resultado = await subirImagen(req.file.buffer, "forja-gym/productos");
      urlImagen = resultado.secure_url;
    }

    const nuevoProducto = await Producto.create({
      nombre,
      descripcion,
      precio: precioParseado,
      ...(stockParseado !== undefined ? { stock: stockParseado } : {}),
      categoria,
      imagen: urlImagen,
      ...(destacadoParseado !== undefined ? { destacado: destacadoParseado } : {}),
      ...(activoParseado !== undefined ? { activo: activoParseado } : {}),
    });

    res.status(201).json({
      mensaje: "Producto creado correctamente",
      producto: nuevoProducto,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(409)
        .json({ mensaje: "Ya existe un producto con ese nombre" });
    }
    console.error(error);
    res
      .status(500)
      .json({ mensaje: "Ocurrió un error al intentar crear un producto" });
  }
};

export const listarProductos = async (req, res) => {
  try {
    const { termino, categoria, pagina = "1", limite = "10", destacado, activo } = req.query;

    const paginaActual = Math.max(1, Number.parseInt(pagina, 10) || 1);
    const limiteNum = Math.min(
      100,
      Math.max(1, Number.parseInt(limite, 10) || 10),
    );
    const skip = (paginaActual - 1) * limiteNum;

    const filtro = {};

    if (destacado === "true" || destacado === "false") {
      filtro.destacado = destacado === "true";
    }

    if (activo === "true" || activo === "false") {
      filtro.activo = activo === "true";
    }

    if (CATEGORIAS_PRODUCTO.includes(categoria)) {
      filtro.categoria = categoria;
    }

    if (typeof termino === "string" && termino.trim()) {
      const regexTermino = new RegExp(escaparRegex(termino.trim()), "i");
      filtro.$or = [{ nombre: regexTermino }, { categoria: regexTermino }];
    }

    const [productos, cantidadProductos] = await Promise.all([
      Producto.find(filtro).sort({ createdAt: -1 }).skip(skip).limit(limiteNum),
      Producto.countDocuments(filtro),
    ]);

    res.status(200).json({
      productos,
      cantidadProductos,
      paginaActual,
      totalPaginas: Math.ceil(cantidadProductos / limiteNum),
    });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ mensaje: "Ocurrió un error al intentar listar los productos" });
  }
};

export const obtenerProductoPorId = async (req, res) => {
  try {
    const producto = await Producto.findById(req.params.id);
    if (!producto) {
      return res.status(404).json({ mensaje: "Producto no encontrado" });
    }
    res.status(200).json(producto);
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ mensaje: "Ocurrió un error al intentar buscar un producto" });
  }
};

export const editarProducto = async (req, res) => {
  try {
    const {
      nombre,
      descripcion,
      precio,
      stock,
      categoria,
      destacado,
      activo,
    } = req.body;

    // Convertir campos numéricos y booleanos que llegan como string desde FormData
    const precioParseado = parsearNumero(precio);
    const stockParseado = parsearNumero(stock);
    const destacadoParseado = parsearBooleano(destacado);
    const activoParseado = parsearBooleano(activo);

    const productoActual = await Producto.findById(req.params.id);
    if (!productoActual) {
      return res.status(404).json({ mensaje: "El producto no fue encontrado" });
    }

    const duplicado = await buscarProductoPorNombre(nombre, req.params.id);
    if (duplicado) {
      return res
        .status(409)
        .json({ mensaje: "Ya existe otro producto con ese nombre" });
    }

    // Si llega un archivo nuevo se sube a Cloudinary; si no, se conserva la imagen actual
    let urlImagen = productoActual.imagen || "";
    if (req.file) {
      const resultado = await subirImagen(req.file.buffer, "forja-gym/productos");
      urlImagen = resultado.secure_url;
    }

    const datosActualizados = {
      nombre,
      descripcion,
      precio: precioParseado,
      ...(stockParseado !== undefined ? { stock: stockParseado } : {}),
      categoria,
      imagen: urlImagen,
      ...(destacadoParseado !== undefined ? { destacado: destacadoParseado } : {}),
      ...(activoParseado !== undefined ? { activo: activoParseado } : {}),
    };

    const productoEditado = await Producto.findByIdAndUpdate(
      req.params.id,
      datosActualizados,
      { returnDocument: "after", runValidators: true },
    );

    res.status(200).json({
      mensaje: "Producto actualizado correctamente",
      producto: productoEditado,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(409)
        .json({ mensaje: "Ya existe otro producto con ese nombre" });
    }
    console.error(error);
    res
      .status(500)
      .json({ mensaje: "Ocurrió un error al intentar editar un producto" });
  }
};

export const eliminarProducto = async (req, res) => {
  try {
    const productoEliminado = await Producto.findByIdAndDelete(req.params.id);
    if (!productoEliminado) {
      return res
        .status(404)
        .json({ mensaje: "No se encontró el producto para eliminar" });
    }
    res.status(200).json({ mensaje: "El producto fue eliminado correctamente" });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ mensaje: "Ocurrió un error al intentar eliminar un producto" });
  }
};
