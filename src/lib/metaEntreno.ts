import { minutosSesion } from './ejercicios';
import { sumarDias } from './fechas';
import { calcularResumen } from './resumen';
import { historialCompleto, type ItemHistorial } from './resumenEjercicio';
import type { Datos } from './store';
import type { Macros } from './types';

export interface MetaDelDia {
  meta: Macros;
  base: Macros;
  /** Calorías sumadas (o restadas) por el entreno de ese día. */
  ajusteKcal: number;
  /** Gramos de proteína extra por un día de fuerza. */
  ajusteProteina: number;
  motivo: string | null;
}

/** Calorías de los entrenos de un día: las del reloj, o 5 kcal por minuto de gym sin reloj. */
function kcalEntrenos(items: ItemHistorial[], fecha: string): number {
  return items
    .filter(x => x.fecha === fecha)
    .reduce((t, x) => t + (x.reloj?.kcal ?? (x.clase === 'gym' ? minutosSesion(x.sesion) * 5 : 0)), 0);
}

/**
 * Meta del día según el entreno. El gasto de la semana ya incluye tu actividad
 * promedio, así que solo se reparte la diferencia: los días con más entreno que
 * tu promedio suben (60 % de la diferencia, más carbos) y los de descanso bajan.
 * En la semana el total queda casi igual.
 */
export function metaDelDia(d: Datos, fecha: string): MetaDelDia {
  const resumen = calcularResumen(d);
  const base = resumen.meta;
  // Enfermo o lesionado: comer en mantenimiento, sin déficit.
  if (d.pausa && (d.pausa.tipo === 'enfermo' || d.pausa.tipo === 'lesion') && fecha >= d.pausa.desde && base.kcal < resumen.gasto) {
    const extra = resumen.gasto - base.kcal;
    const meta = { ...base, kcal: resumen.gasto, carbos: Math.round(base.carbos + extra / 4) };
    return { meta, base, ajusteKcal: extra, ajusteProteina: 0, motivo: 'Modo pausa: hoy comé en mantenimiento para recuperarte.' };
  }
  if (!d.ajustes.metaSegunEntreno) return { meta: base, base, ajusteKcal: 0, ajusteProteina: 0, motivo: null };
  const items = historialCompleto(d);
  const previos = Array.from({ length: 28 }, (_, i) => kcalEntrenos(items, sumarDias(fecha, -i - 1)));
  if (!previos.some(x => x > 0)) return { meta: base, base, ajusteKcal: 0, ajusteProteina: 0, motivo: null };
  const promedio = previos.reduce((a, b) => a + b, 0) / 28;
  const hoyKcal = kcalEntrenos(items, fecha);
  const ajusteKcal = Math.max(-300, Math.min(600, Math.round(((hoyKcal - promedio) * 0.6) / 10) * 10));
  const fuerza = items.some(x => x.fecha === fecha && (x.clase === 'gym' || /Pesas|Fuerza/.test(x.reloj.tipo)));
  const ajusteProteina = fuerza ? Math.round(base.proteina * 0.1) : 0;
  const meta: Macros = {
    kcal: base.kcal + ajusteKcal,
    proteina: base.proteina + ajusteProteina,
    grasa: base.grasa,
    carbos: Math.max(0, Math.round(base.carbos + (ajusteKcal - ajusteProteina * 4) / 4)),
  };
  const motivo =
    ajusteKcal > 0
      ? `Día de entreno: +${ajusteKcal} kcal${ajusteProteina ? ` y +${ajusteProteina} g de proteína` : ''}`
      : ajusteKcal < 0
        ? `Día de descanso: ${ajusteKcal} kcal (se compensan los días de entreno)`
        : ajusteProteina
          ? `Día de fuerza: +${ajusteProteina} g de proteína`
          : null;
  return { meta, base, ajusteKcal, ajusteProteina, motivo };
}
