import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { s, Tarjeta } from '../components/ui';
import { buscarEjercicio, cruzaCon, minutosSesion, textoSerie, unoRM, volumenEjercicio, volumenSesion } from '../lib/ejercicios';
import { fechaLarga } from '../lib/fechas';
import { miles } from '../lib/formato';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import { peso, pesoEntero } from '../lib/unidades';

const horaCorta = (iso: string) => new Date(iso).toLocaleTimeString('es-CR', { hour: 'numeric', minute: '2-digit' });

export default function DetalleSesion() {
  const { id, records } = useLocalSearchParams<{ id: string; records?: string }>();
  const { datos, borrarSesion } = useDatos();
  const ses = datos.sesiones.find(x => x.id === id);
  if (!ses) return <View style={s.pantalla} />;
  const reloj = cruzaCon(ses, datos.entrenosReloj);
  const nuevos = records ? records.split('|').filter(Boolean) : [];
  const series = ses.ejercicios.reduce((t, e) => t + e.series.length, 0);

  const borrar = () =>
    Alert.alert('Borrar entrenamiento', 'Se borra del historial de la app (no de Apple Salud).', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: () => {
          router.back();
          borrarSesion(ses.id);
        },
      },
    ]);

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      <Stack.Screen options={{ title: ses.nombre }} />
      {nuevos.length ? (
        <Tarjeta estilo={{ borderWidth: 1, borderColor: colores.grasa, gap: 4 }}>
          <Text style={{ color: colores.grasa, fontWeight: '700' }}>¡Récord nuevo!</Text>
          <Text style={s.texto}>{nuevos.join(', ')}</Text>
        </Tarjeta>
      ) : null}

      <Tarjeta estilo={{ gap: 10 }}>
        <Text style={s.suave}>
          {fechaLarga(ses.fecha)} · {horaCorta(ses.inicio)} a {ses.fin ? horaCorta(ses.fin) : '—'}{ses.lugar ? ` · ${ses.lugar}` : ''}
        </Text>
        <View style={[s.fila, { justifyContent: 'space-between' }]}>
          {[
            [`${minutosSesion(ses)}`, 'minutos'],
            [`${series}`, 'series'],
            [pesoEntero(volumenSesion(ses)).split(' (')[0], 'de volumen'],
          ].map(([v, n]) => (
            <View key={n}>
              <Text style={{ color: colores.texto, fontSize: 20, fontWeight: '600' }}>{v}</Text>
              <Text style={s.suave}>{n}</Text>
            </View>
          ))}
        </View>
      </Tarjeta>

      {reloj ? (
        <Pressable onPress={() => router.push({ pathname: '/entreno-reloj', params: { id: reloj.id } })}>
          <Tarjeta estilo={{ gap: 6 }}>
            <Text style={[s.texto, { fontWeight: '600' }]}>⌚ Del Apple Watch · {reloj.tipo}</Text>
            <Text style={s.suave}>
              {[reloj.kcal ? `${miles(reloj.kcal)} kcal activas` : null, reloj.fcPromedio ? `pulso promedio ${reloj.fcPromedio} lpm` : null, reloj.fcMaxima ? `máximo ${reloj.fcMaxima}` : null]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </Tarjeta>
        </Pressable>
      ) : null}

      {ses.ejercicios.map((ej, i) => {
        const info = buscarEjercicio(ej.ejercicioId, datos.misEjercicios);
        const mejor = Math.max(...ej.series.map(x => unoRM(x.kg, x.reps)));
        return (
          <Pressable key={i} onPress={() => router.push({ pathname: '/ejercicio-detalle', params: { id: ej.ejercicioId } })}>
            <Tarjeta estilo={{ gap: 4 }}>
              <Text style={[s.texto, { fontWeight: '700', color: colores.proteina }]}>{info.nombre}</Text>
              {ej.series.map((x, j) => (
                <View key={j} style={[s.fila, { justifyContent: 'space-between' }]}>
                  <Text style={s.texto}>
                    {j + 1}. {textoSerie(x)}
                  </Text>
                  <Text style={s.suave}>{x.kg > 0 ? `1RM ${peso(unoRM(x.kg, x.reps), { dec: 0 })}` : ''}</Text>
                </View>
              ))}
              <Text style={s.suave}>
                Volumen {pesoEntero(volumenEjercicio(ej))}{mejor > 0 ? ` · mejor 1RM est. ${peso(mejor, { dec: 0 })}` : ''}
              </Text>
            </Tarjeta>
          </Pressable>
        );
      })}

      <Pressable onPress={borrar} style={{ alignItems: 'center', padding: 12 }}>
        <Text style={{ color: colores.proteina }}>Borrar entrenamiento</Text>
      </Pressable>
    </ScrollView>
  );
}
