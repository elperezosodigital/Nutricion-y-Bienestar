import { gastoInicial, gastoPorDatos, metaDiaria, pesoTendencia, sumar } from './calculos';
import { desdeFecha, hoy, sumarDias } from './fechas';
import type { Datos } from './store';
import type { Checkin, Macros } from './types';

export interface Resumen {
  pesoActual: number | null;
  pesoTendenciaKg: number | null;
  /** Gasto que usa la meta: el del último check-in, o el estimado si no hay ninguno. */
  gasto: number;
  gastoPorDatos: boolean;
  /** Gasto estimado hoy con los datos más recientes (cambia a diario). */
  gastoActual: number;
  meta: Macros;
  ultimoCheckin: Checkin | null;
}

/** Entradas que cuentan para el gasto (sin los días marcados como incompletos). */
const entradasValidas = (d: Datos) => {
  const fuera = new Set(d.diasExcluidos);
  return d.entradas.filter(e => !fuera.has(e.fecha));
};

/** Gasto estimado al cierre de una fecha, con los 28 días anteriores. */
export function gastoEn(d: Datos, fecha: string): { gasto: number; porDatos: boolean } {
  const tendencia = pesoTendencia(d.pesajes.filter(p => p.fecha <= fecha));
  const kg = tendencia.length ? tendencia[tendencia.length - 1].kg : 70;
  const pasos: Record<string, number> = {};
  for (const [f, x] of Object.entries(d.fitness)) if (x.pasos) pasos[f] = x.pasos;
  for (const [f, x] of Object.entries(d.salud)) if (x.pasos && !pasos[f]) pasos[f] = x.pasos;
  const real = gastoPorDatos(entradasValidas(d), d.pesajes, sumarDias(fecha, -27), fecha, { pasos, inicial: gastoInicial(d.perfil, kg) });
  return { gasto: Math.round(real ?? gastoInicial(d.perfil, kg)), porDatos: real !== null };
}

/** Cálculos compartidos por el Panel, el Registro y la Estrategia. */
export function calcularResumen(d: Datos): Resumen {
  const tendencia = pesoTendencia(d.pesajes);
  const ultimo = [...d.pesajes].sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  const pesoActual = ultimo?.kg ?? null;
  const pesoTendenciaKg = tendencia.length ? tendencia[tendencia.length - 1].kg : null;
  const kg = pesoTendenciaKg ?? pesoActual ?? 70;
  const actual = gastoEn(d, hoy());
  const ultimoCheckin = d.checkins.length ? d.checkins[d.checkins.length - 1] : null;
  const gasto = ultimoCheckin?.gasto ?? actual.gasto;
  return {
    pesoActual,
    pesoTendenciaKg,
    gasto,
    gastoPorDatos: ultimoCheckin ? ultimoCheckin.gastoPorDatos : actual.porDatos,
    gastoActual: actual.gasto,
    meta: metaDiaria(d.perfil, kg, gasto),
    ultimoCheckin,
  };
}

export function totalDelDia(d: Datos, fecha: string): Macros {
  return sumar(d.entradas.filter(e => e.fecha === fecha));
}

/** Fecha del check-in que toca (el día elegido más reciente, hoy incluido). */
export function fechaCheckinActual(d: Datos): string {
  const dia = desdeFecha(hoy()).getDay();
  return sumarDias(hoy(), -((dia - d.ajustes.diaCheckin + 7) % 7));
}

/** true si el check-in de esta semana todavía no se hizo. */
export function checkinPendiente(d: Datos): boolean {
  const fecha = fechaCheckinActual(d);
  return !d.checkins.some(c => c.fecha >= fecha);
}

/** Arma el check-in de una fecha con los datos de la semana anterior. */
export function prepararCheckin(d: Datos, fecha: string): Checkin {
  const { gasto, porDatos } = gastoEn(d, fecha);
  const tendencia = pesoTendencia(d.pesajes.filter(p => p.fecha <= fecha));
  const kg = tendencia.length ? tendencia[tendencia.length - 1].kg : null;
  const semana = Array.from({ length: 7 }, (_, i) => sumarDias(fecha, i - 7));
  const fuera = new Set(d.diasExcluidos);
  const conDatos = semana.filter(f => !fuera.has(f) && d.entradas.some(e => e.fecha === f));
  const promedioKcal = conDatos.length ? Math.round(conDatos.reduce((x, f) => x + totalDelDia(d, f).kcal, 0) / conDatos.length) : null;
  return {
    fecha,
    gasto,
    gastoPorDatos: porDatos,
    meta: metaDiaria(d.perfil, kg ?? 70, gasto),
    pesoTendenciaKg: kg === null ? null : Math.round(kg * 10) / 10,
    promedioKcal,
    diasRegistrados: conDatos.length,
  };
}

export const NOMBRE_DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
