import { gastoInicial, gastoPorDatos, metaDiaria, pesoTendencia, sumar } from './calculos';
import { hoy, sumarDias } from './fechas';
import type { Datos } from './store';
import type { Macros } from './types';

export interface Resumen {
  pesoActual: number | null;
  pesoTendenciaKg: number | null;
  gasto: number;
  gastoPorDatos: boolean;
  meta: Macros;
}

/** Cálculos compartidos por el Panel, el Registro y la Estrategia. */
export function calcularResumen(d: Datos): Resumen {
  const tendencia = pesoTendencia(d.pesajes);
  const ultimo = [...d.pesajes].sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  const pesoActual = ultimo?.kg ?? null;
  const pesoTendenciaKg = tendencia.length ? tendencia[tendencia.length - 1].kg : null;
  const kg = pesoTendenciaKg ?? pesoActual ?? 70;
  const real = gastoPorDatos(d.entradas, d.pesajes, sumarDias(hoy(), -27), hoy());
  const gasto = Math.round(real ?? gastoInicial(d.perfil, kg));
  return {
    pesoActual,
    pesoTendenciaKg,
    gasto,
    gastoPorDatos: real !== null,
    meta: metaDiaria(d.perfil, kg, gasto),
  };
}

export function totalDelDia(d: Datos, fecha: string): Macros {
  return sumar(d.entradas.filter(e => e.fecha === fecha));
}
