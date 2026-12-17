export type Sexo = 'hombre' | 'mujer';
export type Actividad = 'sedentaria' | 'ligera' | 'moderada' | 'alta';
export type Objetivo = 'bajar' | 'mantener' | 'subir';
export type Dieta = 'balanceada' | 'bajaGrasa' | 'bajaCarbos' | 'keto';
export type NivelProteina = 'baja' | 'moderada' | 'alta' | 'extraAlta';

export interface Perfil {
  nombre: string;
  sexo: Sexo;
  edad: number;
  alturaCm: number;
  actividad: Actividad;
  objetivo: Objetivo;
  /** Ritmo de cambio de peso, en % del peso corporal por semana. */
  ritmoPct: number;
  pesoMetaKg: number | null;
  dieta: Dieta;
  proteina: NivelProteina;
}

/** Valores por 100 g. */
export interface Alimento {
  id: string;
  nombre: string;
  kcal: number;
  proteina: number;
  grasa: number;
  carbos: number;
  porcion: { nombre: string; gramos: number };
  propio?: boolean;
  /** Micronutrientes por 100 g, si se conocen. Sodio en mg. */
  fibra?: number;
  azucar?: number;
  sodio?: number;
  /** Código de barras, si vino de un escaneo. */
  codigo?: string;
  /** Para recetas: ingredientes y gramos. */
  ingredientes?: { nombre: string; gramos: number }[];
}

export interface Entrada {
  id: string;
  fecha: string; // AAAA-MM-DD
  hora: number; // 0-23
  nombre: string;
  gramos: number | null;
  kcal: number;
  proteina: number;
  grasa: number;
  carbos: number;
  fibra?: number;
  azucar?: number;
  sodio?: number;
  /** Id de la muestra de Salud cuando vino del Apple Watch (para no duplicarla). */
  origenId?: string;
}

/** Medidas corporales en cm y fotos de progreso de un día. */
export interface Medida {
  fecha: string; // AAAA-MM-DD
  cintura?: number;
  cadera?: number;
  pecho?: number;
  brazo?: number;
  muslo?: number;
  cuello?: number;
  /** Fotos guardadas dentro de la app (file://…). */
  fotos?: string[];
}

/** Revisión semanal: el gasto y la meta que quedaron desde ese día. */
export interface Checkin {
  fecha: string; // AAAA-MM-DD
  gasto: number;
  gastoPorDatos: boolean;
  meta: Macros;
  pesoTendenciaKg: number | null;
  /** Promedio de calorías de los 7 días anteriores con registros. */
  promedioKcal: number | null;
  diasRegistrados: number;
}

export interface Pesaje {
  fecha: string; // AAAA-MM-DD
  kg: number;
  /** % de grasa corporal, si la báscula lo da. */
  grasaPct?: number | null;
  /** 'salud' cuando vino de Apple Salud (por ejemplo, la báscula Wyze). */
  origen?: 'manual' | 'salud';
}

export interface Sueno {
  /** Minutos dormido en total y por fase. */
  total: number;
  profundo: number;
  rem: number;
  ligero: number;
  despierto: number;
  enCama: number;
}

export interface Entrenamiento {
  tipo: string;
  minutos: number;
  kcal: number | null;
  inicio: string; // ISO
}

/** Datos de un día leídos de Apple Salud. */
export interface DiaSalud {
  pasos: number | null;
  kcalActivas: number | null;
  kcalReposo: number | null;
  sueno: Sueno | null;
  entrenamientos: Entrenamiento[];
}

export interface Macros {
  kcal: number;
  proteina: number;
  grasa: number;
  carbos: number;
}
