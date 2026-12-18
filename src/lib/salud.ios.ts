// Lectura de Apple Salud en iPhone/iPad: app Fitness (calorías, entrenamientos, pasos),
// app Sueño del Apple Watch y la báscula Wyze (que escribe el peso en Salud).
import {
  CategoryValueSleepAnalysis,
  isHealthDataAvailable,
  queryActivitySummary,
  queryCategorySamples,
  queryQuantitySamples,
  queryStatisticsCollectionForQuantity,
  queryStatisticsForQuantity,
  queryWorkoutSamples,
  requestAuthorization,
  saveQuantitySample,
  saveWorkoutSample,
  WorkoutActivityType,
} from '@kingstinct/react-native-healthkit';

import { aFecha, desdeFecha, sumarDias } from './fechas';
import { nombreActividad } from './actividades';
import type { ApiSalud } from './salud.tipos';
import type { Flujo, DiaFitness, Entrada, Entrenamiento, EntrenoReloj, Pesaje, Sueno } from './types';

const LECTURA = [
  'HKQuantityTypeIdentifierStepCount',
  'HKQuantityTypeIdentifierActiveEnergyBurned',
  'HKQuantityTypeIdentifierBasalEnergyBurned',
  'HKQuantityTypeIdentifierBodyMass',
  'HKQuantityTypeIdentifierBodyFatPercentage',
  'HKCategoryTypeIdentifierSleepAnalysis',
  'HKCategoryTypeIdentifierMenstrualFlow',
  'HKWorkoutTypeIdentifier',
  'HKQuantityTypeIdentifierHeartRate',
  'HKActivitySummaryTypeIdentifier',
  'HKQuantityTypeIdentifierAppleExerciseTime',
  'HKQuantityTypeIdentifierAppleStandTime',
  'HKQuantityTypeIdentifierDistanceWalkingRunning',
  'HKQuantityTypeIdentifierWalkingSpeed',
  'HKQuantityTypeIdentifierVO2Max',
  'HKQuantityTypeIdentifierRestingHeartRate',
  'HKQuantityTypeIdentifierHeartRateVariabilitySDNN',
  'HKQuantityTypeIdentifierOxygenSaturation',
  'HKQuantityTypeIdentifierRespiratoryRate',
  'HKQuantityTypeIdentifierAppleSleepingWristTemperature',
  'HKQuantityTypeIdentifierRunningPower',
] as const;

const ESCRITURA = [
  'HKQuantityTypeIdentifierDietaryEnergyConsumed',
  'HKQuantityTypeIdentifierDietaryProtein',
  'HKQuantityTypeIdentifierDietaryFatTotal',
  'HKQuantityTypeIdentifierDietaryCarbohydrates',
] as const;

/** Escritura aparte: los entrenamientos de gym que se anotan en la app. */
const ESCRITURA_ENTRENOS = ['HKWorkoutTypeIdentifier'] as const;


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
  let primero: Date | null = null, ultimo: Date | null = null, despertares = 0;
  for (const m of muestras) {
    const dormido = m.value !== CategoryValueSleepAnalysis.awake && m.value !== CategoryValueSleepAnalysis.inBed;
    if (dormido) {
      if (!primero || m.startDate < primero) primero = m.startDate;
      if (!ultimo || m.endDate > ultimo) ultimo = m.endDate;
    } else if (m.value === CategoryValueSleepAnalysis.awake && m.endDate.getTime() - m.startDate.getTime() >= 3 * 60000) despertares++;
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
  for (const k of ['total', 'profundo', 'rem', 'ligero', 'despierto', 'enCama'] as const) s[k] = Math.round(s[k]);
  return { ...s, inicio: primero?.toISOString() ?? null, fin: ultimo?.toISOString() ?? null, despertares };
}

async function entrenamientos(fecha: string): Promise<Entrenamiento[]> {
  const lista = await queryWorkoutSamples({ limit: 0, filter: { date: rangoDia(fecha) } });
  return lista.map(w => ({
    tipo: nombreActividad(w.workoutActivityType),
    minutos: Math.max(1, Math.round(w.duration.quantity / (w.duration.unit === 's' ? 60 : 1))),
    kcal: w.totalEnergyBurned ? Math.round(w.totalEnergyBurned.quantity) : null,
    inicio: w.startDate.toISOString(),
  }));
}

async function entrenosReloj(desde: string): Promise<EntrenoReloj[]> {
  const lista = await queryWorkoutSamples({ limit: 0, ascending: true, filter: { date: { startDate: desdeFecha(desde) } } });
  return Promise.all(
    lista.map(async w => {
      const fc = await w.getStatistic('HKQuantityTypeIdentifierHeartRate', 'count/min').catch(() => undefined);
      const pot = w.workoutActivityType === WorkoutActivityType.running ? await w.getStatistic('HKQuantityTypeIdentifierRunningPower', 'W').catch(() => undefined) : undefined;
      const sube = w.metadata?.HKElevationAscended as { quantity?: number; unit?: string } | undefined;
      const series = w.metadata?.NutriDuoSeries;
      const segundos = w.duration.unit === 's' ? w.duration.quantity : w.duration.quantity * 60;
      const dist = w.totalDistance ? (w.totalDistance.unit === 'km' ? w.totalDistance.quantity : w.totalDistance.quantity / 1000) : null;
      return {
        id: w.uuid,
        fecha: aFecha(w.startDate),
        tipo: nombreActividad(w.workoutActivityType),
        inicio: w.startDate.toISOString(),
        fin: w.endDate.toISOString(),
        minutos: Math.max(1, Math.round(segundos / 60)),
        kcal: w.totalEnergyBurned ? Math.round(w.totalEnergyBurned.quantity) : null,
        distanciaKm: dist && dist > 0 ? Math.round(dist * 100) / 100 : null,
        fcPromedio: fc?.averageQuantity ? Math.round(fc.averageQuantity.quantity) : null,
        fcMaxima: fc?.maximumQuantity ? Math.round(fc.maximumQuantity.quantity) : null,
        fuente: w.sourceRevision?.source?.name ?? 'Apple Salud',
        deNutriDuo: typeof w.metadata?.NutriDuoSesion === 'string',
        desdeReloj: typeof w.metadata?.NutriDuoReloj === 'string',
        series: typeof series === 'number' ? series : null,
        desnivelM: sube?.quantity ? Math.round(sube.unit === 'cm' ? sube.quantity / 100 : sube.quantity) : null,
        potencia: pot?.averageQuantity ? Math.round(pot.averageQuantity.quantity) : null,
      };
    }),
  );
}

const VACIO_FITNESS: DiaFitness = {
  mover: null, moverMeta: null, ejercicio: null, ejercicioMeta: null, dePie: null, dePieMeta: null,
  pasos: null, distanciaKm: null, velocidadKmh: null, vo2max: null, fcReposo: null,
  hrv: null, spo2: null, respiracion: null, tempMuneca: null,
};

/** Una serie diaria de una cantidad de Salud: fecha → valor. */
async function serieDiaria(
  id:
    | 'HKQuantityTypeIdentifierStepCount'
    | 'HKQuantityTypeIdentifierDistanceWalkingRunning'
    | 'HKQuantityTypeIdentifierWalkingSpeed'
    | 'HKQuantityTypeIdentifierVO2Max'
    | 'HKQuantityTypeIdentifierRestingHeartRate'
    | 'HKQuantityTypeIdentifierHeartRateVariabilitySDNN'
    | 'HKQuantityTypeIdentifierOxygenSaturation'
    | 'HKQuantityTypeIdentifierRespiratoryRate'
    | 'HKQuantityTypeIdentifierAppleSleepingWristTemperature',
  estadistica: 'cumulativeSum' | 'discreteAverage',
  unidad: string,
  desde: string,
): Promise<Map<string, number>> {
  const mapa = new Map<string, number>();
  try {
    const inicio = desdeFecha(desde);
    const r = await queryStatisticsCollectionForQuantity(id, [estadistica], inicio, { day: 1 }, {
      filter: { date: { startDate: inicio, endDate: new Date() } },
      unit: unidad as never,
    });
    for (const x of r) {
      const q = estadistica === 'cumulativeSum' ? x.sumQuantity : x.averageQuantity;
      if (x.startDate && q && q.quantity > 0) mapa.set(aFecha(x.startDate), q.quantity);
    }
  } catch {
    // Sin permiso o sin datos para esta métrica.
  }
  return mapa;
}

async function diasFitness(desde: string): Promise<Record<string, DiaFitness>> {
  const out: Record<string, DiaFitness> = {};
  const dia = (f: string) => (out[f] ??= { ...VACIO_FITNESS });
  try {
    const resumenes = await queryActivitySummary({ date: { startDate: desdeFecha(desde), endDate: new Date() } });
    for (const r of resumenes) {
      const { year, month, day } = r.dateComponents;
      if (!year || !month || !day) continue;
      const d = dia(`${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
      d.mover = Math.round(r.activeEnergyBurned.quantity);
      d.moverMeta = Math.round(r.activeEnergyBurnedGoal.quantity) || null;
      d.ejercicio = Math.round(r.appleExerciseTime.quantity);
      d.ejercicioMeta = Math.round(r.appleExerciseTimeGoal.quantity) || null;
      d.dePie = Math.round(r.appleStandHours.quantity);
      d.dePieMeta = Math.round(r.appleStandHoursGoal.quantity) || null;
    }
  } catch {
    // Sin Apple Watch no hay anillos; se siguen leyendo pasos y demás.
  }
  const [pasos, dist, vel, vo2, fcr, hrv, spo2, resp, temp] = await Promise.all([
    serieDiaria('HKQuantityTypeIdentifierStepCount', 'cumulativeSum', 'count', desde),
    serieDiaria('HKQuantityTypeIdentifierDistanceWalkingRunning', 'cumulativeSum', 'km', desde),
    serieDiaria('HKQuantityTypeIdentifierWalkingSpeed', 'discreteAverage', 'km/hr', desde),
    serieDiaria('HKQuantityTypeIdentifierVO2Max', 'discreteAverage', 'ml/(kg*min)', desde),
    serieDiaria('HKQuantityTypeIdentifierRestingHeartRate', 'discreteAverage', 'count/min', desde),
    serieDiaria('HKQuantityTypeIdentifierHeartRateVariabilitySDNN', 'discreteAverage', 'ms', desde),
    serieDiaria('HKQuantityTypeIdentifierOxygenSaturation', 'discreteAverage', '%', desde),
    serieDiaria('HKQuantityTypeIdentifierRespiratoryRate', 'discreteAverage', 'count/min', desde),
    serieDiaria('HKQuantityTypeIdentifierAppleSleepingWristTemperature', 'discreteAverage', 'degC', desde),
  ]);
  pasos.forEach((v, f) => (dia(f).pasos = Math.round(v)));
  dist.forEach((v, f) => (dia(f).distanciaKm = Math.round(v * 100) / 100));
  vel.forEach((v, f) => (dia(f).velocidadKmh = Math.round(v * 10) / 10));
  vo2.forEach((v, f) => (dia(f).vo2max = Math.round(v * 10) / 10));
  fcr.forEach((v, f) => (dia(f).fcReposo = Math.round(v)));
  hrv.forEach((v, f) => (dia(f).hrv = Math.round(v)));
  // Salud devuelve el oxígeno como fracción (0,97) o como % según la versión.
  spo2.forEach((v, f) => (dia(f).spo2 = Math.round((v <= 1 ? v * 100 : v) * 10) / 10));
  resp.forEach((v, f) => (dia(f).respiracion = Math.round(v * 10) / 10));
  temp.forEach((v, f) => (dia(f).tempMuneca = Math.round(v * 100) / 100));
  return out;
}

/** Regla registrada en Salud (por ejemplo, en Seguimiento del ciclo de Apple), por día. */
async function regla(desde: string): Promise<Record<string, Flujo>> {
  const muestras = await queryCategorySamples('HKCategoryTypeIdentifierMenstrualFlow', {
    limit: 0,
    filter: { date: { startDate: desdeFecha(desde), endDate: new Date() } },
  });
  const nombre: Record<number, Flujo | null> = { 1: 'medio', 2: 'ligero', 3: 'medio', 4: 'abundante', 5: null };
  const r: Record<string, Flujo> = {};
  for (const m of muestras) {
    const f = nombre[m.value as number];
    if (f) r[aFecha(new Date(m.startDate))] = f;
  }
  return r;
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

  leerFitness: desde => diasFitness(desde),
  leerRegla: desde => regla(desde),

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
