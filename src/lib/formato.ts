/** 425 → "7 h 05 min". */
export function horasMin(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = Math.round(minutos % 60);
  return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`;
}

export const miles = (n: number) => Math.round(n).toLocaleString('es-CR');
