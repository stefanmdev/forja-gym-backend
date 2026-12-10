// Convierte valores booleanos que llegan como string desde FormData ("true" / "false").
export const parsearBooleano = (valor) => {
  if (typeof valor === "boolean") return valor;
  if (valor === "true" || valor === "1") return true;
  if (valor === "false" || valor === "0") return false;
  return undefined;
};

// Convierte valores numéricos que llegan como string desde FormData.
export const parsearNumero = (valor) => {
  if (valor === undefined || valor === null || valor === "") return undefined;
  const numero = Number(valor);
  return Number.isNaN(numero) ? undefined : numero;
};
