import { EJERCICIOS_BASE } from './ejercicios';
import type { Ejercicio, Equipo, PerfilGym, Rutina } from './types';

/** Equipo que cada lugar puede tener: el que es "máquina" se elige una por una. */
export const ES_MAQUINA = (e: Ejercicio) => e.equipo === 'maquina' || e.equipo === 'polea';

export function disponible(e: Ejercicio, gym: PerfilGym): boolean {
  if (e.equipo === 'pesoCorporal') return true;
  if (!gym.equipos.includes(e.equipo)) return false;
  return !(ES_MAQUINA(e) && gym.sinMaquinas.includes(e.id));
}

// Palabras que dicen qué movimiento es, para buscar un reemplazo parecido.
const MOVIMIENTOS = [
  'press', 'remo', 'curl', 'sentadilla', 'peso muerto', 'jalón', 'dominadas', 'extensión', 'elevaciones', 'aperturas',
  'zancadas', 'hip thrust', 'puente', 'femoral', 'pantorrillas', 'fondos', 'plancha', 'crunch', 'abdominales', 'face pull',
  'encogimientos', 'pullover', 'patada', 'lagartijas', 'cruce', 'prensa', 'buenos días', 'abducción', 'aducción',
];
const movimientoDe = (nombre: string) => {
  const n = nombre.toLowerCase();
  return MOVIMIENTOS.filter(m => n.includes(m));
};

// Si falta el equipo, qué conviene usar en su lugar (de más a menos parecido).
const PARECIDO: Record<Equipo, Equipo[]> = {
  barra: ['mancuernas', 'maquina', 'kettlebell', 'polea', 'banda', 'pesoCorporal'],
  mancuernas: ['kettlebell', 'barra', 'polea', 'banda', 'maquina', 'pesoCorporal'],
  maquina: ['polea', 'mancuernas', 'barra', 'banda', 'kettlebell', 'pesoCorporal'],
  polea: ['banda', 'mancuernas', 'maquina', 'kettlebell', 'barra', 'pesoCorporal'],
  kettlebell: ['mancuernas', 'barra', 'banda', 'pesoCorporal', 'polea', 'maquina'],
  banda: ['polea', 'mancuernas', 'pesoCorporal', 'kettlebell', 'maquina', 'barra'],
  pesoCorporal: ['banda', 'mancuernas', 'kettlebell', 'polea', 'maquina', 'barra'],
  cardio: ['pesoCorporal', 'kettlebell', 'banda', 'mancuernas', 'barra', 'maquina'],
};

/** Ejercicios para reemplazar a `e` con lo que hay en `gym`, del más parecido al menos. */
export function alternativas(e: Ejercicio, gym: PerfilGym, propios: Ejercicio[], evitar: string[] = [], max = 4): Ejercicio[] {
  const mov = movimientoDe(e.nombre);
  const orden = PARECIDO[e.equipo];
  return [...EJERCICIOS_BASE, ...propios]
    .filter(x => x.id !== e.id && x.grupo === e.grupo && !evitar.includes(x.id) && disponible(x, gym))
    .map(x => {
      const comunes = movimientoDe(x.nombre).filter(m => mov.includes(m)).length;
      const rango = orden.indexOf(x.equipo);
      return { x, puntos: comunes * 10 + (rango < 0 ? 0 : 6 - rango) };
    })
    .sort((a, b) => b.puntos - a.puntos)
    .slice(0, max)
    .map(p => p.x);
}

/**
 * Copia la rutina cambiando cada ejercicio que no se puede hacer en `gym`
 * por el reemplazo elegido (o el primero sugerido). Las series y repeticiones se mantienen.
 * Devuelve también los que no tienen reemplazo, que se quitan.
 */
export function adaptarRutina(
  r: Rutina,
  gym: PerfilGym,
  todos: (id: string) => Ejercicio | undefined,
  propios: Ejercicio[],
  elegidos: Record<string, string>,
): { rutina: Rutina; cambios: { de: string; a: string | null }[] } {
  const cambios: { de: string; a: string | null }[] = [];
  const usados = r.ejercicios.map(x => x.ejercicioId);
  const ejercicios = r.ejercicios.flatMap(er => {
    const e = todos(er.ejercicioId);
    if (!e || disponible(e, gym)) return [er];
    const a = elegidos[er.ejercicioId] ?? alternativas(e, gym, propios, usados)[0]?.id ?? null;
    cambios.push({ de: er.ejercicioId, a });
    return a ? [{ ...er, ejercicioId: a }] : [];
  });
  return { rutina: { ...r, ejercicios }, cambios };
}
