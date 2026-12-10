// Las clases se dictan en Argentina (UTC-3, sin horario de verano).
// Recibe la fecha ("2026-12-24") y el horario ("08:00") tal como se guardan en la clase
// y devuelve true si la clase ya empezó o ya terminó.
export const claseYaEmpezo = (fecha, horario) => {
  const inicio = new Date(`${fecha}T${horario}:00-03:00`);
  return inicio <= new Date();
};

// Devuelve la fecha de hoy en Argentina con el formato de las clases ("2026-12-24"):
// a la hora UTC se le restan 3 horas y se toma la parte de la fecha.
export const fechaDeHoy = () => new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
