// Lectura de Apple Salud en iPhone/iPad: app Fitness (calorías, entrenamientos, pasos),
// app Sueño del Apple Watch y la báscula Wyze (que escribe el peso en Salud).
import {
  CategoryValueSleepAnalysis,
  isHealthDataAvailable,
  queryCategorySamples,
  queryQuantitySamples,
  queryStatisticsForQuantity,
  queryWorkoutSamples,
  requestAuthorization,
  saveQuantitySample,
  saveWorkoutSample,
  WorkoutActivityType,
} from '@kingstinct/react-native-healthkit';

import { aFecha, desdeFecha, sumarDias } from './fechas';
import type { ApiSalud } from './salud.tipos';
import type { Entrada, Entrenamiento, EntrenoReloj, Pesaje, Sueno } from './types';

const LECTURA = [
  'HKQuantityTypeIdentifierStepCount',
  'HKQuantityTypeIdentifierActiveEnergyBurned',
  'HKQuantityTypeIdentifierBasalEnergyBurned',
  'HKQuantityTypeIdentifierBodyMass',
  'HKQuantityTypeIdentifierBodyFatPercentage',
  'HKCategoryTypeIdentifierSleepAnalysis',
  'HKWorkoutTypeIdentifier',
  'HKQuantityTypeIdentifierHeartRate',
] as const;

const ESCRITURA = [
  'HKQuantityTypeIdentifierDietaryEnergyConsumed',
  'HKQuantityTypeIdentifierDietaryProtein',
  'HKQuantityTypeIdentifierDietaryFatTotal',
  'HKQuantityTypeIdentifierDietaryCarbohydrates',
] as const;

/** Escritura aparte: los entrenamientos de gym que se anotan en la app. */
const ESCRITURA_ENTRENOS = ['HKWorkoutTypeIdentifier'] as const;

const NOMBRE_ENTRENAMIENTO: Partial<Record<WorkoutActivityType, string>> = {
  [WorkoutActivityType.walking]: 'Caminata',
  [WorkoutActivityType.running]: 'Correr',
  [WorkoutActivityType.cycling]: 'Bicicleta',
  [WorkoutActivityType.swimming]: 'Natación',
  [WorkoutActivityType.traditionalStrengthTraining]: 'Pesas',
  [WorkoutActivityType.functionalStrengthTraining]: 'Fuerza funcional',
  [WorkoutActivityType.highIntensityIntervalTraining]: 'HIIT',
  [WorkoutActivityType.yoga]: 'Yoga',
  [WorkoutActivityType.elliptical]: 'Elíptica',
  [WorkoutActivityType.hiking]: 'Caminata de montaña',
  [WorkoutActivityType.dance]: 'Baile',
  [WorkoutActivityType.coreTraining]: 'Abdomen',
  [WorkoutActivityType.pilates]: 'Pilates',
  [WorkoutActivityType.crossTraining]: 'Entrenamiento cruzado',
  [WorkoutActivityType.mixedCardio]: 'Cardio mixto',
  [WorkoutActivityType.stairClimbing]: 'Escaladora',
  [WorkoutActivityType.rowing]: 'Remo',
  [WorkoutActivityType.cooldown]: 'Enfriamiento',
  [WorkoutActivityType.flexibility]: 'Flexibilidad',
  [WorkoutActivityType.kickboxing]: 'Kickboxing',
  [WorkoutActivityType.boxing]: 'Boxeo',
  [WorkoutActivityType.soccer]: 'Fútbol',
  [WorkoutActivityType.tennis]: 'Tenis',
  [WorkoutActivityType.paddleSports]: 'Remo / pádel',
  [WorkoutActivityType.jumpRope]: 'Saltar la cuerda',
};

const rangoDia = (fecha: string) => ({ startDate: desdeFecha(fecha), endDate: desdeFecha(sumarDias(fecha, 1)) });

async function suma(id: 'HKQuantityTypeIdentifierStepCount' | 'HKQuantityTypeIdentifierActiveEnergyBurned' | 'HKQuantityTypeIdentifierBasalEnergyBurned', unidad: 'count' | 'kcal', fecha: string) {
  try {
    const r = await queryStatisticsForQuantity(id, ['cumulativeSum'], { filter: { date: rangoDia(fecha) }, unit: unidad });
    return r.sumQuantity ? Math.round(r.sumQuantity.quantity) : null;
  } catch {
    return null;
  }
}

/** Sueño de la noche que termina en la mañana de `fecha` (de 6 p. m. del día anterior a 6 p. m.). */
async function sueno(fecha: string): Promise<Sueno | null> {
  const fin = desdeFecha(fecha);
  fin.setHours(18);
  const inicio = new Date(fin.getTime() - 24 * 3600e3);
  const muestras = await queryCategorySamples('HKCategoryTypeIdentifierSleepAnalysis', {
    limit: 0,
    filter: { date: { startDate: inicio, endDate: fin } },
  });
  if (!muestras.length) return null;
  const s: Sueno = { total: 0, profundo: 0, rem: 0, ligero: 0, despierto: 0, enCama: 0 };
  for (const m of muestras) {
    const min = (m.endDate.getTime() - m.startDate.getTime()) / 60000;
    switch (m.value) {
      case CategoryValueSleepAnalysis.asleepDeep: s.profundo += min; s.total += min; break;
      case CategoryValueSleepAnalysis.asleepREM: s.rem += min; s.total += min; break;
      case CategoryValueSleepAnalysis.asleepCore: s.ligero += min; s.total += min; break;
      case CategoryValueSleepAnalysis.asleepUnspecified: s.ligero += min; s.total += min; break;
      case CategoryValueSleepAnalysis.awake: s.despierto += min; break;
      case CategoryValueSleepAnalysis.inBed: s.enCama += min; break;
    }
  }
  (Object.keys(s) as (keyof Sueno)[]).forEach(k => (s[k] = Math.round(s[k])));
  return s;
}

async function entrenamientos(fecha: string): Promise<Entrenamiento[]> {
  const lista = await queryWorkoutSamples({ limit: 0, filter: { date: rangoDia(fecha) } });
  return lista.map(w => ({
    tipo: NOMBRE_ENTRENAMIENTO[w.workoutActivityType] ?? 'Entrenamiento',
    minutos: Math.round(w.duration.quantity / (w.duration.unit === 's' ? 60 : 1)),
    kcal: w.totalEnergyBurned ? Math.round(w.totalEnergyBurned.quantity) : null,
    inicio: w.startDate.toISOString(),
  }));
}

async function entrenosReloj(desde: string): Promise<EntrenoReloj[]> {
  const lista = await queryWorkoutSamples({ limit: 0, ascending: true, filter: { date: { startDate: desdeFecha(desde) } } });
  return Promise.all(
    lista.map(async w => {
      const fc = await w.getStatistic('HKQuantityTypeIdentifierHeartRate', 'count/min').catch(() => undefined);
      const segundos = w.duration.unit === 's' ? w.duration.quantity : w.duration.quantity * 60;
      const dist = w.totalDistance ? (w.totalDistance.unit === 'km' ? w.totalDistance.quantity : w.totalDistance.quantity / 1000) : null;
      return {
        id: w.uuid,
        fecha: aFecha(w.startDate),
        tipo: NOMBRE_ENTRENAMIENTO[w.workoutActivityType] ?? 'Entrenamiento',
        inicio: w.startDate.toISOString(),
        fin: w.endDate.toISOString(),
        minutos: Math.round(segundos / 60),
        kcal: w.totalEnergyBurned ? Math.round(w.totalEnergyBurned.quantity) : null,
        distanciaKm: dist && dist > 0 ? Math.round(dist * 100) / 100 : null,
        fcPromedio: fc?.averageQuantity ? Math.round(fc.averageQuantity.quantity) : null,
        fcMaxima: fc?.maximumQuantity ? Math.round(fc.maximumQuantity.quantity) : null,
        fuente: w.sourceRevision?.source?.name ?? 'Apple Salud',
        deNutriDuo: typeof w.metadata?.NutriDuoSesion === 'string',
      };
    }),
  );
}

export const salud: ApiSalud = {
  disponible: () => {
    try {
      return isHealthDataAvailable();
    } catch {
      return false;
    }
  },

  pedirPermisos: async () => requestAuthorization({ toRead: [...LECTURA, ...ESCRITURA], toShare: [...ESCRITURA, ...ESCRITURA_ENTRENOS] }),

  leerDia: async fecha => {
    const [pasos, kcalActivas, kcalReposo, s, e] = await Promise.all([
      suma('HKQuantityTypeIdentifierStepCount', 'count', fecha),
      suma('HKQuantityTypeIdentifierActiveEnergyBurned', 'kcal', fecha),
      suma('HKQuantityTypeIdentifierBasalEnergyBurned', 'kcal', fecha),
      sueno(fecha).catch(() => null),
      entrenamientos(fecha).catch(() => []),
    ]);
    return { pasos, kcalActivas, kcalReposo, sueno: s, entrenamientos: e };
  },

  leerPesajes: async desde => {
    const filtro = { date: { startDate: desdeFecha(desde) } };
    const [pesos, grasas] = await Promise.all([
      queryQuantitySamples('HKQuantityTypeIdentifierBodyMass', { limit: 0, ascending: true, unit: 'kg', filter: filtro }),
      queryQuantitySamples('HKQuantityTypeIdentifierBodyFatPercentage', { limit: 0, ascending: true, unit: '%', filter: filtro }).catch(() => []),
    ]);
    const grasaPorDia = new Map<string, number>();
    for (const g of grasas) grasaPorDia.set(aFecha(g.startDate), g.quantity > 1 ? g.quantity : g.quantity * 100);
    const porDia = new Map<string, Pesaje>();
    for (const p of pesos) {
      const fecha = aFecha(p.startDate);
      porDia.set(fecha, { fecha, kg: Math.round(p.quantity * 10) / 10, grasaPct: grasaPorDia.get(fecha) ?? null, origen: 'salud' });
    }
    return [...porDia.values()];
  },

  leerComidasReloj: async desde => {
    const filtro = { date: { startDate: desdeFecha(desde) } };
    const leer = (id: (typeof ESCRITURA)[number], unidad: 'kcal' | 'g') =>
      queryQuantitySamples(id, { limit: 0, ascending: true, unit: unidad, filter: filtro }).catch(() => []);
    const [energia, proteina, grasa, carbos] = await Promise.all([
      leer('HKQuantityTypeIdentifierDietaryEnergyConsumed', 'kcal'),
      leer('HKQuantityTypeIdentifierDietaryProtein', 'g'),
      leer('HKQuantityTypeIdentifierDietaryFatTotal', 'g'),
      leer('HKQuantityTypeIdentifierDietaryCarbohydrates', 'g'),
    ]);
    const clave = (m: { metadata?: Record<string, unknown> }) => {
      const v = m.metadata?.NutriDuoReloj;
      return typeof v === 'string' ? v : null;
    };
    const porId = (lista: typeof proteina) => new Map(lista.flatMap(m => (clave(m) ? [[clave(m) as string, m.quantity] as const] : [])));
    const p = porId(proteina), g = porId(grasa), c = porId(carbos);
    const comidas: Omit<Entrada, 'id'>[] = [];
    for (const e of energia) {
      const id = clave(e);
      if (!id) continue;
      const nombre = typeof e.metadata?.NutriDuoNombre === 'string' ? e.metadata.NutriDuoNombre : 'Desde el reloj';
      comidas.push({
        fecha: aFecha(e.startDate),
        hora: e.startDate.getHours(),
        nombre,
        gramos: null,
        kcal: Math.round(e.quantity),
        proteina: p.get(id) ?? 0,
        grasa: g.get(id) ?? 0,
        carbos: c.get(id) ?? 0,
        origenId: id,
      });
    }
    return comidas;
  },

  leerEntrenosReloj: desde => entrenosReloj(desde),

  guardarEntrenoGym: async (inicio, fin, sesionId) => {
    await saveWorkoutSample(WorkoutActivityType.traditionalStrengthTraining, [], inicio, fin, undefined, { NutriDuoSesion: sesionId });
  },

  guardarComida: async (fechaHora, kcal, proteina, grasa, carbos) => {
    await Promise.all([
      saveQuantitySample('HKQuantityTypeIdentifierDietaryEnergyConsumed', 'kcal', kcal, fechaHora, fechaHora),
      saveQuantitySample('HKQuantityTypeIdentifierDietaryProtein', 'g', proteina, fechaHora, fechaHora),
      saveQuantitySample('HKQuantityTypeIdentifierDietaryFatTotal', 'g', grasa, fechaHora, fechaHora),
      saveQuantitySample('HKQuantityTypeIdentifierDietaryCarbohydrates', 'g', carbos, fechaHora, fechaHora),
    ]);
  },
};
