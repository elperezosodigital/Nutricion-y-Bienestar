import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { s, Tarjeta } from '../components/ui';
import { fechaLarga } from '../lib/fechas';
import { miles } from '../lib/formato';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';

const horaCorta = (iso: string) => new Date(iso).toLocaleTimeString('es-CR', { hour: 'numeric', minute: '2-digit' });

export default function EntrenoReloj() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { datos } = useDatos();
  const r = datos.entrenosReloj.find(x => x.id === id);
  if (!r) return <View style={s.pantalla} />;
  const ritmo = r.distanciaKm && r.distanciaKm > 0 ? r.minutos / r.distanciaKm : null;
  const filas: [string, string | null][] = [
    ['Duración', `${r.minutos} min`],
    ['Calorías activas', r.kcal != null ? `${miles(r.kcal)} kcal` : null],
    ['Distancia', r.distanciaKm != null ? `${r.distanciaKm.toString().replace('.', ',')} km` : null],
    ['Ritmo', ritmo ? `${Math.floor(ritmo)}:${String(Math.round((ritmo % 1) * 60)).padStart(2, '0')} min/km` : null],
    ['Pulso promedio', r.fcPromedio != null ? `${r.fcPromedio} lpm` : null],
    ['Pulso máximo', r.fcMaxima != null ? `${r.fcMaxima} lpm` : null],
    ['Desnivel positivo', r.desnivelM ? `${r.desnivelM} m` : null],
    ['Potencia promedio', r.potencia ? `${r.potencia} W` : null],
    ['Series (reloj)', r.series ? `${r.series}` : null],
    ['Registrado por', r.desdeReloj ? 'NutriDúo en el Apple Watch' : r.fuente],
  ];

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      <Stack.Screen options={{ title: r.tipo }} />
      <Text style={s.suave}>
        {fechaLarga(r.fecha)} · {horaCorta(r.inicio)} a {horaCorta(r.fin)}
      </Text>
      <Tarjeta estilo={{ gap: 0, paddingVertical: 4 }}>
        {filas
          .filter(([, v]) => v)
          .map(([n, v], i) => (
            <View key={n} style={[s.fila, { justifyContent: 'space-between', paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colores.borde }]}>
              <Text style={s.texto}>{n}</Text>
              <Text style={[s.texto, { fontWeight: '600' }]}>{v}</Text>
            </View>
          ))}
      </Tarjeta>
      <Text style={s.suave}>Copiado de la app Fitness a través de Apple Salud. Queda guardado en NutriDúo aunque después lo borres del reloj.</Text>
    </ScrollView>
  );
}
