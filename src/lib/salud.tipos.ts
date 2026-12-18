import type { Flujo, DiaFitness, DiaSalud, Entrada, EntrenoReloj, Pesaje } from './types';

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
  /** Entrenamientos de Fitness / Apple Watch desde una fecha, con calorías, distancia y pulso. */
  leerEntrenosReloj: (desde: string) => Promise<EntrenoReloj[]>;
  /** Anillos (moverse, ejercicio, de pie), pasos, distancia, velocidad al caminar, VO2 máx. y pulso en reposo por día. */
  leerFitness: (desde: string) => Promise<Record<string, DiaFitness>>;
  /** Días con regla registrados en Salud desde una fecha. */
  leerRegla: (desde: string) => Promise<Record<string, Flujo>>;
  /** Guarda en Salud una sesión de gym como entrenamiento de pesas. */
  guardarEntrenoGym: (inicio: Date, fin: Date, sesionId: string) => Promise<void>;
  guardarComida: (fechaHora: Date, kcal: number, proteina: number, grasa: number, carbos: number) => Promise<void>;
}
