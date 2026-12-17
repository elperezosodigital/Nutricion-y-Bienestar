import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform, Share } from 'react-native';

import type { Datos } from './store';

const celda = (v: unknown) => {
  const t = v == null ? '' : String(v);
  return /[",\n;]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
const csv = (filas: unknown[][]) => filas.map(f => f.map(celda).join(',')).join('\n');

/** Arma un CSV con comidas, pesajes, medidas y notas para abrir en Excel o Numbers. */
export function datosEnCsv(d: Datos): string {
  const partes = [
    '# Comidas',
    csv([
      ['fecha', 'hora', 'alimento', 'gramos', 'kcal', 'proteina_g', 'grasa_g', 'carbos_g', 'fibra_g', 'azucar_g', 'sodio_mg'],
      ...[...d.entradas]
        .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.hora - b.hora)
        .map(e => [e.fecha, e.hora, e.nombre, e.gramos, e.kcal, e.proteina, e.grasa, e.carbos, e.fibra, e.azucar, e.sodio]),
    ]),
    '',
    '# Pesajes',
    csv([['fecha', 'kg', 'grasa_pct', 'origen'], ...[...d.pesajes].sort((a, b) => a.fecha.localeCompare(b.fecha)).map(p => [p.fecha, p.kg, p.grasaPct, p.origen ?? 'manual'])]),
    '',
    '# Medidas (cm)',
    csv([['fecha', 'cintura', 'cadera', 'pecho', 'brazo', 'muslo', 'cuello'], ...d.medidas.map(m => [m.fecha, m.cintura, m.cadera, m.pecho, m.brazo, m.muslo, m.cuello])]),
    '',
    '# Check-ins',
    csv([['fecha', 'gasto_kcal', 'meta_kcal', 'proteina_g', 'grasa_g', 'carbos_g', 'peso_tendencia_kg'], ...d.checkins.map(c => [c.fecha, c.gasto, c.meta.kcal, c.meta.proteina, c.meta.grasa, c.meta.carbos, c.pesoTendenciaKg])]),
    '',
    '# Notas',
    csv([['fecha', 'nota'], ...Object.entries(d.notas).sort()]),
  ];
  return partes.join('\n');
}

export async function exportarDatos(d: Datos, fecha: string) {
  const texto = datosEnCsv(d);
  if (Platform.OS === 'web') {
    await Share.share({ message: texto });
    return;
  }
  const archivo = new File(Paths.cache, `nutriduo-${fecha}.csv`);
  if (archivo.exists) archivo.delete();
  archivo.create();
  await archivo.write(texto);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(archivo.uri, { mimeType: 'text/csv', dialogTitle: 'Exportar datos de NutriDúo', UTI: 'public.comma-separated-values-text' });
  } else {
    await Share.share({ message: texto });
  }
}
