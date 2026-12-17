import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/** Copia una foto elegida a la carpeta de la app para que no se pierda. */
export async function guardarFotoProgreso(uri: string, fecha: string): Promise<string> {
  if (Platform.OS === 'web') return uri;
  const carpeta = new Directory(Paths.document, 'progreso');
  if (!carpeta.exists) carpeta.create({ intermediates: true });
  const destino = new File(carpeta, `${fecha}-${Date.now()}.jpg`);
  await new File(uri).copy(destino);
  return destino.uri;
}

export function borrarFotoProgreso(uri: string) {
  if (Platform.OS === 'web') return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // ya no existe
  }
}
