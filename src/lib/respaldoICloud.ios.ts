import { CloudStorage, CloudStorageScope } from 'react-native-cloud-storage';

import { archivoDelDia, copiasViejas, crearRespaldo, leerRespaldo, type Respaldo } from './respaldo';
import type { Datos } from './store';

// Carpeta oculta de la app dentro del iCloud de quien usa el teléfono:
// cada persona solo ve y recupera sus propias copias.
const ALCANCE = CloudStorageScope.AppData;
const CARPETA = '/respaldos';

export async function iCloudDisponible(): Promise<boolean> {
  try {
    return await CloudStorage.isCloudAvailable();
  } catch {
    return false;
  }
}

export async function respaldarEnICloud(d: Datos, fecha: string): Promise<void> {
  if (!(await CloudStorage.exists(CARPETA, ALCANCE))) await CloudStorage.mkdir(CARPETA, ALCANCE);
  await CloudStorage.writeFile(`${CARPETA}/${archivoDelDia(fecha)}`, JSON.stringify(crearRespaldo(d)), ALCANCE);
  const archivos = await CloudStorage.readdir(CARPETA, ALCANCE);
  for (const viejo of copiasViejas(archivos)) await CloudStorage.unlink(`${CARPETA}/${viejo}`, ALCANCE).catch(() => {});
}

/** Copias guardadas, de la más nueva a la más vieja. */
export async function copiasEnICloud(): Promise<string[]> {
  if (!(await CloudStorage.exists(CARPETA, ALCANCE))) return [];
  const archivos = await CloudStorage.readdir(CARPETA, ALCANCE);
  return archivos.filter(a => /^nutriduo-\d{4}-\d{2}-\d{2}\.json$/.test(a)).sort().reverse();
}

export async function leerCopiaICloud(archivo: string): Promise<Respaldo> {
  const ruta = `${CARPETA}/${archivo}`;
  // En un teléfono nuevo el archivo puede estar solo en la nube: primero se baja.
  await CloudStorage.downloadFile(ruta, ALCANCE).catch(() => {});
  return leerRespaldo(await CloudStorage.readFile(ruta, ALCANCE));
}
