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
/**
 * Peso tendencia: promedio móvil exponencial que tiene en cuenta los días sin pesaje
 * (un pesaje después de una semana pesa más que uno de ayer) y descarta saltos
 * imposibles (más de 3 % en un día, casi siempre un error de báscula o de dedo).
 */
export function pesoTendencia(pesajes: Pesaje[], alfa = 0.1): { fecha: string; kg: number }[] {
  const orden = [...pesajes].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const salida: { fecha: string; kg: number }[] = [];
  let t: number | null = null;
  let previa: string | null = null;
  for (const p of orden) {
    if (t === null || previa === null) t = p.kg;
    else {
      const dias = Math.max(1, Math.round((Date.parse(p.fecha) - Date.parse(previa)) / 864e5));
      const a = 1 - Math.pow(1 - alfa, Math.min(dias, 14));
      // Un salto de más del 3 % por día cuenta solo a medias.
      const limite = t * 0.03 * dias;
      const x: number = Math.abs(p.kg - t) > limite ? t + Math.sign(p.kg - t) * limite : p.kg;
      t = t + a * (x - t);
    }
    previa = p.fecha;
    salida.push({ fecha: p.fecha, kg: t });
  }
  return salida;
}

/** Pendiente (kg por día) por mínimos cuadrados: menos sensible a un solo pesaje raro. */
export function pendienteKgDia(puntos: { fecha: string; kg: number }[]): number {
  if (puntos.length < 2) return 0;
  const x0 = Date.parse(puntos[0].fecha);
  const xs = puntos.map(p => (Date.parse(p.fecha) - x0) / 864e5);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = puntos.reduce((a, p) => a + p.kg, 0) / puntos.length;
  let num = 0, den = 0;
  puntos.forEach((p, i) => {
    num += (xs[i] - mx) * (p.kg - my);
    den += (xs[i] - mx) ** 2;
  });
  return den ? num / den : 0;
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
  extra?: { pasos?: Record<string, number>; inicial?: number },
): number | null {
  const enRango = entradas.filter(e => e.fecha >= desde && e.fecha <= hasta);
  const dias = new Set(enRango.map(e => e.fecha));
  const tendencia = pesoTendencia(pesajes).filter(t => t.fecha >= desde && t.fecha <= hasta);
  if (dias.size < 7 || tendencia.length < 2) return null;
  const promedio = sumar(enRango).kcal / dias.size;
  // Cambio de peso con la pendiente de toda la ventana, no solo primero contra último.
  let gasto = promedio - pendienteKgDia(tendencia) * KCAL_POR_KG;

  // Con pocos días, se mezcla con la fórmula inicial según cuánta información hay.
  if (extra?.inicial) {
    const confianza = Math.min(1, dias.size / 21) * Math.min(1, tendencia.length / 10);
    gasto = confianza * gasto + (1 - confianza) * extra.inicial;
  }

  // Pasos: si la última semana caminaste más o menos que el promedio del periodo,
  // el gasto de hoy se corrige (unos 0,0005 kcal por paso y por kg de peso).
  if (extra?.pasos) {
    const kg = tendencia[tendencia.length - 1].kg;
    const lista = Object.entries(extra.pasos).filter(([f]) => f >= desde && f <= hasta);
    const ultimos = lista.filter(([f]) => f > fechaMenos(hasta, 7)).map(([, v]) => v);
    if (lista.length >= 14 && ultimos.length >= 4) {
      const prom = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
      const delta = prom(ultimos) - prom(lista.map(([, v]) => v));
      gasto += Math.max(-300, Math.min(300, delta * 0.0005 * kg));
    }
  }
  return gasto;
}

function fechaMenos(f: string, dias: number) {
  const d = new Date(Date.parse(f) - dias * 864e5);
  return d.toISOString().slice(0, 10);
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
