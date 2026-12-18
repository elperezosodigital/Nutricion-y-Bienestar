/**
 * Qué comparte cada persona con su pareja. Todo empieza privado: cada categoría
 * está "sin preguntar" hasta que la persona dice sí o no, y la app va preguntando.
 */
export type CategoriaCompartir =
  | 'comida'
  | 'peso'
  | 'actividad'
  | 'entrenos'
  | 'sueno'
  | 'recuperacion'
  | 'ciclo'
  | 'alimentos'
  | 'racha';

/** true: comparte; false: no; ausente: todavía no se le preguntó (cuenta como no). */
export type Compartir = Partial<Record<CategoriaCompartir, boolean>>;

export const CATEGORIAS: { clave: CategoriaCompartir; nombre: string; pregunta: string; detalle: string; soloMujer?: boolean }[] = [
  { clave: 'comida', nombre: 'Calorías y macros', pregunta: '¿Tu pareja puede ver tus calorías y macros del día?', detalle: 'Solo los totales del día, no lo que comiste.' },
  { clave: 'peso', nombre: 'Peso', pregunta: '¿Tu pareja puede ver tu peso?', detalle: 'El peso tendencia y cuánto cambió. Nunca el pesaje de cada día.' },
  { clave: 'actividad', nombre: 'Pasos y anillos', pregunta: '¿Tu pareja puede ver tus pasos y anillos?', detalle: 'Pasos, calorías activas y los tres anillos del día.' },
  { clave: 'entrenos', nombre: 'Entrenos', pregunta: '¿Tu pareja puede ver cuántos entrenos hiciste?', detalle: 'Cuántos entrenos por día, no los pesos ni las rutinas.' },
  { clave: 'sueno', nombre: 'Sueño', pregunta: '¿Tu pareja puede ver cuánto dormiste?', detalle: 'Las horas de sueño de cada noche.' },
  { clave: 'recuperacion', nombre: 'Recuperación', pregunta: '¿Tu pareja puede ver tu puntaje de recuperación?', detalle: 'El puntaje de 0 a 100 de cada día.' },
  { clave: 'ciclo', nombre: 'Ciclo menstrual', pregunta: '¿Tu pareja puede ver en qué fase del ciclo estás?', detalle: 'Solo la fase y cuántos días faltan para la regla. Nunca tus síntomas ni notas.', soloMujer: true },
  { clave: 'alimentos', nombre: 'Mis alimentos', pregunta: '¿Compartís los alimentos que creaste con tu pareja?', detalle: 'Así no tienen que crear dos veces la misma etiqueta o receta.' },
  { clave: 'racha', nombre: 'Racha y misión de pareja', pregunta: '¿Participás en la racha y la misión semanal de pareja?', detalle: 'Cuenta si registraste el día y suma tus minutos de ejercicio a la meta de los dos.' },
];

export const comparte = (c: Compartir, k: CategoriaCompartir) => c[k] === true;

/** La próxima categoría que todavía no se preguntó. */
export function siguientePregunta(c: Compartir, esMujer: boolean) {
  return CATEGORIAS.find(x => c[x.clave] === undefined && (!x.soloMujer || esMujer)) ?? null;
}
