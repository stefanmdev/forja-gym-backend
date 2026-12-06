
import Producto from "../models/producto.js";

// Evita que los caracteres especiales de la búsqueda
// se interpreten como expresiones regulares.
const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/catalogo
// Lista únicamente productos activos.
export const listarCatalogo = async (req, res) => {
  try {
    const {
      termino,
      categoria,
      pagina = "1",
      limite = "10",
      destacado,
      orden,
    } = req.query;

    const paginaActual = Math.max(
      1,
      Number.parseInt(pagina, 10) || 1,
    );

    const limiteNum = Math.min(
      100,
      Math.max(1, Number.parseInt(limite, 10) || 10),
    );

    const skip = (paginaActual - 1) * limiteNum;

    // Todos los productos del catálogo deben estar activos.
    const filtro = { activo: true };

    // Búsqueda por nombre o categoría.
    if (typeof termino === "string" && termino.trim()) {
      const regexTermino = new RegExp(
        escaparRegex(termino.trim()),
        "i",
      );

      filtro.$or = [
        { nombre: regexTermino },
        { categoria: regexTermino },
      ];
    }

    // Filtro por categoría.
    if (typeof categoria === "string" && categoria.trim()) {
      filtro.categoria = categoria.trim();
    }

    // Filtro por productos destacados.
    if (destacado === "true" || destacado === "false") {
      filtro.destacado = destacado === "true";
    }

    // Ordenamiento.
    let ordenamiento = { createdAt: -1 };

    if (orden === "precio_asc") {
      ordenamiento = { precio: 1, createdAt: -1 };
    } else if (orden === "precio_desc") {
      ordenamiento = { precio: -1, createdAt: -1 };
    } else if (orden === "destacados") {
      ordenamiento = { destacado: -1, createdAt: -1 };
    }

    const [productos, cantidadProductos] = await Promise.all([
      Producto.find(filtro)
        .sort(ordenamiento)
        .skip(skip)
        .limit(limiteNum),

      Producto.countDocuments(filtro),
    ]);

    return res.status(200).json({
      productos,
      cantidadProductos,
      paginaActual,
      totalPaginas: Math.ceil(cantidadProductos / limiteNum),
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      mensaje: "Ocurrió un error al intentar listar el catálogo",
    });
  }
};

// GET /api/catalogo/:id
// Obtiene el detalle de un producto activo.
export const obtenerProductoCatalogoPorId = async (req, res) => {
  try {
    const producto = await Producto.findOne({
      _id: req.params.id,
      activo: true,
    });

    if (!producto) {
      return res.status(404).json({
        mensaje: "Producto no encontrado",
      });
    }

    return res.status(200).json(producto);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      mensaje: "Ocurrió un error al intentar buscar el producto",
    });
  }
};
