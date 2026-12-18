export const DISCOS_KG = [25, 20, 15, 10, 5, 2.5, 1.25];
export const DISCOS_LB = [45, 35, 25, 10, 5, 2.5];

/** Discos por lado para llegar a un peso total (todo en la misma unidad). Usa el más grande que entra. */
export function discosPorLado(total: number, barra: number, disponibles: number[]) {
  let resto = Math.max(0, (total - barra) / 2);
  const usados: number[] = [];
  for (const d of [...disponibles].sort((a, b) => b - a)) {
    while (resto + 1e-6 >= d) {
      usados.push(d);
      resto -= d;
    }
  }
  const real = barra + usados.reduce((a, b) => a + b, 0) * 2;
  return { usados, real: Math.round(real * 100) / 100, falta: Math.round(resto * 2 * 100) / 100 };
}
