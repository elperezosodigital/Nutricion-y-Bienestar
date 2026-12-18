import { estadoCiclo } from './ciclo';
import { aFecha, sumarDias } from './fechas';
import { historialCompleto } from './resumenEjercicio';
import type { Datos } from './store';
import type { Sueno } from './types';

const entre = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));
const prom = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
const desvio = (v: number[]) => {
  const m = prom(v);
  return m == null || v.length < 2 ? null : Math.sqrt(v.reduce((t, x) => t + (x - m) ** 2, 0) / (v.length - 1));
};

/** Sueño que se necesita por noche, en minutos. */
export const NECESIDAD_SUENO = 8 * 60;

// ── Pausa ────────────────────────────────────────────────

export const NOMBRE_PAUSA = { enfermo: 'Enfermo', lesion: 'Lesión', viaje: 'De viaje', descanso: 'Descanso' } as const;

export function enPausa(d: Datos, fecha: string) {
  return [...d.pausas, ...(d.pausa ? [d.pausa] : [])].some(p => fecha >= p.desde && (!p.hasta || fecha <= p.hasta));
}

// ── Sueño ────────────────────────────────────────────────

/** Minutos desde el mediodía anterior: así 11 p. m. y 1 a. m. quedan cerca. */
const minutosDesdeMediodia = (iso: string) => {
  const d = new Date(iso);
  return ((d.getHours() + 12) % 24) * 60 + d.getMinutes();
};

/** Puntaje de sueño propio: 50 duración, 30 constancia de la hora de dormir, 20 interrupciones. */
export function puntajeSueno(d: Datos, fecha: string) {
  const s = d.salud[fecha]?.sueno;
  if (!s || !s.total) return null;
  const duracion = entre(s.total, 5 * 60, NECESIDAD_SUENO) * 50;
  const horas = Array.from({ length: 7 }, (_, i) => d.salud[sumarDias(fecha, -i)]?.sueno?.inicio).filter((x): x is string => !!x).map(minutosDesdeMediodia);
  const sd = desvio(horas);
  const constancia = sd == null ? 15 : (1 - entre(sd, 30, 90)) * 30;
  const desp = s.despertares ?? null;
  const interrupciones = desp == null ? (1 - entre(s.despierto, 20, 60)) * 20 : (1 - entre(desp, 1, 6)) * 20;
  const puntaje = Math.round(duracion + constancia + interrupciones);
  return { puntaje, duracion: Math.round(duracion), constancia: Math.round(constancia), interrupciones: Math.round(interrupciones), desvioMin: sd == null ? null : Math.round(sd) };
}

/** Deuda de sueño de los últimos 7 días (minutos que faltaron contra la necesidad). */
export function deudaSueno(d: Datos, fecha: string) {
  let deuda = 0, noches = 0;
  for (let i = 0; i < 7; i++) {
    const s = d.salud[sumarDias(fecha, -i)]?.sueno;
    if (!s?.total) continue;
    noches++;
    deuda += Math.max(0, NECESIDAD_SUENO - s.total);
  }
  return noches ? deuda : null;
}

/** Hora sugerida para acostarse: la hora de levantarse típica menos lo que necesitás (y 15 min para dormirte, más un poco si hay deuda). */
export function horaParaAcostarse(d: Datos, fecha: string): string | null {
  const fines = Array.from({ length: 7 }, (_, i) => d.salud[sumarDias(fecha, -i)]?.sueno?.fin).filter((x): x is string => !!x);
  if (fines.length < 3) return null;
  const mins = fines.map(f => { const x = new Date(f); return x.getHours() * 60 + x.getMinutes(); }).sort((a, b) => a - b);
  const levantarse = mins[Math.floor(mins.length / 2)];
  const deuda = deudaSueno(d, fecha) ?? 0;
  const extra = Math.min(45, Math.round(deuda / 7 / 5) * 5);
  let t = levantarse - NECESIDAD_SUENO - 15 - extra;
  t = ((t % 1440) + 1440) % 1440;
  const h = Math.floor(t / 60), m = Math.round((t % 60) / 5) * 5;
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

// ── Vitales fuera de lo normal ───────────────────────────

const VITALES = [
  { clave: 'fcReposo', nombre: 'pulso en reposo', malo: 1 },
  { clave: 'hrv', nombre: 'variabilidad del pulso', malo: -1 },
  { clave: 'respiracion', nombre: 'respiración', malo: 1 },
  { clave: 'tempMuneca', nombre: 'temperatura de la muñeca', malo: 1 },
  { clave: 'spo2', nombre: 'oxígeno en sangre', malo: -1 },
] as const;

/** Señales de la noche que se salen de tu normal (más de 2 desvíos contra tus 28 días). Avisa con 2 o más. */
export function vitalesRaros(d: Datos, fecha: string) {
  const fuera: { nombre: string; valor: number; normal: number }[] = [];
  for (const v of VITALES) {
    const hoyV = d.fitness[fecha]?.[v.clave];
    if (hoyV == null) continue;
    const base = Array.from({ length: 28 }, (_, i) => d.fitness[sumarDias(fecha, -i - 1)]?.[v.clave]).filter((x): x is number => x != null);
    if (base.length < 10) continue;
    const m = prom(base)!, sd = desvio(base) || 0;
    if (!sd) continue;
    if ((hoyV - m) * v.malo > 2 * sd) fuera.push({ nombre: v.nombre, valor: hoyV, normal: Math.round(m * 10) / 10 });
  }
  if (fuera.length < 2) return null;
  const ciclo = d.perfil.sexo === 'mujer' && d.ajustes.ciclo.activo ? estadoCiclo(d.ciclo, d.ajustes.ciclo, fecha) : null;
  const porCiclo = ciclo?.fase === 'lutea' && fuera.every(f => f.nombre === 'pulso en reposo' || f.nombre === 'temperatura de la muñeca');
  return {
    fuera,
    mensaje: porCiclo
      ? 'Tu pulso y temperatura están arriba de lo normal; en la fase lútea es esperable.'
      : `Anoche ${fuera.map(f => f.nombre).join(' y ')} se salieron de tu normal. Puede ser cansancio, alcohol, estrés o que te estés enfermando: tomalo con calma hoy. Esto no es un diagnóstico.`,
  };
}

// ── Carga de entrenamiento ───────────────────────────────

/** Carga de un día: calorías activas del reloj (o 5 kcal por minuto de gym sin reloj). */
export function cargaDia(d: Datos, fecha: string, items = historialCompleto(d)) {
  const fit = d.fitness[fecha]?.mover ?? d.salud[fecha]?.kcalActivas;
  if (fit != null) return fit;
  return items.filter(x => x.fecha === fecha).reduce((t, x) => t + (x.reloj?.kcal ?? 0), 0);
}

/** Carga de 7 días contra la de 28 y meta de esfuerzo de hoy según la recuperación. */
export function cargaYMeta(d: Datos, fecha: string, nivelRecuperacion: 'alto' | 'medio' | 'bajo' | null) {
  const items = historialCompleto(d);
  const dias = Array.from({ length: 28 }, (_, i) => cargaDia(d, sumarDias(fecha, -i - 1), items));
  if (dias.filter(x => x > 0).length < 10) return null;
  const aguda = prom(dias.slice(0, 7))!;
  const cronica = prom(dias)!;
  const ratio = cronica ? Math.round((aguda / cronica) * 100) / 100 : 1;
  const factor = d.pausa ? 0.5 : nivelRecuperacion === 'alto' ? 1.15 : nivelRecuperacion === 'bajo' ? 0.6 : 1;
  // Si la carga subió muy rápido, no se pide más.
  const meta = Math.round((cronica * (ratio > 1.3 ? Math.min(factor, 0.9) : factor)) / 10) * 10;
  const hoyCarga = cargaDia(d, fecha, items);
  return {
    aguda: Math.round(aguda),
    cronica: Math.round(cronica),
    ratio,
    meta,
    hoy: Math.round(hoyCarga),
    aviso: ratio > 1.3 ? 'Subiste la carga más de 30 % sobre tu promedio del mes: hay más riesgo de lesión. Bajá un poco esta semana.' : ratio < 0.8 ? 'Esta semana entrenaste menos que tu promedio.' : null,
  };
}

// ── Diario de hábitos ────────────────────────────────────

export const HABITOS = [
  { clave: 'cena-tarde', nombre: 'Cena tarde (9 p. m. o después)', auto: true },
  { clave: 'alcohol', nombre: 'Alcohol', auto: true },
  { clave: 'cafeina-tarde', nombre: 'Café después de las 2 p. m.', auto: true },
  { clave: 'entreno-noche', nombre: 'Entreno de noche', auto: true },
  { clave: 'estres', nombre: 'Estrés', auto: false },
  { clave: 'pantallas', nombre: 'Pantallas en la cama', auto: false },
  { clave: 'siesta', nombre: 'Siesta', auto: false },
] as const;

/** Hábitos de un día: los que se ven en los datos más los que marcaste. */
export function habitosDelDia(d: Datos, fecha: string, items = historialCompleto(d)): string[] {
  const set = new Set(d.habitos[fecha] ?? []);
  const comidas = d.entradas.filter(e => e.fecha === fecha);
  if (comidas.some(e => e.hora >= 21 && e.kcal > 150)) set.add('cena-tarde');
  if (comidas.some(e => (e.alcoholG ?? 0) > 0 || /cerveza|vino|guaro|ron|whisky|tequila|michelada|trago/i.test(e.nombre))) set.add('alcohol');
  if (comidas.some(e => e.hora >= 14 && /caf[eé]|espresso|capuchino|energ[eé]tica|monster|red bull/i.test(e.nombre))) set.add('cafeina-tarde');
  if (items.some(x => x.fecha === fecha && new Date(x.clase === 'gym' ? x.sesion.inicio : x.reloj.inicio).getHours() >= 19)) set.add('entreno-noche');
  return [...set];
}

/**
 * Cómo se relaciona cada hábito con el sueño de esa noche y la recuperación del día siguiente.
 * Solo se muestra con al menos 5 días con el hábito y 5 sin él. Es una relación, no una causa.
 */
export function relacionesHabitos(d: Datos, hoy: string, puntajeRec: (f: string) => number | null) {
  const items = historialCompleto(d);
  const dias = Array.from({ length: 90 }, (_, i) => sumarDias(hoy, -i - 1));
  return HABITOS.map(h => {
    const con: { sueno: number[]; rec: number[] } = { sueno: [], rec: [] };
    const sin: { sueno: number[]; rec: number[] } = { sueno: [], rec: [] };
    for (const f of dias) {
      const siguiente = sumarDias(f, 1);
      const ps = puntajeSueno(d, siguiente)?.puntaje ?? null;
      const pr = puntajeRec(siguiente);
      if (ps == null && pr == null) continue;
      const g = habitosDelDia(d, f, items).includes(h.clave) ? con : sin;
      if (ps != null) g.sueno.push(ps);
      if (pr != null) g.rec.push(pr);
    }
    const dif = (a: number[], b: number[]) => (a.length >= 5 && b.length >= 5 ? Math.round(prom(a)! - prom(b)!) : null);
    return { ...h, dias: con.sueno.length || con.rec.length, sueno: dif(con.sueno, sin.sueno), recuperacion: dif(con.rec, sin.rec) };
  });
}

export const hoyLocal = () => aFecha(new Date());
export type { Sueno };
