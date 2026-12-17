import type { Alimento } from './types';

/**
 * Alimentos comunes en Costa Rica. Valores aproximados por 100 g,
 * tomados de tablas de referencia generales (USDA). Para productos
 * empacados conviene usar la etiqueta.
 */
export const ALIMENTOS_BASE: Alimento[] = [
  { id: 'arroz', nombre: 'Arroz blanco cocido', kcal: 130, proteina: 2.7, grasa: 0.3, carbos: 28, porcion: { nombre: 'taza', gramos: 158 } },
  { id: 'frijoles', nombre: 'Frijoles negros cocidos', kcal: 132, proteina: 8.9, grasa: 0.5, carbos: 23.7, porcion: { nombre: 'taza', gramos: 172 } },
  { id: 'gallo-pinto', nombre: 'Gallo pinto', kcal: 150, proteina: 5, grasa: 3.5, carbos: 25, porcion: { nombre: 'taza', gramos: 170 } },
  { id: 'huevo', nombre: 'Huevo entero', kcal: 143, proteina: 12.6, grasa: 9.5, carbos: 0.7, porcion: { nombre: 'unidad', gramos: 50 } },
  { id: 'clara', nombre: 'Clara de huevo', kcal: 52, proteina: 10.9, grasa: 0.2, carbos: 0.7, porcion: { nombre: 'unidad', gramos: 33 } },
  { id: 'pollo', nombre: 'Pechuga de pollo cocida', kcal: 165, proteina: 31, grasa: 3.6, carbos: 0, porcion: { nombre: 'pieza', gramos: 120 } },
  { id: 'res-molida', nombre: 'Carne molida de res 90/10 cocida', kcal: 217, proteina: 26, grasa: 12, carbos: 0, porcion: { nombre: 'porción', gramos: 100 } },
  { id: 'tilapia', nombre: 'Tilapia cocida', kcal: 128, proteina: 26, grasa: 2.7, carbos: 0, porcion: { nombre: 'filete', gramos: 90 } },
  { id: 'atun', nombre: 'Atún en agua', kcal: 116, proteina: 26, grasa: 0.8, carbos: 0, porcion: { nombre: 'lata escurrida', gramos: 113 } },
  { id: 'tortilla', nombre: 'Tortilla de maíz', kcal: 218, proteina: 5.7, grasa: 2.9, carbos: 44.6, porcion: { nombre: 'unidad', gramos: 30 } },
  { id: 'pan-integral', nombre: 'Pan integral', kcal: 247, proteina: 13, grasa: 3.4, carbos: 41, porcion: { nombre: 'rebanada', gramos: 30 } },
  { id: 'platano', nombre: 'Plátano maduro', kcal: 122, proteina: 1.3, grasa: 0.4, carbos: 32, porcion: { nombre: 'unidad', gramos: 180 } },
  { id: 'banano', nombre: 'Banano', kcal: 89, proteina: 1.1, grasa: 0.3, carbos: 22.8, porcion: { nombre: 'unidad', gramos: 120 } },
  { id: 'papaya', nombre: 'Papaya', kcal: 43, proteina: 0.5, grasa: 0.3, carbos: 10.8, porcion: { nombre: 'taza', gramos: 145 } },
  { id: 'pina', nombre: 'Piña', kcal: 50, proteina: 0.5, grasa: 0.1, carbos: 13, porcion: { nombre: 'taza', gramos: 165 } },
  { id: 'mango', nombre: 'Mango', kcal: 60, proteina: 0.8, grasa: 0.4, carbos: 15, porcion: { nombre: 'taza', gramos: 165 } },
  { id: 'aguacate', nombre: 'Aguacate', kcal: 160, proteina: 2, grasa: 14.7, carbos: 8.5, porcion: { nombre: 'medio', gramos: 75 } },
  { id: 'queso-blanco', nombre: 'Queso blanco fresco', kcal: 264, proteina: 18, grasa: 20, carbos: 3, porcion: { nombre: 'rebanada', gramos: 30 } },
  { id: 'natilla', nombre: 'Natilla', kcal: 200, proteina: 3, grasa: 19, carbos: 4, porcion: { nombre: 'cucharada', gramos: 15 } },
  { id: 'leche-2', nombre: 'Leche semidescremada 2 %', kcal: 50, proteina: 3.3, grasa: 2, carbos: 4.8, porcion: { nombre: 'taza', gramos: 244 } },
  { id: 'yogur-griego', nombre: 'Yogur griego natural', kcal: 59, proteina: 10, grasa: 0.4, carbos: 3.6, porcion: { nombre: 'taza', gramos: 170 } },
  { id: 'avena', nombre: 'Avena en hojuelas', kcal: 389, proteina: 16.9, grasa: 6.9, carbos: 66, porcion: { nombre: 'media taza', gramos: 40 } },
  { id: 'papa', nombre: 'Papa cocida', kcal: 87, proteina: 1.9, grasa: 0.1, carbos: 20, porcion: { nombre: 'unidad', gramos: 150 } },
  { id: 'yuca', nombre: 'Yuca cocida', kcal: 112, proteina: 0.9, grasa: 0.3, carbos: 27, porcion: { nombre: 'taza', gramos: 135 } },
  { id: 'ensalada', nombre: 'Ensalada verde', kcal: 15, proteina: 1.4, grasa: 0.2, carbos: 2.9, porcion: { nombre: 'taza', gramos: 50 } },
  { id: 'tomate', nombre: 'Tomate', kcal: 18, proteina: 0.9, grasa: 0.2, carbos: 3.9, porcion: { nombre: 'unidad', gramos: 120 } },
  { id: 'cafe', nombre: 'Café negro', kcal: 2, proteina: 0.3, grasa: 0, carbos: 0, porcion: { nombre: 'taza', gramos: 240 } },
  { id: 'aceite', nombre: 'Aceite de oliva', kcal: 884, proteina: 0, grasa: 100, carbos: 0, porcion: { nombre: 'cucharada', gramos: 13.5 } },
  { id: 'azucar', nombre: 'Azúcar', kcal: 387, proteina: 0, grasa: 0, carbos: 100, porcion: { nombre: 'cucharadita', gramos: 4 } },
];

/** Busca sin distinguir mayúsculas ni tildes. */
export function normalizar(t: string): string {
  return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export function macrosDe(a: Alimento, gramos: number) {
  const f = gramos / 100;
  return {
    kcal: Math.round(a.kcal * f),
    proteina: Math.round(a.proteina * f * 10) / 10,
    grasa: Math.round(a.grasa * f * 10) / 10,
    carbos: Math.round(a.carbos * f * 10) / 10,
    ...(a.fibra != null ? { fibra: Math.round(a.fibra * f * 10) / 10 } : {}),
    ...(a.azucar != null ? { azucar: Math.round(a.azucar * f * 10) / 10 } : {}),
    ...(a.sodio != null ? { sodio: Math.round(a.sodio * f) } : {}),
  };
}
