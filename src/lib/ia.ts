// Estimación de comidas con IA a través del Worker propio (carpeta /worker).
// La dirección y la clave de la app se ponen en .env (ver README); la clave de
// Anthropic queda solo en el Worker.

export interface AlimentoEstimado {
  nombre: string;
  gramos: number;
  kcal: number;
  proteina: number;
  grasa: number;
  carbos: number;
}

export interface Estimacion {
  alimentos: AlimentoEstimado[];
  nota: string;
}

const URL_IA = process.env.EXPO_PUBLIC_IA_URL ?? '';
const CLAVE_IA = process.env.EXPO_PUBLIC_IA_CLAVE ?? '';

export const iaDisponible = () => URL_IA.length > 0;

export async function estimarComida(entrada: { texto?: string; imagen?: string; tipo?: string }): Promise<Estimacion> {
  if (!iaDisponible()) throw new Error('La IA todavía no está configurada.');
  const r = await fetch(URL_IA, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-nutriduo-clave': CLAVE_IA },
    body: JSON.stringify(entrada),
  });
  const cuerpo = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(cuerpo.error ?? `Error ${r.status}`);
  return cuerpo as Estimacion;
}

export interface Consejo {
  area: 'comida' | 'entreno' | 'descanso' | 'cuerpo';
  titulo: string;
  detalle: string;
}

export interface Consejos {
  resumen: string;
  consejos: Consejo[];
}

/** Consejos del entrenador con IA a partir de los números de la semana (sin nombre ni fotos). */
export async function pedirConsejos(datos: unknown): Promise<Consejos> {
  if (!iaDisponible()) throw new Error('La IA todavía no está configurada.');
  const r = await fetch(`${URL_IA.replace(/\/$/, '')}/entrenador`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-nutriduo-clave': CLAVE_IA },
    body: JSON.stringify(datos),
  });
  const cuerpo = await r.json().catch(() => ({}));
  if (!r.ok || !Array.isArray(cuerpo.consejos)) {
    // Un Worker viejo sin la ruta /entrenador contesta como si fuera una comida.
    if (r.status === 400 || r.status === 404 || (r.ok && !Array.isArray(cuerpo.consejos)))
      throw new Error('El servicio de IA todavía no tiene el entrenador. Hay que volver a publicar el Worker.');
    throw new Error(cuerpo.error ?? `Error ${r.status}`);
  }
  return cuerpo as Consejos;
}
