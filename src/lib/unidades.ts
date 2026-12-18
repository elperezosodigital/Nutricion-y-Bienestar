/** Pesos en kilos y libras. Todo se guarda en kg; se muestra en las dos unidades. */
export type UnidadPeso = 'kg' | 'lb';

export const LB_POR_KG = 2.20462;

let principal: UnidadPeso = 'kg';

/** La unidad que va primero y en la que se escribe. La fija el almacén al cargar los ajustes. */
export function fijarUnidadPrincipal(u: UnidadPeso) {
  principal = u;
}
export const unidadPrincipal = () => principal;
export const unidadSecundaria = (): UnidadPeso => (principal === 'kg' ? 'lb' : 'kg');

export const aLb = (kg: number) => kg * LB_POR_KG;
export const aKg = (lb: number) => lb / LB_POR_KG;

/** Convierte kg a la unidad pedida. */
export const enUnidad = (kg: number, u: UnidadPeso = principal) => (u === 'kg' ? kg : aLb(kg));
/** Convierte un número escrito en la unidad principal a kg. */
export const desdeUnidad = (n: number, u: UnidadPeso = principal) => (u === 'kg' ? n : aKg(n));

function num(n: number, dec: number) {
  const r = Math.round(n * 10 ** dec) / 10 ** dec;
  return r.toLocaleString('es-CR', { minimumFractionDigits: dec ? Math.min(dec, r % 1 ? dec : 0) : 0, maximumFractionDigits: dec });
}

/** 80 → "80 kg". */
export function peso1(kg: number, u: UnidadPeso = principal, dec = 1) {
  return `${num(enUnidad(kg, u), dec)} ${u}`;
}

/** 80 → "80 kg (176,4 lb)" (la unidad principal primero). */
export function peso(kg: number, opciones: { dec?: number; signo?: boolean } = {}) {
  const { dec = 1, signo = false } = opciones;
  const s = signo && kg > 0 ? '+' : signo && kg < 0 ? '−' : '';
  const v = signo ? Math.abs(kg) : kg;
  return `${s}${peso1(v, principal, dec)} (${s}${peso1(v, unidadSecundaria(), dec)})`;
}

/** Para pesos grandes (volumen): sin decimales. */
export function pesoEntero(kg: number) {
  const a = Math.round(enUnidad(kg, principal)).toLocaleString('es-CR');
  const b = Math.round(enUnidad(kg, unidadSecundaria())).toLocaleString('es-CR');
  return `${a} ${principal} (${b} ${unidadSecundaria()})`;
}
