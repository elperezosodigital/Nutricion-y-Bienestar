import { aFecha } from './fechas';
import type { Datos } from './store';

/** Formato de una copia de seguridad: solo los datos de quien usa este teléfono. */
export interface Respaldo {
  app: 'nutriduo';
  version: 1;
  creado: string;
  nombre: string;
  datos: Datos;
}

/** Cuántas copias diarias se guardan en cada destino. */
export const COPIAS_A_GUARDAR = 14;

export function crearRespaldo(d: Datos): Respaldo {
  // La sesión de gym abierta no se respalda: se recupera sola en el mismo teléfono.
  const datos: Datos = { ...d, sesionActiva: null };
  return { app: 'nutriduo', version: 1, creado: new Date().toISOString(), nombre: d.perfil?.nombre ?? '', datos };
}

export function leerRespaldo(texto: string): Respaldo {
  const r = JSON.parse(texto) as Partial<Respaldo>;
  if (r.app !== 'nutriduo' || r.version !== 1 || !r.datos || typeof r.datos !== 'object') {
    throw new Error('Este archivo no es una copia de NutriDúo.');
  }
  return r as Respaldo;
}

/** Nombre del archivo de la copia del día (una por día; la de hoy se reemplaza). */
export function archivoDelDia(fecha: string): string {
  return `nutriduo-${fecha}.json`;
}

/** Copias que sobran, de la más vieja a la más nueva. */
export function copiasViejas(archivos: string[]): string[] {
  const nuestras = archivos.filter(a => /^nutriduo-\d{4}-\d{2}-\d{2}\.json$/.test(a)).sort();
  return nuestras.slice(0, Math.max(0, nuestras.length - COPIAS_A_GUARDAR));
}

export function fechaDeArchivo(archivo: string): string {
  return archivo.slice('nutriduo-'.length, 'nutriduo-'.length + 10);
}

/** ¿Toca hacer la copia automática? Una vez por día. */
export function tocaRespaldo(ultimo: string | undefined, hoyFecha: string): boolean {
  return !ultimo || aFecha(new Date(ultimo)) < hoyFecha;
}
