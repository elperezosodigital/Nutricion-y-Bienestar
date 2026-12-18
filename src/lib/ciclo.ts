import { diasEntre, sumarDias } from './fechas';
import type { AjustesCiclo, DiaCiclo } from './types';

export const SINTOMAS = [
  'Cólicos', 'Dolor de cabeza', 'Hinchazón', 'Antojos', 'Cansancio', 'Cambios de humor',
  'Acné', 'Senos sensibles', 'Náuseas', 'Dolor de espalda', 'Insomnio', 'Mucha energía',
];

export type Fase = 'menstrual' | 'folicular' | 'ovulatoria' | 'lutea';
export const NOMBRE_FASE: Record<Fase, string> = {
  menstrual: 'Menstrual',
  folicular: 'Folicular',
  ovulatoria: 'Ovulatoria',
  lutea: 'Lútea',
};
export const CONSEJO_FASE: Record<Fase, string> = {
  menstrual: 'Es normal tener menos energía. Priorizá el descanso y el hierro (frijoles, carne, espinaca).',
  folicular: 'Suele ser la mejor fase para entrenar fuerte y subir pesos.',
  ovulatoria: 'La energía suele estar alta. Buen momento para intentar récords.',
  lutea: 'El gasto sube un poco y es normal tener más hambre. El peso puede subir 1 o 2 kg por agua antes de la regla: la tendencia lo suaviza.',
};

const conFlujo = (d?: DiaCiclo) => !!d?.flujo && d.flujo !== 'manchado';

/** Fechas en que empezó cada regla: un día con flujo después de al menos 3 días sin flujo. */
export function iniciosRegla(ciclo: Record<string, DiaCiclo>): string[] {
  const fechas = Object.keys(ciclo).filter(f => conFlujo(ciclo[f])).sort();
  const inicios: string[] = [];
  let previa: string | null = null;
  for (const f of fechas) {
    if (!previa || diasEntre(previa, f) > 3) inicios.push(f);
    previa = f;
  }
  return inicios;
}

function promedio(xs: number[]) {
  return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
}

export interface EstadoCiclo {
  /** Día del ciclo, 1 = primer día de la regla. */
  dia: number | null;
  fase: Fase | null;
  duracionCiclo: number;
  duracionRegla: number;
  /** Fecha estimada de la próxima regla. */
  proxima: string | null;
  diasParaRegla: number | null;
  ventanaFertil: { desde: string; hasta: string } | null;
  ovulacion: string | null;
  ultimoInicio: string | null;
  /** Ciclos pasados con su duración. */
  historial: { inicio: string; dias: number; regla: number }[];
  /** La duración varía más de 7 días entre ciclos. */
  irregular: boolean;
}

export function estadoCiclo(ciclo: Record<string, DiaCiclo>, a: AjustesCiclo, hoy: string): EstadoCiclo {
  const inicios = iniciosRegla(ciclo).filter(f => f <= hoy);
  const reglaDe = (inicio: string) => {
    let n = 0;
    for (let f = inicio; conFlujo(ciclo[f]) || (n < 10 && conFlujo(ciclo[sumarDias(f, 1)])); f = sumarDias(f, 1)) n++;
    return Math.max(1, n);
  };
  const historial = inicios.slice(0, -1).map((ini, i) => ({ inicio: ini, dias: diasEntre(ini, inicios[i + 1]), regla: reglaDe(ini) }))
    .filter(h => h.dias >= 18 && h.dias <= 60);
  const ultimos = historial.slice(-6);
  const duracionCiclo = promedio(ultimos.map(h => h.dias)) ?? a.duracionCiclo;
  const duracionRegla = promedio(inicios.slice(-6).map(reglaDe)) ?? a.duracionRegla;
  const dur = ultimos.map(h => h.dias);
  const irregular = dur.length >= 3 && Math.max(...dur) - Math.min(...dur) > 7;
  const ultimoInicio = inicios.length ? inicios[inicios.length - 1] : null;
  if (!ultimoInicio) {
    return { dia: null, fase: null, duracionCiclo, duracionRegla, proxima: null, diasParaRegla: null, ventanaFertil: null, ovulacion: null, ultimoInicio, historial, irregular };
  }
  const diaRaw = diasEntre(ultimoInicio, hoy) + 1;
  // Si la regla se atrasó, la próxima se corre a mañana como mínimo.
  let proxima = sumarDias(ultimoInicio, duracionCiclo);
  if (proxima <= hoy) proxima = sumarDias(hoy, 1);
  const ovulacion = sumarDias(proxima, -14);
  const ventanaFertil = { desde: sumarDias(ovulacion, -5), hasta: sumarDias(ovulacion, 1) };
  let fase: Fase;
  if (diaRaw <= duracionRegla) fase = 'menstrual';
  else if (hoy >= sumarDias(ovulacion, -1) && hoy <= sumarDias(ovulacion, 1)) fase = 'ovulatoria';
  else if (hoy < ovulacion) fase = 'folicular';
  else fase = 'lutea';
  return {
    dia: diaRaw,
    fase,
    duracionCiclo,
    duracionRegla,
    proxima,
    diasParaRegla: diasEntre(hoy, proxima),
    ventanaFertil,
    ovulacion,
    ultimoInicio,
    historial,
    irregular,
  };
}

/** Cómo pintar un día en el calendario. */
export function tipoDia(f: string, ciclo: Record<string, DiaCiclo>, e: EstadoCiclo, hoy: string): 'regla' | 'manchado' | 'prevista' | 'fertil' | 'ovulacion' | null {
  const d = ciclo[f];
  if (conFlujo(d)) return 'regla';
  if (d?.flujo === 'manchado') return 'manchado';
  if (f <= hoy || !e.proxima) return null;
  if (f >= e.proxima && f < sumarDias(e.proxima, e.duracionRegla)) return 'prevista';
  if (f === e.ovulacion) return 'ovulacion';
  if (e.ventanaFertil && f >= e.ventanaFertil.desde && f <= e.ventanaFertil.hasta) return 'fertil';
  return null;
}
