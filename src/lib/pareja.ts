import { sumarDias } from './fechas';
import type { ResumenDia } from './estadisticas';

/** Protectores de racha por cada 30 días: un mal día no rompe la racha. */
export const PROTECTORES_POR_MES = 2;
/** Minutos de ejercicio que suman los dos en la misión semanal. */
export const META_MISION_MIN = 300;

export interface RachaPareja {
  dias: number;
  /** Días que se salvaron con un protector. */
  protegidos: string[];
  protectoresLibres: number;
  /** Hoy ya cuenta para los dos. */
  hoyListo: boolean;
}

/**
 * Racha de días en que los dos registraron algo (comida o 10 minutos de ejercicio).
 * Hoy no rompe la racha mientras no termine. Un día fallado se perdona con un protector,
 * hasta PROTECTORES_POR_MES en cualquier ventana de 30 días.
 */
export function rachaPareja(mios: ResumenDia[], suyos: ResumenDia[], hoy: string): RachaPareja {
  const yo = new Map(mios.map(x => [x.fecha, !!x.registro]));
  const ella = new Map(suyos.map(x => [x.fecha, !!x.registro]));
  const ambos = (f: string) => !!yo.get(f) && !!ella.get(f);
  const hoyListo = ambos(hoy);
  const protegidos: string[] = [];
  let dias = hoyListo ? 1 : 0;
  const masViejo = [...mios, ...suyos].reduce((m, x) => (x.fecha < m ? x.fecha : m), hoy);
  for (let f = sumarDias(hoy, -1); f >= masViejo; f = sumarDias(f, -1)) {
    if (ambos(f)) {
      dias++;
      continue;
    }
    const usadosEnVentana = protegidos.filter(p => p <= sumarDias(f, 29)).length;
    // No se protege un día si el anterior tampoco cuenta (dos fallos seguidos cortan la racha).
    if (usadosEnVentana < PROTECTORES_POR_MES && ambos(sumarDias(f, -1))) {
      protegidos.push(f);
      continue;
    }
    break;
  }
  const recientes = protegidos.filter(p => p > sumarDias(hoy, -30)).length;
  return { dias, protegidos, protectoresLibres: Math.max(0, PROTECTORES_POR_MES - recientes), hoyListo };
}

export function misionSemanal(mios: ResumenDia[], suyos: ResumenDia[], lunes: string) {
  const suma = (l: ResumenDia[]) => l.filter(x => x.fecha >= lunes && x.fecha <= sumarDias(lunes, 6)).reduce((t, x) => t + (x.misionMin ?? 0), 0);
  const yo = suma(mios), ella = suma(suyos);
  return { yo, ella, total: yo + ella, meta: META_MISION_MIN, lograda: yo + ella >= META_MISION_MIN };
}

export const ANIMOS: { tipo: string; emoji: string; texto: string }[] = [
  { tipo: 'aplauso', emoji: '👏', texto: 'Bien hecho' },
  { tipo: 'fuerza', emoji: '💪', texto: '¡Vamos!' },
  { tipo: 'corazon', emoji: '❤️', texto: 'Te quiero' },
  { tipo: 'fuego', emoji: '🔥', texto: 'Estás on fire' },
];
