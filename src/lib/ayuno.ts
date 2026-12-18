/** Horas y minutos desde el inicio del ayuno. */
export function duracionAyuno(inicio: string, ahora = Date.now()) {
  const min = Math.max(0, Math.round((ahora - new Date(inicio).getTime()) / 60000));
  return { horas: Math.floor(min / 60), minutos: min % 60, total: min };
}

/** Gramos de alcohol puro en una bebida: ml × % × densidad del etanol. */
export const gramosAlcohol = (ml: number, pct: number) => ml * (pct / 100) * 0.789;

export const BEBIDAS = [
  { nombre: 'Cerveza (lata)', ml: 355, pct: 4.6, carbos: 13 },
  { nombre: 'Cerveza light', ml: 355, pct: 4.2, carbos: 5 },
  { nombre: 'Copa de vino', ml: 150, pct: 12.5, carbos: 4 },
  { nombre: 'Trago solo (guaro, ron, whisky)', ml: 45, pct: 35, carbos: 0 },
  { nombre: 'Trago con refresco', ml: 45, pct: 35, carbos: 26 },
  { nombre: 'Michelada', ml: 355, pct: 4.6, carbos: 18 },
];

/** Calorías: 7 kcal por gramo de alcohol más 4 por gramo de carbohidrato. */
export function bebida(ml: number, pct: number, carbos: number) {
  const g = gramosAlcohol(ml, pct);
  return { alcoholG: Math.round(g * 10) / 10, kcal: Math.round(g * 7 + carbos * 4), carbos };
}
