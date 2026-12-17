import { ScrollView, Text, View } from 'react-native';

import { Barras } from '../components/graficas';
import { s, Tarjeta } from '../components/ui';
import { desdeFecha, fechaLarga, hoy, sumarDias } from '../lib/fechas';
import { miles } from '../lib/formato';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';

const INICIAL = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

export default function Actividad() {
  const { datos } = useDatos();
  const fechas = Array.from({ length: 7 }, (_, i) => sumarDias(hoy(), i - 6));
  const dias = fechas.map(f => datos.salud[f]);
  const etiquetas = fechas.map(f => INICIAL[desdeFecha(f).getDay()]);
  const pasos = dias.map(d => d?.pasos ?? 0);
  const activas = dias.map(d => d?.kcalActivas ?? 0);
  const prom = (v: number[]) => (v.some(x => x > 0) ? v.reduce((a, b) => a + b, 0) / v.filter(x => x > 0).length : 0);
  const entrenos = fechas
    .slice()
    .reverse()
    .flatMap(f => (datos.salud[f]?.entrenamientos ?? []).map(e => ({ ...e, fecha: f })));

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      <Tarjeta estilo={{ gap: 6 }}>
        <Text style={s.suave}>Pasos · promedio 7 días</Text>
        <Text style={{ color: colores.texto, fontSize: 28, fontWeight: '600' }}>{miles(prom(pasos))}</Text>
        <Barras valores={pasos} etiquetas={etiquetas} color={colores.proteina} alto={120} ancho={300} />
      </Tarjeta>
      <Tarjeta estilo={{ gap: 6 }}>
        <Text style={s.suave}>Calorías activas (Fitness) · promedio 7 días</Text>
        <Text style={{ color: colores.texto, fontSize: 28, fontWeight: '600' }}>{miles(prom(activas))} <Text style={s.suave}>kcal</Text></Text>
        <Barras valores={activas} etiquetas={etiquetas} color={colores.activas} alto={120} ancho={300} />
      </Tarjeta>

      <Text style={s.tituloSeccion}>Entrenamientos</Text>
      {entrenos.length === 0 ? <Text style={s.suave}>No hay entrenamientos en los últimos 7 días.</Text> : null}
      {entrenos.map(e => (
        <View key={e.inicio} style={[s.fila, { backgroundColor: colores.tarjeta, borderRadius: 10, padding: 12 }]}>
          <View style={{ flex: 1 }}>
            <Text style={s.texto}>{e.tipo}</Text>
            <Text style={s.suave}>{fechaLarga(e.fecha)}</Text>
          </View>
          <Text style={s.suave}>{e.minutos} min{e.kcal ? ` · ${e.kcal} kcal` : ''}</Text>
        </View>
      ))}
    </ScrollView>
  );
}
