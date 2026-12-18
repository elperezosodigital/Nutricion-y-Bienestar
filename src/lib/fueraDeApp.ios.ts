import { actividadDescanso, type PropsDescanso } from '../widgets/descanso';
import { widgetMacros } from '../widgets/macros';
import type { LiveActivity } from 'expo-widgets';

/** Actualiza el widget de calorías y proteína que faltan. */
export function actualizarWidget(p: { kcalMeta: number; kcalComidas: number; protMeta: number; protComidas: number }) {
  try {
    widgetMacros.updateSnapshot({
      kcalFalta: Math.max(0, Math.round(p.kcalMeta - p.kcalComidas)),
      kcalMeta: Math.round(p.kcalMeta),
      kcalComidas: Math.round(p.kcalComidas),
      protFalta: Math.max(0, Math.round(p.protMeta - p.protComidas)),
      protMeta: Math.round(p.protMeta),
      actualizado: new Date().toISOString(),
    });
  } catch {
    // Sin la extensión del widget (por ejemplo en Expo Go): nada que hacer.
  }
}

let actual: LiveActivity<PropsDescanso> | null = null;

/** Muestra el descanso en la pantalla de bloqueo y la Dynamic Island; con fin null lo quita. */
export async function descansoEnBloqueo(fin: number | null, ejercicio: string, serie: string) {
  try {
    if (!fin || fin <= Date.now()) {
      if (actual) await actual.end('immediate');
      actual = null;
      return;
    }
    const props = { desde: Date.now(), hasta: fin, ejercicio, serie };
    if (actual) await actual.update(props, new Date(fin));
    else actual = actividadDescanso.start(props, 'nutriduo://entrenar', new Date(fin));
  } catch {
    actual = null;
  }
}
