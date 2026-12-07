
import Producto, { CATEGORIAS_PRODUCTO } from "../models/producto.js";

// Evita que los caracteres especiales de la búsqueda
// se interpreten como expresiones regulares.
const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Comprueba que los parámetros recibidos sean válidos.
const validarParametrosCatalogo = (query) => {
  const parametrosPermitidos = [
    "termino",
    "categoria",
    "pagina",
    "limite",
    "destacado",
    "orden",
  ];

  const desconocidos = Object.keys(query).filter(
    (parametro) => !parametrosPermitidos.includes(parametro),
  );

  if (desconocidos.length > 0) {
    return `Parámetro no permitido: ${desconocidos.join(", ")}`;
  }

  for (const parametro of parametrosPermitidos) {
    if (
      query[parametro] !== undefined &&
      typeof query[parametro] !== "string"
    ) {
      return `El parámetro ${parametro} debe tener un valor válido`;
    }
  }

  if (
    query.pagina !== undefined &&
    !/^[1-9]\d*$/.test(query.pagina)
  ) {
    return "El parámetro pagina debe ser un entero mayor que 0";
  }

  if (
    query.limite !== undefined &&
    (
      !/^[1-9]\d*$/.test(query.limite) ||
      Number(query.limite) > 100
    )
  ) {
    return "El parámetro limite debe ser un entero entre 1 y 100";
  }

  if (
    query.categoria !== undefined &&
    !CATEGORIAS_PRODUCTO.includes(query.categoria)
  ) {
    return "La categoría indicada no es válida";
  }

  if (
    query.destacado !== undefined &&
    !["true", "false"].includes(query.destacado)
  ) {
    return "El parámetro destacado debe ser true o false";
  }

  if (
    query.orden !== undefined &&
    !["precio_asc", "precio_desc", "destacados"].includes(query.orden)
  ) {
    return "El ordenamiento indicado no es válido";
  }

  return null;
};

// GET /api/catalogo
// Lista únicamente productos activos.
export const listarCatalogo = async (req, res) => {
  try {
    const errorValidacion = validarParametrosCatalogo(req.query);

    if (errorValidacion) {
      return res.status(400).json({
        mensaje: errorValidacion,
      });
    }

    const {
      termino,
      categoria,
      pagina = "1",
      limite = "10",
      destacado,
      orden,
    } = req.query;

    const paginaActual = Number(pagina);
    const limiteNum = Number(limite);

    const skip = (paginaActual - 1) * limiteNum;

    // Todos los productos del catálogo deben estar activos.
    const filtro = { activo: true };

    // Búsqueda por nombre o categoría.
    if (termino && termino.trim()) {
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
    if (categoria) {
      filtro.categoria = categoria;
    }

    // Filtro por productos destacados.
    if (destacado !== undefined) {
      filtro.destacado = destacado === "true";
    }

    // Ordenamiento.
    let ordenamiento = { createdAt: -1, _id: -1 };

    if (orden === "precio_asc") {
      ordenamiento = { precio: 1, createdAt: -1, _id: -1 };
    } else if (orden === "precio_desc") {
      ordenamiento = { precio: -1, createdAt: -1, _id: -1 };
    } else if (orden === "destacados") {
      ordenamiento = { destacado: -1, createdAt: -1, _id: -1 };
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
