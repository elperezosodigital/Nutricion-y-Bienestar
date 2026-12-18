import { sumarDias } from './fechas';
import type { Datos } from './store';
import { colores } from './theme';

export interface Recuperacion {
  puntaje: number;
  nivel: 'alto' | 'medio' | 'bajo';
  mensaje: string;
  partes: { nombre: string; detalle: string; puntos: number; maximo: number }[];
}

const promedio = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
const entre = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));

/**
 * Puntaje de recuperación 0-100 para hoy, con el sueño de anoche y la variabilidad
 * del pulso y el pulso en reposo comparados con tu propio promedio de 60 días.
 * Si falta una parte, se reparte el peso entre las otras.
 */
export function recuperacion(d: Datos, fecha: string): Recuperacion | null {
  const partes: Recuperacion['partes'] = [];
  const base = (clave: 'hrv' | 'fcReposo') =>
    promedio(
      Array.from({ length: 60 }, (_, i) => d.fitness[sumarDias(fecha, -i - 1)]?.[clave]).filter((x): x is number => x != null),
    );
  // El valor de hoy; si todavía no hay, el de ayer.
  const hoyO = (clave: 'hrv' | 'fcReposo') => d.fitness[fecha]?.[clave] ?? d.fitness[sumarDias(fecha, -1)]?.[clave] ?? null;

  const sueno = d.salud[fecha]?.sueno;
  if (sueno && sueno.total > 0) {
    const horas = sueno.total / 60;
    const calidad = sueno.total ? (sueno.profundo + sueno.rem) / sueno.total : 0;
    const p = entre(horas, 5, 7.5) * 0.8 + entre(calidad, 0.25, 0.45) * 0.2;
    partes.push({ nombre: 'Sueño', detalle: `${Math.floor(horas)} h ${Math.round((horas % 1) * 60)} min, ${Math.round(calidad * 100)} % profundo y REM`, puntos: p * 40, maximo: 40 });
  }
  const hrv = hoyO('hrv'), hrvBase = base('hrv');
  if (hrv != null && hrvBase) {
    const r = hrv / hrvBase;
    partes.push({ nombre: 'Variabilidad del pulso', detalle: `${hrv} ms (tu normal: ${Math.round(hrvBase)})`, puntos: entre(r, 0.75, 1.1) * 35, maximo: 35 });
  }
  const fc = hoyO('fcReposo'), fcBase = base('fcReposo');
  if (fc != null && fcBase) {
    const r = fcBase / fc;
    partes.push({ nombre: 'Pulso en reposo', detalle: `${fc} lpm (tu normal: ${Math.round(fcBase)})`, puntos: entre(r, 0.92, 1.04) * 25, maximo: 25 });
  }
  const sensacion = d.sensaciones[fecha];
  if (!partes.length && sensacion == null) return null;
  const maximo = partes.reduce((t, x) => t + x.maximo, 0);
  let puntaje = maximo ? Math.round((partes.reduce((t, x) => t + x.puntos, 0) / maximo) * 100) : 60;
  // Cómo te sentís corrige el puntaje hasta 15 puntos (1 = muy mal … 5 = excelente).
  if (sensacion != null) {
    const ajuste = Math.round((sensacion - 3) * 7.5);
    puntaje = Math.max(0, Math.min(100, puntaje + ajuste));
    partes.push({ nombre: 'Cómo te sentís', detalle: ['', 'Muy mal', 'Mal', 'Normal', 'Bien', 'Excelente'][sensacion], puntos: ajuste, maximo: 0 });
  }
  if (d.pausa && fecha >= d.pausa.desde) puntaje = Math.min(puntaje, 49);
  const nivel = puntaje >= 75 ? 'alto' : puntaje >= 50 ? 'medio' : 'bajo';
  const mensaje =
    nivel === 'alto'
      ? 'Buena recuperación: hoy es buen día para darle duro o buscar un récord.'
      : nivel === 'medio'
        ? 'Recuperación normal: entrená como tenías planeado, sin forzar récords.'
        : 'Recuperación baja: mejor un entreno suave, movilidad o cardio liviano, y dormir temprano.';
  return { puntaje, nivel, mensaje, partes };
}

export const colorRecuperacion = (nivel: 'alto' | 'medio' | 'bajo') => (nivel === 'alto' ? colores.carbos : nivel === 'medio' ? colores.grasa : colores.mover);
