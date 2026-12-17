import type { Actividad, Dieta, Entrada, Macros, NivelProteina, Perfil, Pesaje } from './types';

const FACTOR_ACTIVIDAD: Record<Actividad, number> = {
  sedentaria: 1.2,
  ligera: 1.375,
  moderada: 1.55,
  alta: 1.725,
};

/** Gramos de proteína por kilo de peso corporal según el nivel elegido. */
export const PROTEINA_G_KG: Record<NivelProteina, number> = {
  baja: 1.2,
  moderada: 1.6,
  alta: 2.0,
  extraAlta: 2.4,
};

/** Parte de las calorías que va a grasa según el tipo de dieta. */
const GRASA_PCT: Record<Dieta, number> = {
  balanceada: 0.3,
  bajaGrasa: 0.2,
  bajaCarbos: 0.4,
  keto: 0.7,
};

const KCAL_POR_KG = 7700;

/** Gasto en reposo con la fórmula Mifflin-St Jeor. */
export function gastoReposo(p: Perfil, kg: number): number {
  const base = 10 * kg + 6.25 * p.alturaCm - 5 * p.edad;
  return p.sexo === 'hombre' ? base + 5 : base - 161;
}

/** Gasto diario estimado con la fórmula y el nivel de actividad (para arrancar). */
export function gastoInicial(p: Perfil, kg: number): number {
  return gastoReposo(p, kg) * FACTOR_ACTIVIDAD[p.actividad];
}

/** Peso tendencia: promedio móvil exponencial de los pesajes, en orden de fecha. */
export function pesoTendencia(pesajes: Pesaje[], alfa = 0.1): { fecha: string; kg: number }[] {
  const orden = [...pesajes].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const salida: { fecha: string; kg: number }[] = [];
  let t: number | null = null;
  for (const p of orden) {
    t = t === null ? p.kg : t + alfa * (p.kg - t);
    salida.push({ fecha: p.fecha, kg: t });
  }
  return salida;
}

export function sumar(entradas: Entrada[]): Macros {
  return entradas.reduce<Macros>(
    (s, e) => ({
      kcal: s.kcal + e.kcal,
      proteina: s.proteina + e.proteina,
      grasa: s.grasa + e.grasa,
      carbos: s.carbos + e.carbos,
    }),
    { kcal: 0, proteina: 0, grasa: 0, carbos: 0 },
  );
}

/**
 * Gasto energético a partir de datos reales: calorías promedio comidas menos
 * el cambio del peso tendencia convertido a calorías. Devuelve null si faltan datos.
 */
export function gastoPorDatos(
  entradas: Entrada[],
  pesajes: Pesaje[],
  desde: string,
  hasta: string,
): number | null {
  const enRango = entradas.filter(e => e.fecha >= desde && e.fecha <= hasta);
  const dias = new Set(enRango.map(e => e.fecha));
  const tendencia = pesoTendencia(pesajes).filter(t => t.fecha >= desde && t.fecha <= hasta);
  if (dias.size < 7 || tendencia.length < 2) return null;
  const promedio = sumar(enRango).kcal / dias.size;
  const primero = tendencia[0];
  const ultimo = tendencia[tendencia.length - 1];
  const lapso = Math.max(
    1,
    (Date.parse(ultimo.fecha) - Date.parse(primero.fecha)) / 864e5,
  );
  return promedio - ((ultimo.kg - primero.kg) * KCAL_POR_KG) / lapso;
}

/** Meta diaria de calorías y macros a partir del gasto y del perfil. */
export function metaDiaria(p: Perfil, kg: number, gasto: number): Macros {
  const cambioDiario = ((p.ritmoPct / 100) * kg * KCAL_POR_KG) / 7;
  let kcal = gasto;
  if (p.objetivo === 'bajar') kcal = gasto - cambioDiario;
  if (p.objetivo === 'subir') kcal = gasto + cambioDiario;
  const minimo = p.sexo === 'hombre' ? 1500 : 1200;
  kcal = Math.round(Math.max(kcal, minimo));

  const proteina = Math.round(PROTEINA_G_KG[p.proteina] * kg);
  let grasa = Math.round((kcal * GRASA_PCT[p.dieta]) / 9);
  let carbos = Math.round((kcal - proteina * 4 - grasa * 9) / 4);
  if (p.dieta === 'keto') {
    carbos = Math.min(carbos, 30);
    grasa = Math.round((kcal - proteina * 4 - carbos * 4) / 9);
  }
  if (carbos < 0) {
    carbos = 0;
    grasa = Math.max(0, Math.round((kcal - proteina * 4) / 9));
  }
  return { kcal, proteina, grasa, carbos };
}

/** Ritmo semanal en kilos. */
export const ritmoKgSemana = (p: Perfil, kg: number) => (p.ritmoPct / 100) * kg;
