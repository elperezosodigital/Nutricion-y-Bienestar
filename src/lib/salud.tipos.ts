import type { DiaSalud, Entrada, Pesaje } from './types';

export interface ApiSalud {
  /** true solo en iPhone/iPad con Apple Salud. */
  disponible: () => boolean;
  /** Pide permiso de lectura (y de escritura de nutrición). */
  pedirPermisos: () => Promise<boolean>;
  /** Pasos, calorías activas y en reposo, sueño y entrenamientos de un día (AAAA-MM-DD). */
  leerDia: (fecha: string) => Promise<DiaSalud>;
  /** Pesajes (y % de grasa) desde una fecha; uno por día, el último del día. */
  leerPesajes: (desde: string) => Promise<Pesaje[]>;
  /** Guarda en Salud las calorías y macros de una comida. */
  /** Comidas agregadas desde el Apple Watch (guardadas en Salud con la clave NutriDuoReloj). */
  leerComidasReloj: (desde: string) => Promise<Omit<Entrada, 'id'>[]>;
  guardarComida: (fechaHora: Date, kcal: number, proteina: number, grasa: number, carbos: number) => Promise<void>;
}
