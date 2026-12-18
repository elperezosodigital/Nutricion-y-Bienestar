import { pesoTendencia, sumar } from './calculos';
import { sumarDias } from './fechas';
import { gastoEn } from './resumen';
import { enPausa } from './bienestar';
import { estadoCiclo } from './ciclo';
import { recuperacion } from './recuperacion';
import { historialCompleto, minutosItem } from './resumenEjercicio';
import type { Datos } from './store';

/** Resumen de un día, el mismo que se comparte con la pareja en la nube. */
export interface ResumenDia {
  fecha: string;
  kcal: number | null;
  proteina: number | null;
  grasa: number | null;
  carbos: number | null;
  pesoTendencia: number | null;
  pasos: number | null;
  suenoMin: number | null;
  kcalActivas: number | null;
  /** Anillos del día y sus metas. */
  mover: number | null;
  moverMeta: number | null;
  ejercicioMin: number | null;
  ejercicioMeta: number | null;
  dePie: number | null;
  dePieMeta: number | null;
  /** Entrenamientos del día (gym + reloj). */
  entrenos: number | null;
  /** Puntaje de recuperación 0-100. */
  recuperacion: number | null;
  /** Fase del ciclo y días para la regla (solo si ella elige compartirlo). */
  /** Registró comida o se movió ese día (para la racha de pareja). */
  registro?: boolean | null;
  /** Minutos de ejercicio que suma a la misión semanal. */
  misionMin?: number | null;
  cicloFase?: string | null;
  cicloDiasRegla?: number | null;
}

export function resumenesDiarios(d: Datos, desde: string, hasta: string): ResumenDia[] {
  const fuera = new Set(d.diasExcluidos);
  const tendencia = new Map(pesoTendencia(d.pesajes).map(t => [t.fecha, t.kg]));
  const lista: ResumenDia[] = [];
  const historial = historialCompleto(d);
  for (let f = desde; f <= hasta; f = sumarDias(f, 1)) {
    const fit = d.fitness[f];
    const ent = historial.filter(x => x.fecha === f).length;
    const delDia = d.entradas.filter(e => e.fecha === f);
    const t = delDia.length && !fuera.has(f) ? sumar(delDia) : null;
    const s = d.salud[f];
    lista.push({
      fecha: f,
      kcal: t ? Math.round(t.kcal) : null,
      proteina: t ? Math.round(t.proteina) : null,
      grasa: t ? Math.round(t.grasa) : null,
      carbos: t ? Math.round(t.carbos) : null,
      pesoTendencia: tendencia.has(f) ? Math.round((tendencia.get(f) as number) * 10) / 10 : null,
      pasos: fit?.pasos ?? s?.pasos ?? null,
      suenoMin: s?.sueno?.total || null,
      kcalActivas: s?.kcalActivas ?? fit?.mover ?? null,
      mover: fit?.mover ?? null,
      moverMeta: fit?.moverMeta ?? null,
      ejercicioMin: fit?.ejercicio ?? null,
      ejercicioMeta: fit?.ejercicioMeta ?? null,
      dePie: fit?.dePie ?? null,
      dePieMeta: fit?.dePieMeta ?? null,
      entrenos: ent || null,
      recuperacion: recuperacion(d, f)?.puntaje ?? null,
      registro: delDia.length > 0 || (fit?.ejercicio ?? 0) >= 10 || ent > 0 || enPausa(d, f),
      misionMin: fit?.ejercicio ?? (ent ? Math.round(historial.filter(x => x.fecha === f).reduce((t, x) => t + minutosItem(x), 0)) : null),
      cicloFase: null,
      cicloDiasRegla: null,
    });
  }
  return lista;
}

export interface EstadisticasPeriodo {
  dias: number;
  diasRegistrados: number;
  kcal: number | null;
  proteina: number | null;
  pesoInicio: number | null;
  pesoFin: number | null;
  cambioPeso: number | null;
  pasos: number | null;
  suenoMin: number | null;
  kcalActivas: number | null;
}

const promedio = (v: (number | null)[]) => {
  const n = v.filter((x): x is number => x != null);
  return n.length ? Math.round(n.reduce((a, b) => a + b, 0) / n.length) : null;
};

/** Estadísticas de un periodo a partir de resúmenes diarios (propios o de la pareja). */
export function estadisticas(dias: ResumenDia[]): EstadisticasPeriodo {
  const pesos = dias.filter(x => x.pesoTendencia != null).map(x => x.pesoTendencia as number);
  const pesoInicio = pesos.length ? pesos[0] : null;
  const pesoFin = pesos.length ? pesos[pesos.length - 1] : null;
  return {
    dias: dias.length,
    diasRegistrados: dias.filter(x => x.kcal != null).length,
    kcal: promedio(dias.map(x => x.kcal)),
    proteina: promedio(dias.map(x => x.proteina)),
    pesoInicio,
    pesoFin,
    cambioPeso: pesoInicio != null && pesoFin != null && pesos.length > 1 ? Math.round((pesoFin - pesoInicio) * 10) / 10 : null,
    pasos: promedio(dias.map(x => x.pasos)),
    suenoMin: promedio(dias.map(x => x.suenoMin)),
    kcalActivas: promedio(dias.map(x => x.kcalActivas)),
  };
}

export function gastoAl(d: Datos, fecha: string) {
  return gastoEn(d, fecha).gasto;
}

/** Deja solo lo que la persona eligió compartir; el resto va vacío. */
export function soloLoCompartido(d: Datos, dias: ResumenDia[]): ResumenDia[] {
  const c = d.ajustes.compartir;
  const ciclo = c.ciclo === true && d.perfil.sexo === 'mujer' && d.ajustes.ciclo.activo;
  return dias.map(r => ({
    ...r,
    ...(c.comida ? {} : { kcal: null, proteina: null, grasa: null, carbos: null }),
    ...(c.peso ? {} : { pesoTendencia: null }),
    ...(c.actividad ? {} : { pasos: null, kcalActivas: null, mover: null, moverMeta: null, ejercicioMin: null, ejercicioMeta: null, dePie: null, dePieMeta: null }),
    ...(c.entrenos ? {} : { entrenos: null }),
    ...(c.sueno ? {} : { suenoMin: null }),
    ...(c.recuperacion ? {} : { recuperacion: null }),
    ...(c.racha ? {} : { registro: null, misionMin: null }),
    ...(ciclo ? (() => {
      const e = estadoCiclo(d.ciclo, d.ajustes.ciclo, r.fecha);
      return { cicloFase: e.fase, cicloDiasRegla: e.diasParaRegla };
    })() : { cicloFase: null, cicloDiasRegla: null }),
  }));
}
