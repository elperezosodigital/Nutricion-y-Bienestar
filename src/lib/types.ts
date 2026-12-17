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
}

export interface Pesaje {
  fecha: string; // AAAA-MM-DD
  kg: number;
}

export interface Macros {
  kcal: number;
  proteina: number;
  grasa: number;
  carbos: number;
}
