import { macrosDe } from './alimentos';
import type { Alimento, ComidaPlan, MomentoComida, PlanSemanal } from './types';

export const MOMENTOS: { clave: MomentoComida; nombre: string; hora: number }[] = [
  { clave: 'desayuno', nombre: 'Desayuno', hora: 8 },
  { clave: 'almuerzo', nombre: 'Almuerzo', hora: 13 },
  { clave: 'cena', nombre: 'Cena', hora: 19 },
];

export const planVacio = (semana: string): PlanSemanal => ({ semana, comidas: {}, comprado: [], proporcionPareja: 80 });

/** Si el plan lo armó la otra persona, sus porciones quedan al revés. */
export function desdeLaPareja(p: PlanSemanal, yo: string): PlanSemanal {
  if (!p.autor || p.autor === yo) return p;
  const comidas: Record<string, ComidaPlan> = {};
  for (const [k, c] of Object.entries(p.comidas)) comidas[k] = { ...c, gramosMios: c.gramosPareja, gramosPareja: c.gramosMios };
  return { ...p, comidas, autor: yo, proporcionPareja: Math.round(10000 / (p.proporcionPareja || 100)) };
}

/** Lista de compras: ingredientes de las recetas (o el alimento mismo) por los gramos de los dos. */
export function listaCompras(plan: PlanSemanal, alimentos: Alimento[]): { nombre: string; gramos: number }[] {
  const total = new Map<string, number>();
  const sumar = (n: string, g: number) => total.set(n, (total.get(n) ?? 0) + g);
  for (const c of Object.values(plan.comidas)) {
    const g = c.gramosMios + c.gramosPareja;
    const a = alimentos.find(x => x.id === c.alimentoId);
    if (a?.ingredientes?.length) {
      const pesoReceta = a.ingredientes.reduce((t, i) => t + i.gramos, 0) || 1;
      for (const i of a.ingredientes) sumar(i.nombre, (i.gramos / pesoReceta) * g);
    } else sumar(c.nombre, g);
  }
  return [...total.entries()].map(([nombre, gramos]) => ({ nombre, gramos: Math.round(gramos) })).sort((a, b) => a.nombre.localeCompare(b.nombre));
}

export function macrosPlanDia(plan: PlanSemanal, fecha: string, alimentos: Alimento[]) {
  let kcal = 0, proteina = 0;
  for (const m of MOMENTOS) {
    const c = plan.comidas[`${fecha}|${m.clave}`];
    const a = c && alimentos.find(x => x.id === c.alimentoId);
    if (a) {
      const x = macrosDe(a, c.gramosMios);
      kcal += x.kcal;
      proteina += x.proteina;
    }
  }
  return { kcal: Math.round(kcal), proteina: Math.round(proteina) };
}
