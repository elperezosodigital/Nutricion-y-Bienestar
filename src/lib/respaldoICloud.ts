import type { Respaldo } from './respaldo';
import type { Datos } from './store';

// iCloud solo existe en el iPhone; en la web no hace nada.
export async function iCloudDisponible(): Promise<boolean> {
  return false;
}
export async function respaldarEnICloud(_d: Datos, _fecha: string): Promise<void> {}
export async function copiasEnICloud(): Promise<string[]> {
  return [];
}
export async function leerCopiaICloud(_archivo: string): Promise<Respaldo> {
  throw new Error('iCloud no está disponible acá.');
}
