import type { Alimento } from './types';

/** Datos de un producto en Open Food Facts (base libre, incluye productos de Costa Rica). */
interface Producto {
  product_name?: string;
  product_name_es?: string;
  brands?: string;
  serving_quantity?: number | string;
  serving_size?: string;
  nutriments?: Record<string, number | string | undefined>;
}

const num = (v: unknown) => {
  const n = typeof v === 'string' ? Number(v) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : 0;
};

/** Busca un código de barras. Devuelve null si no está o no trae calorías. */
export async function buscarCodigo(codigo: string): Promise<Omit<Alimento, 'id'> | null> {
  const campos = 'product_name,product_name_es,brands,serving_quantity,serving_size,nutriments';
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(codigo)}.json?fields=${campos}`, {
    headers: { 'User-Agent': 'NutriDuo/0.2 (app personal)' },
  });
  if (!r.ok) return null;
  const json = (await r.json()) as { status?: number; product?: Producto };
  const p = json.product;
  if (json.status !== 1 || !p?.nutriments) return null;
  const n = p.nutriments;
  const kcal = num(n['energy-kcal_100g']) || num(n['energy_100g']) / 4.184;
  if (!kcal) return null;
  const nombre = [p.product_name_es || p.product_name, p.brands?.split(',')[0]].filter(Boolean).join(' · ') || `Producto ${codigo}`;
  const porcionG = num(p.serving_quantity);
  return {
    nombre,
    kcal: Math.round(kcal),
    proteina: num(n['proteins_100g']),
    grasa: num(n['fat_100g']),
    carbos: num(n['carbohydrates_100g']),
    ...(n['fiber_100g'] != null ? { fibra: num(n['fiber_100g']) } : {}),
    ...(n['sugars_100g'] != null ? { azucar: num(n['sugars_100g']) } : {}),
    ...(n['sodium_100g'] != null ? { sodio: Math.round(num(n['sodium_100g']) * 1000) } : {}),
    porcion: porcionG ? { nombre: p.serving_size || 'porción', gramos: porcionG } : { nombre: '100 g', gramos: 100 },
    codigo,
  };
}
