import { crearRespaldo } from './respaldo';
import type { Datos } from './store';

// La copia va al servicio de NutriDúo en Cloudflare, y de ahí la baja el server de la casa.
// El server no tiene que estar abierto a internet: es él quien sale a buscar las copias.
const URL_IA = process.env.EXPO_PUBLIC_IA_URL ?? '';
const CLAVE_IA = process.env.EXPO_PUBLIC_IA_CLAVE ?? '';

export const serverDisponible = () => URL_IA.length > 0;

/** Identificador al azar de esta persona para el server (no dice quién es). */
export function nuevoIdRespaldo(): string {
  const azar = () => Math.random().toString(36).slice(2, 10);
  return `${azar()}-${azar()}-${azar()}`;
}

export async function respaldarEnServer(d: Datos, idPersona: string, fecha: string): Promise<void> {
  if (!serverDisponible()) throw new Error('El servicio de NutriDúo no está configurado.');
  const r = await fetch(`${URL_IA.replace(/\/$/, '')}/respaldos`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-nutriduo-clave': CLAVE_IA,
      'x-nutriduo-persona': idPersona,
      'x-nutriduo-fecha': fecha,
    },
    body: JSON.stringify(crearRespaldo(d)),
  });
  if (!r.ok) {
    const cuerpo = (await r.json().catch(() => ({}))) as { error?: string };
    throw new Error(cuerpo.error ?? `Error ${r.status}`);
  }
}
