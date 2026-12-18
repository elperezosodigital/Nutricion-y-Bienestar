import { buscarEjercicio, recordsDeSesion, volumenSesion } from './ejercicios';
import { estadisticas, resumenesDiarios, type EstadisticasPeriodo } from './estadisticas';
import { sumarDias } from './fechas';
import { cerroMover } from './fitness';
import { metaDelDia } from './metaEntreno';
import { recuperacion } from './recuperacion';
import { historialCompleto, minutosItem } from './resumenEjercicio';
import type { Datos } from './store';
import { peso, pesoEntero } from './unidades';

export interface Semana {
  desde: string;
  hasta: string;
  actual: EstadisticasPeriodo;
  anterior: EstadisticasPeriodo;
  entrenos: number;
  entrenosAntes: number;
  minutosEjercicio: number;
  volumenKg: number;
  volumenAntes: number;
  records: string[];
  diasMoverCerrado: number;
  /** Días con proteína dentro de la meta (90 % o más). */
  diasProteina: number;
  /** Días con calorías a ±10 % de la meta. */
  diasEnMeta: number;
  recuperacionMedia: number | null;
  objetivo: string;
  logros: string[];
  pendientes: string[];
}

/** El domingo que cierra la semana de `fecha` (lunes a domingo). */
export function domingoDe(fecha: string): string {
  const dia = new Date(`${fecha}T12:00:00`).getDay();
  return sumarDias(fecha, dia === 0 ? 0 : 7 - dia);
}

const fmt = (n: number) => n.toLocaleString('es-CR');
const veces = (n: number) => (n === 1 ? '1 vez' : `${n} veces`);

/** Resumen de los 7 días que terminan en `hasta`, contra los 7 anteriores, con logros y pendientes. */
export function resumenSemana(d: Datos, hasta: string, desdeFijo?: string): Semana {
  const desde = desdeFijo ?? sumarDias(hasta, -6);
  const dias = resumenesDiarios(d, desde, hasta);
  const actual = estadisticas(dias);
  const anterior = estadisticas(resumenesDiarios(d, sumarDias(desde, -7), sumarDias(desde, -1)));
  const hist = historialCompleto(d);
  const en = (a: string, b: string) => hist.filter(x => x.fecha >= a && x.fecha <= b);
  const estaSem = en(desde, hasta);
  const semAntes = en(sumarDias(desde, -7), sumarDias(desde, -1));
  const vol = (xs: typeof hist) => xs.reduce((t, x) => t + (x.clase === 'gym' ? volumenSesion(x.sesion) : 0), 0);
  const sesiones = d.sesiones.filter(x => x.fin);
  const records = [
    ...new Set(sesiones.filter(x => x.fecha >= desde && x.fecha <= hasta).flatMap(x => recordsDeSesion(x, sesiones, d.misEjercicios))),
  ];
  let diasProteina = 0, diasEnMeta = 0;
  for (const x of dias) {
    if (x.kcal == null) continue;
    const m = metaDelDia(d, x.fecha).meta;
    if (x.proteina != null && x.proteina >= m.proteina * 0.9) diasProteina++;
    if (Math.abs(x.kcal - m.kcal) <= m.kcal * 0.1) diasEnMeta++;
  }
  const recs = dias.map(x => recuperacion(d, x.fecha)?.puntaje).filter((x): x is number => x != null);
  const s: Semana = {
    desde,
    hasta,
    actual,
    anterior,
    entrenos: estaSem.length,
    entrenosAntes: semAntes.length,
    minutosEjercicio: estaSem.reduce((t, x) => t + minutosItem(x), 0),
    volumenKg: Math.round(vol(estaSem)),
    volumenAntes: Math.round(vol(semAntes)),
    records,
    diasMoverCerrado: dias.filter(x => cerroMover(d.fitness[x.fecha])).length,
    diasProteina,
    diasEnMeta,
    recuperacionMedia: recs.length ? Math.round(recs.reduce((a, b) => a + b, 0) / recs.length) : null,
    objetivo: d.perfil.objetivo,
    logros: [],
    pendientes: [],
  };

  // Logros y pendientes en palabras simples.
  const { logros, pendientes } = s;
  if (records.length) logros.push(`Récord en ${records.slice(0, 3).join(', ')}${records.length > 3 ? ` y ${records.length - 3} más` : ''}.`);
  if (s.entrenos > s.entrenosAntes) logros.push(`Entrenaste ${veces(s.entrenos)}, ${s.entrenos - s.entrenosAntes} más que la semana pasada.`);
  else if (s.entrenos && s.entrenos < s.entrenosAntes) pendientes.push(`Entrenaste ${veces(s.entrenos)}, ${s.entrenosAntes - s.entrenos} menos que la semana pasada.`);
  else if (!s.entrenos) pendientes.push('No hubo entrenos esta semana.');
  if (s.volumenAntes && s.volumenKg > s.volumenAntes * 1.05) logros.push(`Levantaste ${pesoEntero(s.volumenKg - s.volumenAntes)} más de volumen.`);
  const n = dias.length;
  if (s.diasMoverCerrado >= Math.ceil(n * 0.7)) logros.push(`Cerraste el anillo de Moverse ${s.diasMoverCerrado} de ${n} días.`);
  else if (d.ajustes.saludActiva) pendientes.push(`El anillo de Moverse se cerró ${s.diasMoverCerrado} de ${n} días.`);
  const reg = actual.diasRegistrados;
  if (reg >= n - 1 && reg > 0) logros.push(`Registraste la comida ${reg} de ${n} días.`);
  else pendientes.push(`Registraste la comida ${reg} de ${n} días; registrar casi todos los días ajusta mejor la meta.`);
  if (reg) {
    if (s.diasProteina >= Math.ceil(reg * 0.7)) logros.push(`Llegaste a la proteína ${s.diasProteina} de ${reg} días.`);
    else pendientes.push(`La proteína quedó corta ${reg - s.diasProteina} de ${reg} días.`);
    if (s.diasEnMeta >= Math.ceil(reg * 0.6)) logros.push(`Te mantuviste en tus calorías ${s.diasEnMeta} de ${reg} días.`);
    else pendientes.push(`Las calorías se salieron de la meta ${reg - s.diasEnMeta} de ${reg} días.`);
  }
  if (actual.cambioPeso != null) {
    const baja = actual.cambioPeso < 0, sube = actual.cambioPeso > 0;
    const texto = `Tu peso de tendencia ${baja ? 'bajó' : sube ? 'subió' : 'se mantuvo'} ${peso(Math.abs(actual.cambioPeso))}.`;
    const vaBien = (d.perfil.objetivo === 'bajar' && baja) || (d.perfil.objetivo === 'subir' && sube) || (d.perfil.objetivo === 'mantener' && Math.abs(actual.cambioPeso) <= 0.3);
    (vaBien ? logros : pendientes).push(texto);
  }
  if (actual.suenoMin != null) {
    const h = actual.suenoMin / 60;
    if (h >= 7) logros.push(`Dormiste ${h.toFixed(1).replace('.', ',')} h por noche en promedio.`);
    else pendientes.push(`Dormiste ${h.toFixed(1).replace('.', ',')} h por noche; la meta es 7 o más.`);
  }
  if (actual.pasos != null && anterior.pasos != null && actual.pasos > anterior.pasos * 1.05)
    logros.push(`Caminaste ${fmt(actual.pasos - anterior.pasos)} pasos más por día.`);
  return s;
}

/** Datos de la semana para el entrenador con IA: solo números, sin nombre ni fotos. */
export function datosParaEntrenador(d: Datos, hoy: string) {
  const s = resumenSemana(d, hoy);
  const sesiones = d.sesiones.filter(x => x.fin && x.fecha >= s.desde);
  return {
    objetivo: d.perfil.objetivo,
    sexo: d.perfil.sexo,
    edad: d.perfil.edad,
    meta: metaDelDia(d, hoy).meta,
    recuperacionHoy: recuperacion(d, hoy)?.puntaje ?? null,
    semana: {
      kcalPromedio: s.actual.kcal,
      proteinaPromedio: s.actual.proteina,
      diasRegistrados: s.actual.diasRegistrados,
      diasProteina: s.diasProteina,
      diasEnMeta: s.diasEnMeta,
      cambioPesoKg: s.actual.cambioPeso,
      pesoTendenciaKg: s.actual.pesoFin,
      suenoHoras: s.actual.suenoMin != null ? Math.round(s.actual.suenoMin / 6) / 10 : null,
      pasosPromedio: s.actual.pasos,
      entrenos: s.entrenos,
      minutosEjercicio: s.minutosEjercicio,
      volumenKg: s.volumenKg,
      volumenSemanaAnterior: s.volumenAntes,
      diasMoverCerrado: s.diasMoverCerrado,
      recuperacionMedia: s.recuperacionMedia,
      records: s.records,
    },
    sesiones: sesiones.map(x => ({
      fecha: x.fecha,
      rutina: x.nombre,
      ejercicios: x.ejercicios.map(e => ({
        nombre: buscarEjercicio(e.ejercicioId, d.misEjercicios).nombre,
        series: e.series.filter(z => z.hecha).map(z => `${z.kg}kg x ${z.reps}`),
      })),
    })),
  };
}
