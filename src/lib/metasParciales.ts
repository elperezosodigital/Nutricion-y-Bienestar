import { pesoTendencia } from './calculos';
import type { Pesaje } from './types';

/** Metas parciales cada `paso` kg entre el peso inicial (tendencia) y la meta. */
export function metasParciales(pesajes: Pesaje[], metaKg: number | null, paso: number) {
  const t = pesoTendencia(pesajes);
  if (!metaKg || t.length < 2 || paso <= 0) return null;
  const inicio = t[0].kg, actual = t[t.length - 1].kg;
  const baja = metaKg < inicio;
  const hitos: number[] = [];
  for (let k = 1; k < 100; k++) {
    const v = Math.round((baja ? inicio - k * paso : inicio + k * paso) * 10) / 10;
    if (baja ? v <= metaKg : v >= metaKg) break;
    hitos.push(v);
  }
  hitos.push(metaKg);
  const logrados = hitos.filter(h => (baja ? actual <= h : actual >= h));
  const siguiente = hitos.find(h => (baja ? actual > h : actual < h)) ?? null;
  return { inicio, actual, hitos, logrados, siguiente, falta: siguiente != null ? Math.abs(actual - siguiente) : 0 };
}
