import type { Ejercicio, EjercicioSesion, Equipo, GrupoMuscular, PerfilGym, Sesion } from './types';
import { aKg, peso } from './unidades';

export const GRUPOS: Record<GrupoMuscular, string> = {
  pecho: 'Pecho',
  espalda: 'Espalda',
  hombros: 'Hombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  piernas: 'Piernas',
  gluteos: 'Glúteos',
  abdomen: 'Abdomen',
  cardio: 'Cardio',
  cuerpo: 'Cuerpo completo',
};

export const EQUIPOS: Record<Equipo, string> = {
  barra: 'Barra',
  mancuernas: 'Mancuernas',
  maquina: 'Máquina',
  polea: 'Polea',
  pesoCorporal: 'Peso corporal',
  kettlebell: 'Kettlebell',
  banda: 'Banda',
  cardio: 'Cardio',
};

const e = (id: string, nombre: string, grupo: GrupoMuscular, equipo: Equipo): Ejercicio => ({ id, nombre, grupo, equipo });

/** Biblioteca base de ejercicios. Los ids no cambian nunca: el historial los usa. */
export const EJERCICIOS_BASE: Ejercicio[] = [
  // Pecho
  e('press-banca', 'Press de banca', 'pecho', 'barra'),
  e('press-inclinado-barra', 'Press inclinado con barra', 'pecho', 'barra'),
  e('press-banca-mancuernas', 'Press de banca con mancuernas', 'pecho', 'mancuernas'),
  e('press-inclinado-mancuernas', 'Press inclinado con mancuernas', 'pecho', 'mancuernas'),
  e('aperturas-mancuernas', 'Aperturas con mancuernas', 'pecho', 'mancuernas'),
  e('cruce-poleas', 'Cruce de poleas', 'pecho', 'polea'),
  e('press-pecho-maquina', 'Press de pecho en máquina', 'pecho', 'maquina'),
  e('pec-deck', 'Pec deck (mariposa)', 'pecho', 'maquina'),
  e('lagartijas', 'Lagartijas', 'pecho', 'pesoCorporal'),
  e('fondos', 'Fondos en paralelas', 'pecho', 'pesoCorporal'),
  // Espalda
  e('peso-muerto', 'Peso muerto', 'espalda', 'barra'),
  e('remo-barra', 'Remo con barra', 'espalda', 'barra'),
  e('remo-mancuerna', 'Remo con mancuerna', 'espalda', 'mancuernas'),
  e('jalon-pecho', 'Jalón al pecho', 'espalda', 'polea'),
  e('jalon-agarre-cerrado', 'Jalón con agarre cerrado', 'espalda', 'polea'),
  e('remo-polea-sentado', 'Remo sentado en polea', 'espalda', 'polea'),
  e('remo-maquina', 'Remo en máquina', 'espalda', 'maquina'),
  e('dominadas', 'Dominadas', 'espalda', 'pesoCorporal'),
  e('dominadas-asistidas', 'Dominadas asistidas', 'espalda', 'maquina'),
  e('pullover-polea', 'Pullover en polea', 'espalda', 'polea'),
  e('hiperextensiones', 'Hiperextensiones', 'espalda', 'pesoCorporal'),
  // Hombros
  e('press-militar', 'Press militar', 'hombros', 'barra'),
  e('press-hombro-mancuernas', 'Press de hombro con mancuernas', 'hombros', 'mancuernas'),
  e('press-hombro-maquina', 'Press de hombro en máquina', 'hombros', 'maquina'),
  e('elevaciones-laterales', 'Elevaciones laterales', 'hombros', 'mancuernas'),
  e('elevaciones-laterales-polea', 'Elevaciones laterales en polea', 'hombros', 'polea'),
  e('elevaciones-frontales', 'Elevaciones frontales', 'hombros', 'mancuernas'),
  e('pajaros', 'Pájaros (deltoides posterior)', 'hombros', 'mancuernas'),
  e('face-pull', 'Face pull', 'hombros', 'polea'),
  e('encogimientos', 'Encogimientos de hombros', 'hombros', 'mancuernas'),
  // Bíceps
  e('curl-barra', 'Curl con barra', 'biceps', 'barra'),
  e('curl-mancuernas', 'Curl con mancuernas', 'biceps', 'mancuernas'),
  e('curl-martillo', 'Curl martillo', 'biceps', 'mancuernas'),
  e('curl-predicador', 'Curl predicador', 'biceps', 'maquina'),
  e('curl-polea', 'Curl en polea', 'biceps', 'polea'),
  e('curl-concentrado', 'Curl concentrado', 'biceps', 'mancuernas'),
  // Tríceps
  e('extension-triceps-polea', 'Extensión de tríceps en polea', 'triceps', 'polea'),
  e('extension-triceps-cuerda', 'Extensión de tríceps con cuerda', 'triceps', 'polea'),
  e('press-frances', 'Press francés', 'triceps', 'barra'),
  e('extension-sobre-cabeza', 'Extensión sobre la cabeza', 'triceps', 'mancuernas'),
  e('patada-triceps', 'Patada de tríceps', 'triceps', 'mancuernas'),
  e('press-cerrado', 'Press de banca agarre cerrado', 'triceps', 'barra'),
  e('fondos-banco', 'Fondos en banco', 'triceps', 'pesoCorporal'),
  // Piernas
  e('sentadilla', 'Sentadilla', 'piernas', 'barra'),
  e('sentadilla-frontal', 'Sentadilla frontal', 'piernas', 'barra'),
  e('sentadilla-goblet', 'Sentadilla goblet', 'piernas', 'mancuernas'),
  e('prensa', 'Prensa de piernas', 'piernas', 'maquina'),
  e('hack-squat', 'Sentadilla hack', 'piernas', 'maquina'),
  e('extension-cuadriceps', 'Extensión de cuádriceps', 'piernas', 'maquina'),
  e('curl-femoral-acostado', 'Curl femoral acostado', 'piernas', 'maquina'),
  e('curl-femoral-sentado', 'Curl femoral sentado', 'piernas', 'maquina'),
  e('peso-muerto-rumano', 'Peso muerto rumano', 'piernas', 'barra'),
  e('zancadas', 'Zancadas', 'piernas', 'mancuernas'),
  e('sentadilla-bulgara', 'Sentadilla búlgara', 'piernas', 'mancuernas'),
  e('pantorrillas-pie', 'Pantorrillas de pie', 'piernas', 'maquina'),
  e('pantorrillas-sentado', 'Pantorrillas sentado', 'piernas', 'maquina'),
  // Glúteos
  e('hip-thrust', 'Hip thrust', 'gluteos', 'barra'),
  e('puente-gluteo', 'Puente de glúteo', 'gluteos', 'pesoCorporal'),
  e('patada-gluteo-polea', 'Patada de glúteo en polea', 'gluteos', 'polea'),
  e('abductores', 'Abductores en máquina', 'gluteos', 'maquina'),
  e('aductores', 'Aductores en máquina', 'piernas', 'maquina'),
  e('peso-muerto-sumo', 'Peso muerto sumo', 'gluteos', 'barra'),
  // Abdomen
  e('plancha', 'Plancha', 'abdomen', 'pesoCorporal'),
  e('crunch', 'Abdominales (crunch)', 'abdomen', 'pesoCorporal'),
  e('crunch-polea', 'Crunch en polea', 'abdomen', 'polea'),
  e('elevacion-piernas', 'Elevación de piernas colgado', 'abdomen', 'pesoCorporal'),
  e('rueda-abdominal', 'Rueda abdominal', 'abdomen', 'pesoCorporal'),
  e('giros-rusos', 'Giros rusos', 'abdomen', 'pesoCorporal'),
  // Cuerpo completo y cardio
  e('swing-kettlebell', 'Swing con kettlebell', 'cuerpo', 'kettlebell'),
  e('burpees', 'Burpees', 'cuerpo', 'pesoCorporal'),
  e('clean', 'Cargada (clean)', 'cuerpo', 'barra'),
  e('caminadora', 'Caminadora', 'cardio', 'cardio'),
  e('bicicleta-estatica', 'Bicicleta estática', 'cardio', 'cardio'),
  e('eliptica', 'Elíptica', 'cardio', 'cardio'),
  e('remo-ergometro', 'Remo (ergómetro)', 'cardio', 'cardio'),
  e('escaladora', 'Escaladora', 'cardio', 'cardio'),
  e('cuerda', 'Saltar la cuerda', 'cardio', 'pesoCorporal'),
  // Para viajar: bandas, kettlebell y peso corporal
  e('lagartijas-inclinadas', 'Lagartijas inclinadas', 'pecho', 'pesoCorporal'),
  e('lagartijas-declinadas', 'Lagartijas declinadas', 'pecho', 'pesoCorporal'),
  e('press-pecho-banda', 'Press de pecho con banda', 'pecho', 'banda'),
  e('aperturas-banda', 'Aperturas con banda', 'pecho', 'banda'),
  e('remo-banda', 'Remo con banda', 'espalda', 'banda'),
  e('jalon-banda', 'Jalón con banda', 'espalda', 'banda'),
  e('remo-invertido', 'Remo invertido (en mesa o barra)', 'espalda', 'pesoCorporal'),
  e('superman', 'Superman', 'espalda', 'pesoCorporal'),
  e('remo-kettlebell', 'Remo con kettlebell', 'espalda', 'kettlebell'),
  e('press-hombro-banda', 'Press de hombro con banda', 'hombros', 'banda'),
  e('elevaciones-laterales-banda', 'Elevaciones laterales con banda', 'hombros', 'banda'),
  e('face-pull-banda', 'Face pull con banda', 'hombros', 'banda'),
  e('pike-push-up', 'Lagartijas en pica', 'hombros', 'pesoCorporal'),
  e('press-kettlebell', 'Press de hombro con kettlebell', 'hombros', 'kettlebell'),
  e('curl-banda', 'Curl con banda', 'biceps', 'banda'),
  e('curl-kettlebell', 'Curl con kettlebell', 'biceps', 'kettlebell'),
  e('extension-triceps-banda', 'Extensión de tríceps con banda', 'triceps', 'banda'),
  e('lagartijas-diamante', 'Lagartijas diamante', 'triceps', 'pesoCorporal'),
  e('sentadilla-libre', 'Sentadilla sin peso', 'piernas', 'pesoCorporal'),
  e('zancadas-libres', 'Zancadas sin peso', 'piernas', 'pesoCorporal'),
  e('sentadilla-bulgara-libre', 'Sentadilla búlgara sin peso', 'piernas', 'pesoCorporal'),
  e('sentadilla-banda', 'Sentadilla con banda', 'piernas', 'banda'),
  e('peso-muerto-rumano-mancuernas', 'Peso muerto rumano con mancuernas', 'piernas', 'mancuernas'),
  e('pantorrillas-libres', 'Elevación de pantorrillas de pie', 'piernas', 'pesoCorporal'),
  e('sentadilla-goblet-kettlebell', 'Sentadilla goblet con kettlebell', 'piernas', 'kettlebell'),
  e('subidas-banco', 'Subidas al banco o silla', 'piernas', 'pesoCorporal'),
  e('femoral-deslizante', 'Curl femoral deslizante (toalla)', 'piernas', 'pesoCorporal'),
  e('puente-una-pierna', 'Puente de glúteo a una pierna', 'gluteos', 'pesoCorporal'),
  e('hip-thrust-mancuerna', 'Hip thrust con mancuerna', 'gluteos', 'mancuernas'),
  e('patada-gluteo-banda', 'Patada de glúteo con banda', 'gluteos', 'banda'),
  e('abduccion-banda', 'Abducción con banda (caminata lateral)', 'gluteos', 'banda'),
  e('escaladores', 'Escaladores', 'abdomen', 'pesoCorporal'),
  e('bicho-muerto', 'Bicho muerto', 'abdomen', 'pesoCorporal'),
  e('plancha-lateral', 'Plancha lateral', 'abdomen', 'pesoCorporal'),
  e('jumping-jacks', 'Saltos de tijera', 'cardio', 'pesoCorporal'),
  e('rodillas-altas', 'Rodillas arriba (trote en el lugar)', 'cardio', 'pesoCorporal'),
  e('caminata-escaleras', 'Subir escaleras', 'cardio', 'pesoCorporal'),
  e('clean-press-kettlebell', 'Cargada y press con kettlebell', 'cuerpo', 'kettlebell'),
  e('thrusters-mancuernas', 'Thrusters con mancuernas', 'cuerpo', 'mancuernas'),
];

export function buscarEjercicio(id: string, propios: Ejercicio[]): Ejercicio {
  return propios.find(x => x.id === id) ?? EJERCICIOS_BASE.find(x => x.id === id) ?? { id, nombre: 'Ejercicio', grupo: 'cuerpo', equipo: 'pesoCorporal' };
}

/** 1RM estimado (fórmula de Epley). Con 1 repetición es el mismo peso. */
export function unoRM(kg: number, reps: number): number {
  if (kg <= 0 || reps <= 0) return 0;
  return reps === 1 ? kg : kg * (1 + reps / 30);
}

/** Series que cuentan para volumen y récords (los calentamientos no). */
export const seriesHechas = (ej: EjercicioSesion) => ej.series.filter(x => x.hecha && x.tipo !== 'calentamiento');

export function volumenEjercicio(ej: EjercicioSesion): number {
  return seriesHechas(ej).reduce((t, x) => t + x.kg * x.reps, 0);
}

export function volumenSesion(ses: Sesion): number {
  return ses.ejercicios.reduce((t, ej) => t + volumenEjercicio(ej), 0);
}

export function minutosSesion(ses: Sesion): number {
  if (!ses.fin) return Math.round((Date.now() - new Date(ses.inicio).getTime()) / 60000);
  return Math.max(1, Math.round((new Date(ses.fin).getTime() - new Date(ses.inicio).getTime()) / 60000));
}

export interface Marca {
  fecha: string;
  sesionId: string;
  mejorKg: number;
  mejorReps: number;
  unoRM: number;
  volumen: number;
  series: number;
}

/** Una marca por sesión en que se hizo el ejercicio (más vieja primero). */
export function historialEjercicio(id: string, sesiones: Sesion[]): Marca[] {
  const lista: Marca[] = [];
  for (const ses of sesiones) {
    if (!ses.fin) continue;
    const hechas = ses.ejercicios.filter(x => x.ejercicioId === id).flatMap(seriesHechas);
    if (!hechas.length) continue;
    const mejor = hechas.reduce((a, b) => (unoRM(b.kg, b.reps) > unoRM(a.kg, a.reps) ? b : a));
    lista.push({
      fecha: ses.fecha,
      sesionId: ses.id,
      mejorKg: Math.max(...hechas.map(x => x.kg)),
      mejorReps: mejor.reps,
      unoRM: Math.round(unoRM(mejor.kg, mejor.reps) * 10) / 10,
      volumen: hechas.reduce((t, x) => t + x.kg * x.reps, 0),
      series: hechas.length,
    });
  }
  return lista.sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Series de la última vez que se hizo el ejercicio (para mostrar "Anterior"). */
export function ultimaVez(id: string, sesiones: Sesion[], excepto?: string): EjercicioSesion | null {
  const terminadas = sesiones.filter(x => x.fin && x.id !== excepto).sort((a, b) => b.inicio.localeCompare(a.inicio));
  for (const ses of terminadas) {
    const ej = ses.ejercicios.find(x => x.ejercicioId === id && seriesHechas(x).length);
    if (ej) return ej;
  }
  return null;
}

/** Récords nuevos de una sesión comparada con todas las anteriores. */
export function recordsDeSesion(ses: Sesion, sesiones: Sesion[], propios: Ejercicio[]): string[] {
  const antes = sesiones.filter(x => x.fin && x.inicio < ses.inicio);
  const out: string[] = [];
  for (const ej of ses.ejercicios) {
    const hechas = seriesHechas(ej);
    if (!hechas.length) continue;
    const hist = historialEjercicio(ej.ejercicioId, antes);
    if (!hist.length) continue;
    const mejorAntes = Math.max(...hist.map(h => h.unoRM));
    const mejorAhora = Math.max(...hechas.map(x => unoRM(x.kg, x.reps)));
    if (mejorAhora > mejorAntes + 0.01) out.push(buscarEjercicio(ej.ejercicioId, propios).nombre);
  }
  return out;
}

/** El entrenamiento del reloj que se cruza en el tiempo con una sesión de gym. */
export function cruzaCon<T extends { inicio: string; fin: string }>(ses: Sesion, entrenos: T[]): T | null {
  if (!ses.fin) return null;
  const a = new Date(ses.inicio).getTime(), b = new Date(ses.fin).getTime();
  let mejor: T | null = null, solape = 0;
  for (const x of entrenos) {
    const s = Math.min(b, new Date(x.fin).getTime()) - Math.max(a, new Date(x.inicio).getTime());
    if (s > solape) { solape = s; mejor = x; }
  }
  return solape > 5 * 60000 ? mejor : null;
}

export const textoSerie = (x: { kg: number; reps: number }) => (x.kg > 0 ? `${peso(x.kg)} × ${x.reps}` : `${x.reps} reps`);
/** Redondea al salto posible más cercano. */
export const redondear = (kg: number, paso: number) => (paso > 0 ? Math.round(kg / paso) * paso : Math.round(kg * 10) / 10);

export const fmtKg = (kg: number) => (Math.round(kg * 10) / 10).toString().replace('.', ',');

/** Cierra una sesión en curso: deja solo las series marcadas y pone la hora de fin. */
export function cerrarSesion(ses: Sesion): Sesion {
  const ejercicios = ses.ejercicios.map(ej => ({ ...ej, series: ej.series.filter(x => x.hecha) })).filter(ej => ej.series.length);
  return { ...ses, ejercicios, fin: new Date().toISOString(), finDescanso: null };
}

/** Cuánto subir el peso según el equipo. */
/** Salto de peso más chico que se puede hacer, en kg (según el gym si lo configuraste). */
export function incremento(e: Ejercicio, gym?: PerfilGym): number {
  const propio = gym?.saltos?.[e.equipo];
  if (propio) return gym?.unidad === 'lb' ? aKg(propio) : propio;
  const lb = gym?.unidad === 'lb';
  switch (e.equipo) {
    case 'barra': return lb ? aKg(5) : 2.5;
    case 'mancuernas': return lb ? aKg(5) : 2;
    case 'maquina': case 'polea': return lb ? aKg(10) : 5;
    case 'kettlebell': return 4;
    default: return 0;
  }
}

/** Semana del bloque de 4 (1-3 progresan, 4 es suave), o null si la rutina no usa bloques. */
export function semanaDeBloque(inicio: string | null | undefined, hoy: string): number | null {
  if (!inicio) return null;
  const dias = Math.round((Date.parse(hoy) - Date.parse(inicio)) / 864e5);
  if (dias < 0) return null;
  return (Math.floor(dias / 7) % 4) + 1;
}

/**
 * Doble progresión: si la vez anterior todas las series llegaron al máximo de
 * repeticiones, sube el peso y vuelve al mínimo; si no, mismo peso y una repetición
 * más. Con recuperación baja se repite lo anterior sin subir.
 */
export function planSeries(
  er: { ejercicioId: string; series: number; repsMin: number; repsMax: number },
  anterior: EjercicioSesion | null,
  info: Ejercicio,
  recuperacionBaja: boolean,
  opciones: { gym?: PerfilGym; semanaBloque?: number | null } = {},
): { series: { kg: number; reps: number; hecha: boolean }[]; sugerencia?: string } {
  const previas = anterior ? seriesHechas(anterior) : [];
  // Semana suave del bloque: 90 % del peso y una serie menos.
  if (opciones.semanaBloque === 4 && previas.length) {
    const kg = Math.max(...previas.map(x => x.kg));
    const suave = redondear(kg * 0.9, incremento(info, opciones.gym));
    return {
      series: Array.from({ length: Math.max(2, er.series - 1) }, () => ({ kg: suave, reps: er.repsMin, hecha: false })),
      sugerencia: 'Semana 4 del bloque: semana suave (90 % del peso, una serie menos) para recuperar y volver más fuerte.',
    };
  }
  if (!previas.length) {
    return { series: Array.from({ length: er.series }, () => ({ kg: 0, reps: er.repsMax, hecha: false })), sugerencia: 'Primera vez: elegí un peso con el que llegues a ' + `${er.repsMin}-${er.repsMax} repeticiones.` };
  }
  const kg = Math.max(...previas.map(x => x.kg));
  const conEsePeso = previas.filter(x => x.kg === kg);
  const todasAlMax = previas.length >= er.series && conEsePeso.every(x => x.reps >= er.repsMax);
  const paso = incremento(info, opciones.gym);
  if (recuperacionBaja) {
    return { series: Array.from({ length: er.series }, (_, i) => ({ kg, reps: previas[i]?.reps ?? er.repsMin, hecha: false })), sugerencia: 'Recuperación baja: repetí lo de la vez pasada, sin subir.' };
  }
  // Salto grande (más de 7,5 % del peso): primero dos repeticiones más.
  const saltoGrande = kg > 0 && paso / kg > 0.075;
  if (todasAlMax && paso > 0 && saltoGrande && !conEsePeso.every(x => x.reps >= er.repsMax + 2)) {
    return {
      series: Array.from({ length: er.series }, (_, i) => ({ kg, reps: Math.min(er.repsMax + 2, (previas[i]?.reps ?? er.repsMax) + 1), hecha: false })),
      sugerencia: `El próximo salto (${peso(paso)}) es grande para este peso: sumá repeticiones hasta ${er.repsMax + 2} antes de subir.`,
    };
  }
  if (todasAlMax && paso > 0) {
    return { series: Array.from({ length: er.series }, () => ({ kg: kg + paso, reps: er.repsMin, hecha: false })), sugerencia: `Llegaste a ${er.repsMax} en todas: subí ${peso(paso)}.` };
  }
  return {
    series: Array.from({ length: er.series }, (_, i) => ({ kg, reps: Math.min(er.repsMax, (previas[i]?.reps ?? er.repsMin) + 1), hecha: false })),
    sugerencia: `Mismo peso, una repetición más que la vez pasada (meta ${er.repsMax}).`,
  };
}
