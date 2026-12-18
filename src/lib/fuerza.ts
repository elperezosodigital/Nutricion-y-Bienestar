import { pesoTendencia } from './calculos';
import { historialEjercicio } from './ejercicios';
import type { Datos } from './store';

/**
 * Puntaje de fuerza propio, de 0 a 100: 1RM estimado dividido por el peso corporal,
 * comparado con un nivel muy alto para el sexo, y ajustado por edad (después de los 40
 * y antes de los 23 cuenta un poco más). Es una guía, no una tabla oficial.
 */
const ELITE: Record<string, { hombre: number; mujer: number }> = {
  sentadilla: { hombre: 2.5, mujer: 1.9 },
  'press-banca': { hombre: 2.0, mujer: 1.3 },
  'peso-muerto': { hombre: 3.0, mujer: 2.3 },
  'press-militar': { hombre: 1.3, mujer: 0.85 },
};
export const EJERCICIOS_FUERZA = Object.keys(ELITE);

export const NIVELES = [
  { min: 0, nombre: 'Principiante' },
  { min: 30, nombre: 'Novato' },
  { min: 50, nombre: 'Intermedio' },
  { min: 70, nombre: 'Avanzado' },
  { min: 85, nombre: 'Élite' },
];

export function factorEdad(edad: number) {
  if (edad > 40) return 1 + Math.min(40, edad - 40) * 0.01;
  if (edad < 23) return 1 + (23 - edad) * 0.01;
  return 1;
}

export function puntajeFuerza(d: Datos, ejercicioId: string, unoRM?: number) {
  const elite = ELITE[ejercicioId];
  if (!elite) return null;
  const rm = unoRM ?? Math.max(0, ...historialEjercicio(ejercicioId, d.sesiones.filter(x => x.fin)).map(h => h.unoRM));
  if (!rm) return null;
  const t = pesoTendencia(d.pesajes);
  const kg = t.length ? t[t.length - 1].kg : null;
  if (!kg) return null;
  const ratio = rm / kg;
  const puntaje = Math.min(100, Math.round((ratio / elite[d.perfil.sexo]) * 100 * factorEdad(d.perfil.edad)));
  const nivel = [...NIVELES].reverse().find(n => puntaje >= n.min)!.nombre;
  return { puntaje, nivel, ratio: Math.round(ratio * 100) / 100 };
}

/** Puntaje general: promedio de los ejercicios base que tengan datos. */
export function puntajeGeneral(d: Datos) {
  const lista = EJERCICIOS_FUERZA.map(id => ({ id, p: puntajeFuerza(d, id) })).filter(x => x.p);
  if (!lista.length) return null;
  const puntaje = Math.round(lista.reduce((t, x) => t + (x.p?.puntaje ?? 0), 0) / lista.length);
  return { puntaje, nivel: [...NIVELES].reverse().find(n => puntaje >= n.min)!.nombre, ejercicios: lista };
}

/** Mejor 1RM del año (y si superó el de siempre). */
export function recordAnio(d: Datos, ejercicioId: string, anio: string) {
  const hist = historialEjercicio(ejercicioId, d.sesiones.filter(x => x.fin));
  const delAnio = hist.filter(h => h.fecha.startsWith(anio));
  if (!delAnio.length) return null;
  const mejorAnio = delAnio.reduce((a, b) => (b.unoRM > a.unoRM ? b : a));
  const antes = hist.filter(h => h.fecha < `${anio}-01-01`);
  const mejorAntes = antes.length ? Math.max(...antes.map(h => h.unoRM)) : 0;
  return { ...mejorAnio, superaHistorico: mejorAnio.unoRM > mejorAntes && mejorAntes > 0 };
}
