import { buscarEjercicio, planSeries, ultimaVez } from './ejercicios';
import { hoy } from './fechas';
import { recuperacion } from './recuperacion';
import type { Datos } from './store';
import type { EjercicioRutina } from './types';

/** Arma las series sugeridas de cada ejercicio de una rutina para hoy. */
export function planificador(d: Datos) {
  const baja = recuperacion(d, hoy())?.nivel === 'bajo';
  return (er: EjercicioRutina) => planSeries(er, ultimaVez(er.ejercicioId, d.sesiones), buscarEjercicio(er.ejercicioId, d.misEjercicios), baja);
}
