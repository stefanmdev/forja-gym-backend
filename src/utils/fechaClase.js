// Las clases se dictan en Argentina (UTC-3, sin horario de verano).
// Recibe la fecha ("2026-12-24") y el horario ("08:00") tal como se guardan en la clase
// y devuelve true si la clase ya empezó o ya terminó.
export const claseYaEmpezo = (fecha, horario) => {
  const inicio = new Date(`${fecha}T${horario}:00-03:00`);
  return inicio <= new Date();
};
