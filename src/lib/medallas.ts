import { historialEjercicio } from './ejercicios';
import { cerroMover, cerroTodos } from './fitness';
import { desdeFecha, sumarDias } from './fechas';
import type { Datos } from './store';

export interface Medalla {
  id: string;
  nombre: string;
  descripcion: string;
  /** Nombre de ícono de Ionicons. */
  icono: string;
  color: string;
  logrado: boolean;
  /** Veces que se ganó (para las que se repiten). */
  veces?: number;
  /** Primera fecha en que se ganó. */
  fecha?: string;
  /** Avance hacia la medalla cuando no se ha ganado. */
  avance?: [number, number];
  grupo: 'Actividad' | 'Gym' | 'Nutrición' | 'Cuerpo';
}

const ROJO = '#F2545B', VERDE = '#5DBB7A', AZUL = '#4D8DF7', ORO = '#F2C94C', CIAN = '#3FD0E0', MORADO = '#A78BFA';

/** Racha más larga de días seguidos que cumplen una condición. */
function mejorRacha(fechas: string[], cumple: (f: string) => boolean): { mejor: number; finMejor?: string } {
  let actual = 0, mejor = 0, finMejor: string | undefined, previa: string | null = null;
  for (const f of [...fechas].sort()) {
    if (!cumple(f)) { actual = 0; previa = f; continue; }
    actual = previa && sumarDias(previa, 1) === f && actual > 0 ? actual + 1 : 1;
    previa = f;
    if (actual > mejor) { mejor = actual; finMejor = f; }
  }
  return { mejor, finMejor };
}

export function medallas(d: Datos): Medalla[] {
  const out: Medalla[] = [];
  const fit = Object.keys(d.fitness).sort();
  const add = (m: Omit<Medalla, 'logrado'> & { logrado?: boolean }) => out.push({ logrado: false, ...m });

  // ── Actividad ──
  const rachaMover = mejorRacha(fit, f => cerroMover(d.fitness[f]));
  for (const [n, color] of [[7, ROJO], [30, ORO], [100, MORADO], [365, CIAN]] as const) {
    add({ id: `racha-${n}`, grupo: 'Actividad', nombre: `Racha de ${n} días`, descripcion: `Cerrá el anillo Moverse ${n} días seguidos.`, icono: 'flame', color, logrado: rachaMover.mejor >= n, fecha: rachaMover.mejor >= n ? rachaMover.finMejor : undefined, avance: [Math.min(rachaMover.mejor, n), n] });
  }
  const dobles = fit.filter(f => { const x = d.fitness[f]; return x.mover != null && !!x.moverMeta && x.mover >= 2 * x.moverMeta; });
  add({ id: 'doble', grupo: 'Actividad', nombre: 'Doble meta', descripcion: 'Llegá al doble de tu meta de Moverse en un día.', icono: 'flash', color: ROJO, logrado: dobles.length > 0, veces: dobles.length, fecha: dobles[0] });
  const triples = fit.filter(f => { const x = d.fitness[f]; return x.mover != null && !!x.moverMeta && x.mover >= 3 * x.moverMeta; });
  add({ id: 'triple', grupo: 'Actividad', nombre: 'Triple meta', descripcion: 'Llegá al triple de tu meta de Moverse en un día.', icono: 'rocket', color: ORO, logrado: triples.length > 0, veces: triples.length, fecha: triples[0] });
  // Semana perfecta: lunes a domingo con los tres anillos.
  const lunes = fit.filter(f => desdeFecha(f).getDay() === 1);
  const perfectas = lunes.filter(l => Array.from({ length: 7 }, (_, i) => sumarDias(l, i)).every(f => cerroTodos(d.fitness[f])));
  add({ id: 'semana-perfecta', grupo: 'Actividad', nombre: 'Semana perfecta', descripcion: 'Cerrá los tres anillos todos los días de una semana (lunes a domingo).', icono: 'calendar', color: VERDE, logrado: perfectas.length > 0, veces: perfectas.length, fecha: perfectas[0] && sumarDias(perfectas[0], 6) });
  const tresAnillos = fit.filter(f => cerroTodos(d.fitness[f]));
  add({ id: 'tres-anillos', grupo: 'Actividad', nombre: 'Tres de tres', descripcion: 'Cerrá los tres anillos en un mismo día.', icono: 'ellipse', color: CIAN, logrado: tresAnillos.length > 0, veces: tresAnillos.length, fecha: tresAnillos[0] });
  const pasosDia = (f: string) => d.fitness[f]?.pasos ?? d.salud[f]?.pasos ?? 0;
  const diasPasos = [...new Set([...fit, ...Object.keys(d.salud)])].sort();
  for (const [n, color] of [[10000, AZUL], [20000, MORADO]] as const) {
    const dias = diasPasos.filter(f => pasosDia(f) >= n);
    add({ id: `pasos-${n}`, grupo: 'Actividad', nombre: `${n / 1000} mil pasos`, descripcion: `Caminá ${n.toLocaleString('es-CR')} pasos en un día.`, icono: 'walk', color, logrado: dias.length > 0, veces: dias.length, fecha: dias[0] });
  }
  const recordMover = fit.reduce((m, f) => Math.max(m, d.fitness[f].mover ?? 0), 0);
  if (recordMover > 0) add({ id: 'record-mover', grupo: 'Actividad', nombre: 'Récord de Moverse', descripcion: `Tu día más activo: ${Math.round(recordMover)} kcal.`, icono: 'trophy', color: ORO, logrado: true, fecha: fit.find(f => d.fitness[f].mover === recordMover) });

  // ── Gym ──
  const sesiones = d.sesiones.filter(x => x.fin).sort((a, b) => a.inicio.localeCompare(b.inicio));
  for (const [n, color] of [[1, VERDE], [10, AZUL], [50, ORO], [100, MORADO], [250, ROJO]] as const) {
    add({ id: `gym-${n}`, grupo: 'Gym', nombre: n === 1 ? 'Primer entreno' : `${n} entrenos`, descripcion: n === 1 ? 'Terminá tu primera sesión de gym en la app.' : `Completá ${n} sesiones de gym.`, icono: 'barbell', color, logrado: sesiones.length >= n, fecha: sesiones[n - 1]?.fecha, avance: [Math.min(sesiones.length, n), n] });
  }
  const ids = [...new Set(sesiones.flatMap(x => x.ejercicios.map(e => e.ejercicioId)))];
  let records = 0;
  for (const id of ids) {
    const h = historialEjercicio(id, sesiones);
    let mejor = 0;
    h.forEach((m, i) => { if (i > 0 && m.unoRM > mejor + 0.01) records++; mejor = Math.max(mejor, m.unoRM); });
  }
  add({ id: 'records', grupo: 'Gym', nombre: 'Rompe récords', descripcion: 'Superá tu 1RM estimado en cualquier ejercicio.', icono: 'medal', color: ORO, logrado: records > 0, veces: records });
  const semanasGym = new Set(sesiones.map(x => { const f = desdeFecha(x.fecha); f.setDate(f.getDate() - ((f.getDay() + 6) % 7)); return f.toDateString(); }));
  add({ id: 'constancia', grupo: 'Gym', nombre: 'Constancia', descripcion: 'Entrená al menos una vez por semana durante 8 semanas.', icono: 'repeat', color: VERDE, logrado: semanasGym.size >= 8, avance: [Math.min(semanasGym.size, 8), 8] });
  const entrenosReloj = d.entrenosReloj.filter(x => !x.deNutriDuo);
  const km = entrenosReloj.reduce((t, x) => t + (x.distanciaKm ?? 0), 0);
  add({ id: 'km-100', grupo: 'Gym', nombre: '100 km', descripcion: 'Sumá 100 km corriendo, caminando o en bici con el reloj.', icono: 'map', color: CIAN, logrado: km >= 100, avance: [Math.min(Math.round(km), 100), 100] });

  // ── Nutrición ──
  const diasComida = [...new Set(d.entradas.map(e => e.fecha))].sort();
  const rachaComida = mejorRacha(diasComida, () => true);
  for (const [n, color] of [[7, VERDE], [30, ORO], [100, MORADO]] as const) {
    add({ id: `registro-${n}`, grupo: 'Nutrición', nombre: `${n} días anotando`, descripcion: `Anotá tu comida ${n} días seguidos.`, icono: 'nutrition', color, logrado: rachaComida.mejor >= n, fecha: rachaComida.mejor >= n ? rachaComida.finMejor : undefined, avance: [Math.min(rachaComida.mejor, n), n] });
  }
  add({ id: 'checkins', grupo: 'Nutrición', nombre: 'Un mes de check-ins', descripcion: 'Hacé 4 check-ins semanales.', icono: 'checkmark-done', color: AZUL, logrado: d.checkins.length >= 4, avance: [Math.min(d.checkins.length, 4), 4] });

  // ── Cuerpo ──
  const pesos = [...d.pesajes].sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (pesos.length > 1) {
    const cambio = pesos[0].kg - Math.min(...pesos.map(p => p.kg));
    for (const n of [2, 5, 10]) {
      add({ id: `baja-${n}`, grupo: 'Cuerpo', nombre: `−${n} kg`, descripcion: `Bajá ${n} kg desde tu primer pesaje.`, icono: 'trending-down', color: VERDE, logrado: cambio >= n, avance: [Math.min(Math.round(cambio * 10) / 10, n), n] });
    }
  }
  add({ id: 'fotos', grupo: 'Cuerpo', nombre: 'Antes y después', descripcion: 'Guardá fotos de progreso en dos fechas distintas.', icono: 'images', color: MORADO, logrado: d.medidas.filter(m => m.fotos?.length).length >= 2 });

  return out;
}
