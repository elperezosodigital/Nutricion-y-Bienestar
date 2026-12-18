import { cruzaCon, minutosSesion, volumenSesion } from './ejercicios';
import { sumarDias } from './fechas';
import type { Datos } from './store';
import type { EntrenoReloj, Sesion } from './types';

/** Un elemento del historial: sesión de gym (con su entreno del reloj si coincide) o entreno solo del reloj. */
export type ItemHistorial =
  | { clase: 'gym'; fecha: string; inicio: string; sesion: Sesion; reloj: EntrenoReloj | null }
  | { clase: 'reloj'; fecha: string; inicio: string; reloj: EntrenoReloj };

export function historialCompleto(d: Datos): ItemHistorial[] {
  const usados = new Set<string>();
  const items: ItemHistorial[] = d.sesiones.map(ses => {
    const reloj = cruzaCon(ses, d.entrenosReloj);
    if (reloj) usados.add(reloj.id);
    return { clase: 'gym', fecha: ses.fecha, inicio: ses.inicio, sesion: ses, reloj };
  });
  for (const r of d.entrenosReloj) {
    if (!usados.has(r.id) && !r.deNutriDuo) items.push({ clase: 'reloj', fecha: r.fecha, inicio: r.inicio, reloj: r });
  }
  return items.sort((a, b) => b.inicio.localeCompare(a.inicio));
}

export const minutosItem = (x: ItemHistorial) => (x.clase === 'gym' ? x.reloj?.minutos ?? minutosSesion(x.sesion) : x.reloj.minutos);
export const kcalItem = (x: ItemHistorial) => x.reloj?.kcal ?? null;

export interface SemanaEjercicio {
  fechas: string[];
  minutosPorDia: number[];
  entrenos: number;
  minutos: number;
  kcal: number;
  volumen: number;
}

/** Últimos 7 días (hoy incluido). */
export function semanaEjercicio(d: Datos, hasta: string): SemanaEjercicio {
  const fechas = Array.from({ length: 7 }, (_, i) => sumarDias(hasta, i - 6));
  const items = historialCompleto(d).filter(x => x.fecha >= fechas[0] && x.fecha <= hasta);
  return {
    fechas,
    minutosPorDia: fechas.map(f => items.filter(x => x.fecha === f).reduce((t, x) => t + minutosItem(x), 0)),
    entrenos: items.length,
    minutos: items.reduce((t, x) => t + minutosItem(x), 0),
    kcal: items.reduce((t, x) => t + (kcalItem(x) ?? 0), 0),
    volumen: items.reduce((t, x) => t + (x.clase === 'gym' ? volumenSesion(x.sesion) : 0), 0),
  };
}
