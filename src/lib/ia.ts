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

async function post<T>(ruta: string, cuerpo: unknown, validar: (x: any) => boolean): Promise<T> {
  if (!iaDisponible()) throw new Error('La IA todavía no está configurada.');
  const r = await fetch(`${URL_IA.replace(/\/$/, '')}${ruta}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-nutriduo-clave': CLAVE_IA },
    body: JSON.stringify(cuerpo),
  });
  const x = await r.json().catch(() => ({}));
  if (!r.ok || !validar(x)) {
    if (r.ok || r.status === 404) throw new Error('El servicio de IA necesita actualizarse para esta función.');
    throw new Error(x.error ?? `Error ${r.status}`);
  }
  return x as T;
}

export interface EtiquetaLeida {
  nombre: string;
  porcionNombre: string;
  porcionGramos: number;
  kcal: number;
  proteina: number;
  grasa: number;
  carbos: number;
  fibra: number | null;
  azucar: number | null;
  sodioMg: number | null;
  nota: string;
}

/** Lee la tabla nutricional de una o dos fotos (frente y tabla). Valores por porción. */
export const leerEtiqueta = (imagenes: { imagen: string; tipo?: string }[]) =>
  post<EtiquetaLeida>('/etiqueta', { imagenes }, x => typeof x.kcal === 'number' && typeof x.porcionGramos === 'number');

export interface RecetaImportada {
  nombre: string;
  porciones: number;
  ingredientes: AlimentoEstimado[];
  nota: string;
}

/** Importa una receta desde un enlace o la foto de un libro o una receta escrita a mano. */
export const importarReceta = (fuente: { url: string } | { imagen: string; tipo?: string }) =>
  post<RecetaImportada>('/receta', fuente, x => Array.isArray(x.ingredientes));
