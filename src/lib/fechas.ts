const dosDigitos = (n: number) => String(n).padStart(2, '0');

/** Fecha local en formato AAAA-MM-DD. */
export function aFecha(d: Date): string {
  return `${d.getFullYear()}-${dosDigitos(d.getMonth() + 1)}-${dosDigitos(d.getDate())}`;
}

export const hoy = () => aFecha(new Date());

export function desdeFecha(fecha: string): Date {
  const [a, m, d] = fecha.split('-').map(Number);
  return new Date(a, m - 1, d);
}

export function sumarDias(fecha: string, dias: number): string {
  const d = desdeFecha(fecha);
  d.setDate(d.getDate() + dias);
  return aFecha(d);
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function fechaLarga(fecha: string): string {
  if (fecha === hoy()) return 'Hoy';
  if (fecha === sumarDias(hoy(), -1)) return 'Ayer';
  const d = desdeFecha(fecha);
  return `${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}`;
}

export function fechaCorta(fecha: string): string {
  const d = desdeFecha(fecha);
  return `${d.getDate()} ${MESES[d.getMonth()]}`;
}

export function horaTexto(h: number): string {
  if (h === 0) return '12 a. m.';
  if (h < 12) return `${h} a. m.`;
  if (h === 12) return '12 p. m.';
  return `${h - 12} p. m.`;
}

export const nuevoId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** Días de a hasta b (b - a). */
export function diasEntre(a: string, b: string): number {
  return Math.round((desdeFecha(b).getTime() - desdeFecha(a).getTime()) / 86400000);
}
