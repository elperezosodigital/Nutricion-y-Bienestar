import { sumarDias } from './fechas';
import type { Datos } from './store';
import type { DiaFitness } from './types';

/** Avance de cada anillo (1 = meta cumplida). */
export function avancesAnillos(d: DiaFitness | undefined): [number, number, number] {
  if (!d) return [0, 0, 0];
  const r = (v: number | null, m: number | null) => (v != null && m ? v / m : 0);
  return [r(d.mover, d.moverMeta), r(d.ejercicio, d.ejercicioMeta), r(d.dePie, d.dePieMeta)];
}

export const cerroMover = (d: DiaFitness | undefined) => !!d && d.mover != null && !!d.moverMeta && d.mover >= d.moverMeta;
export const cerroTodos = (d: DiaFitness | undefined) => avancesAnillos(d).every(a => a >= 1) && !!d?.moverMeta;

/** Pasos del día: primero Fitness, si no lo leído de Salud para el Panel. */
export function pasosDe(datos: Datos, fecha: string): number | null {
  return datos.fitness[fecha]?.pasos ?? datos.salud[fecha]?.pasos ?? null;
}

/** Racha de días seguidos con el anillo Moverse cerrado, terminando hoy o ayer. */
export function rachaMover(datos: Datos, hoy: string): number {
  let f = cerroMover(datos.fitness[hoy]) ? hoy : sumarDias(hoy, -1);
  let n = 0;
  while (cerroMover(datos.fitness[f])) {
    n++;
    f = sumarDias(f, -1);
  }
  return n;
}

export type ClaveTendencia = 'mover' | 'ejercicio' | 'dePie' | 'pasos' | 'distanciaKm' | 'velocidadKmh' | 'vo2max' | 'fcReposo' | 'hrv' | 'spo2' | 'respiracion' | 'tempMuneca';

export const TENDENCIAS: { clave: ClaveTendencia; nombre: string; unidad: string; decimales: number; /** true si subir es bueno. */ mejorArriba: boolean | null }[] = [
  { clave: 'mover', nombre: 'Moverse', unidad: 'kcal', decimales: 0, mejorArriba: true },
  { clave: 'ejercicio', nombre: 'Ejercicio', unidad: 'min', decimales: 0, mejorArriba: true },
  { clave: 'dePie', nombre: 'De pie', unidad: 'h', decimales: 0, mejorArriba: true },
  { clave: 'pasos', nombre: 'Pasos', unidad: 'pasos', decimales: 0, mejorArriba: true },
  { clave: 'distanciaKm', nombre: 'Distancia', unidad: 'km', decimales: 1, mejorArriba: true },
  { clave: 'velocidadKmh', nombre: 'Velocidad al caminar', unidad: 'km/h', decimales: 1, mejorArriba: true },
  { clave: 'vo2max', nombre: 'Capacidad cardiovascular (VO₂ máx.)', unidad: 'ml/kg/min', decimales: 1, mejorArriba: true },
  { clave: 'fcReposo', nombre: 'Pulso en reposo', unidad: 'lpm', decimales: 0, mejorArriba: false },
  { clave: 'hrv', nombre: 'Variabilidad del pulso', unidad: 'ms', decimales: 0, mejorArriba: true },
  { clave: 'spo2', nombre: 'Oxígeno en sangre', unidad: '%', decimales: 1, mejorArriba: null },
  { clave: 'respiracion', nombre: 'Respiración al dormir', unidad: 'rpm', decimales: 1, mejorArriba: null },
  { clave: 'tempMuneca', nombre: 'Temperatura de la muñeca', unidad: '°C', decimales: 2, mejorArriba: null },
];

export interface Tendencia {
  clave: ClaveTendencia;
  prom90: number | null;
  prom365: number | null;
  /** 'sube' | 'baja' | 'igual' comparando 90 días con el año (umbral 3 %). */
  direccion: 'sube' | 'baja' | 'igual' | null;
  /** Promedio por mes, del más viejo al más nuevo (hasta 12). */
  porMes: number[];
}

const promedio = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);

export function tendencias(datos: Datos, hoy: string): Tendencia[] {
  const fechas = Object.keys(datos.fitness).sort();
  const desde90 = sumarDias(hoy, -89), desde365 = sumarDias(hoy, -364);
  return TENDENCIAS.map(({ clave }) => {
    const valores = (desde: string) => fechas.filter(f => f >= desde && f <= hoy).map(f => datos.fitness[f][clave]).filter((x): x is number => x != null);
    const prom90 = promedio(valores(desde90));
    const prom365 = promedio(valores(desde365));
    let direccion: Tendencia['direccion'] = null;
    if (prom90 != null && prom365 != null && valores(desde365).length >= 30) {
      const cambio = prom365 ? (prom90 - prom365) / Math.abs(prom365) : 0;
      direccion = Math.abs(cambio) < 0.03 ? 'igual' : cambio > 0 ? 'sube' : 'baja';
    }
    const meses = new Map<string, number[]>();
    for (const f of fechas.filter(f => f >= desde365 && f <= hoy)) {
      const v = datos.fitness[f][clave];
      if (v == null) continue;
      const m = f.slice(0, 7);
      meses.set(m, [...(meses.get(m) ?? []), v]);
    }
    const porMes = [...meses.keys()].sort().map(m => promedio(meses.get(m) as number[]) as number);
    return { clave, prom90, prom365, direccion, porMes };
  });
}
