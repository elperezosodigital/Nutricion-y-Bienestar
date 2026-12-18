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
  // Platos típicos de Costa Rica (valores aproximados por 100 g de plato servido).
  { id: 'cr-casado-pollo', nombre: 'Casado con pollo', kcal: 150, proteina: 10, grasa: 5, carbos: 17, porcion: { nombre: 'plato', gramos: 450 } },
  { id: 'cr-casado-res', nombre: 'Casado con bistec', kcal: 165, proteina: 10, grasa: 7, carbos: 16, porcion: { nombre: 'plato', gramos: 450 } },
  { id: 'cr-casado-pescado', nombre: 'Casado con pescado', kcal: 140, proteina: 10, grasa: 4.5, carbos: 16, porcion: { nombre: 'plato', gramos: 450 } },
  { id: 'cr-casado-cerdo', nombre: 'Casado con chuleta de cerdo', kcal: 175, proteina: 10, grasa: 8, carbos: 16, porcion: { nombre: 'plato', gramos: 450 } },
  { id: 'cr-pinto-huevo', nombre: 'Gallo pinto con huevo', kcal: 160, proteina: 7, grasa: 6, carbos: 20, porcion: { nombre: 'plato', gramos: 250 } },
  { id: 'cr-pinto-natilla', nombre: 'Gallo pinto con huevo, natilla y plátano', kcal: 170, proteina: 6, grasa: 7, carbos: 22, porcion: { nombre: 'plato', gramos: 330 } },
  { id: 'cr-olla-carne', nombre: 'Olla de carne', kcal: 75, proteina: 6, grasa: 2.5, carbos: 7, porcion: { nombre: 'plato hondo', gramos: 450 } },
  { id: 'cr-arroz-pollo', nombre: 'Arroz con pollo', kcal: 165, proteina: 9, grasa: 4.5, carbos: 22, porcion: { nombre: 'plato', gramos: 300 } },
  { id: 'cr-chifrijo', nombre: 'Chifrijo', kcal: 210, proteina: 10, grasa: 11, carbos: 18, porcion: { nombre: 'plato', gramos: 300 } },
  { id: 'cr-tamal-cerdo', nombre: 'Tamal de cerdo', kcal: 190, proteina: 6, grasa: 9, carbos: 22, porcion: { nombre: 'unidad', gramos: 250 } },
  { id: 'cr-empanada-queso', nombre: 'Empanada de queso', kcal: 300, proteina: 8, grasa: 15, carbos: 33, porcion: { nombre: 'unidad', gramos: 110 } },
  { id: 'cr-empanada-carne', nombre: 'Empanada de carne', kcal: 290, proteina: 10, grasa: 14, carbos: 31, porcion: { nombre: 'unidad', gramos: 120 } },
  { id: 'cr-patacones', nombre: 'Patacones', kcal: 250, proteina: 1.5, grasa: 11, carbos: 37, porcion: { nombre: 'porción (4)', gramos: 120 } },
  { id: 'cr-picadillo-papa', nombre: 'Picadillo de papa', kcal: 110, proteina: 4, grasa: 5, carbos: 13, porcion: { nombre: 'porción', gramos: 150 } },
  { id: 'cr-picadillo-arracache', nombre: 'Picadillo de arracache', kcal: 125, proteina: 5, grasa: 5, carbos: 15, porcion: { nombre: 'porción', gramos: 150 } },
  { id: 'cr-picadillo-chayote', nombre: 'Picadillo de chayote', kcal: 70, proteina: 4, grasa: 3.5, carbos: 6, porcion: { nombre: 'porción', gramos: 150 } },
  { id: 'cr-sopa-negra', nombre: 'Sopa negra con huevo', kcal: 75, proteina: 4.5, grasa: 2, carbos: 9.5, porcion: { nombre: 'plato hondo', gramos: 350 } },
  { id: 'cr-ceviche', nombre: 'Ceviche de pescado', kcal: 90, proteina: 13, grasa: 1, carbos: 6, porcion: { nombre: 'vaso', gramos: 200 } },
  { id: 'cr-arreglado', nombre: 'Arreglado', kcal: 260, proteina: 11, grasa: 12, carbos: 27, porcion: { nombre: 'unidad', gramos: 150 } },
  { id: 'cr-tortilla-queso', nombre: 'Tortilla con queso', kcal: 280, proteina: 11, grasa: 12, carbos: 32, porcion: { nombre: 'unidad', gramos: 120 } },
  { id: 'cr-chorreada', nombre: 'Chorreada con natilla', kcal: 230, proteina: 5, grasa: 9, carbos: 32, porcion: { nombre: 'unidad', gramos: 120 } },
  { id: 'cr-rice-beans', nombre: 'Rice and beans', kcal: 185, proteina: 5.5, grasa: 6, carbos: 27, porcion: { nombre: 'taza', gramos: 200 } },
  { id: 'cr-rondon', nombre: 'Rondón', kcal: 110, proteina: 8, grasa: 6, carbos: 7, porcion: { nombre: 'plato hondo', gramos: 400 } },
  { id: 'cr-maduro-frito', nombre: 'Plátano maduro frito', kcal: 230, proteina: 1.5, grasa: 9, carbos: 37, porcion: { nombre: 'porción', gramos: 100 } },
  { id: 'cr-yuca-sancochada', nombre: 'Yuca sancochada', kcal: 160, proteina: 1.4, grasa: 0.3, carbos: 38, porcion: { nombre: 'porción', gramos: 150 } },
  { id: 'cr-yuca-frita', nombre: 'Yuca frita', kcal: 260, proteina: 1.5, grasa: 11, carbos: 40, porcion: { nombre: 'porción', gramos: 150 } },
  { id: 'cr-chicharron', nombre: 'Chicharrones', kcal: 330, proteina: 25, grasa: 25, carbos: 0, porcion: { nombre: 'porción', gramos: 100 } },
  { id: 'cr-mondongo', nombre: 'Sopa de mondongo', kcal: 70, proteina: 6, grasa: 3, carbos: 5, porcion: { nombre: 'plato hondo', gramos: 400 } },
  { id: 'cr-arroz-leche', nombre: 'Arroz con leche', kcal: 150, proteina: 3.5, grasa: 3, carbos: 27, porcion: { nombre: 'taza', gramos: 200 } },
  { id: 'cr-tres-leches', nombre: 'Tres leches', kcal: 300, proteina: 6, grasa: 12, carbos: 43, porcion: { nombre: 'porción', gramos: 120 } },
  { id: 'cr-agua-dulce', nombre: 'Agua dulce con leche', kcal: 75, proteina: 1.6, grasa: 1.3, carbos: 14, porcion: { nombre: 'taza', gramos: 250 } },
  { id: 'cr-cafe-leche', nombre: 'Café con leche y azúcar', kcal: 45, proteina: 1.6, grasa: 1.5, carbos: 6.5, porcion: { nombre: 'taza', gramos: 250 } },
  { id: 'cr-fresco-natural', nombre: 'Fresco natural con azúcar', kcal: 45, proteina: 0.3, grasa: 0, carbos: 11, porcion: { nombre: 'vaso', gramos: 300 } },
  { id: 'cr-pejibaye', nombre: 'Pejibaye cocido', kcal: 200, proteina: 3, grasa: 6, carbos: 36, porcion: { nombre: 'unidad', gramos: 30 } },
  { id: 'cr-guacamole', nombre: 'Aguacate en guacamole', kcal: 150, proteina: 2, grasa: 13, carbos: 9, porcion: { nombre: 'cucharada', gramos: 30 } },
  { id: 'cr-salsa-verduras', nombre: 'Salsa de verduras criolla', kcal: 100, proteina: 1, grasa: 0, carbos: 24, porcion: { nombre: 'cucharadita', gramos: 5 } },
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
