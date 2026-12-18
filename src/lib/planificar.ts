import { buscarEjercicio, planSeries, semanaDeBloque, ultimaVez } from './ejercicios';
import { hoy } from './fechas';
import { recuperacion } from './recuperacion';
import type { Datos } from './store';
import type { EjercicioRutina, Rutina } from './types';

/** Arma las series sugeridas de cada ejercicio de una rutina para hoy, con los saltos reales del gym. */
export function planificador(d: Datos, rutina?: Rutina | null) {
  const baja = recuperacion(d, hoy())?.nivel === 'bajo' || !!d.pausa;
  const gym = d.ajustes.gyms.find(g => g.id === d.ajustes.gymActual);
  const semanaBloque = semanaDeBloque(rutina?.bloqueInicio, hoy());
  return (er: EjercicioRutina) =>
    planSeries(er, ultimaVez(er.ejercicioId, d.sesiones), buscarEjercicio(er.ejercicioId, d.misEjercicios), baja, { gym, semanaBloque });
}
