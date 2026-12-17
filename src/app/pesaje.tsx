import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { MiniLinea } from '../components/graficas';
import { Boton, Campo, s, Tarjeta } from '../components/ui';
import { pesoTendencia } from '../lib/calculos';
import { fechaLarga, hoy } from '../lib/fechas';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';

export default function Pesaje() {
  const { datos, guardarPesaje, borrarPesaje } = useDatos();
  const hoyFecha = hoy();
  const deHoy = datos.pesajes.find(p => p.fecha === hoyFecha);
  const [kg, setKg] = useState(deHoy ? String(deHoy.kg) : '');
  const tendencia = pesoTendencia(datos.pesajes);
  const lista = [...datos.pesajes].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const tendenciaDe = (fecha: string) => tendencia.find(t => t.fecha === fecha)?.kg;

  const guardar = () => {
    const n = Number(kg.replace(',', '.'));
    if (!Number.isFinite(n) || n < 25 || n > 350) {
      Alert.alert('Peso no válido', 'Escribí el peso en kilos, por ejemplo 84,5.');
      return;
    }
    guardarPesaje({ fecha: hoyFecha, kg: Math.round(n * 10) / 10 });
  };

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido} keyboardShouldPersistTaps="handled">
      <Tarjeta estilo={{ gap: 12 }}>
        <Campo etiqueta="Peso de hoy" unidad="kg" keyboardType="decimal-pad" value={kg} onChangeText={setKg} />
        <Boton texto="Guardar" alPresionar={guardar} />
      </Tarjeta>

      <Tarjeta estilo={{ gap: 8 }}>
        <Text style={[s.texto, { fontWeight: '600' }]}>Tendencia</Text>
        <MiniLinea valores={tendencia.slice(-30).map(t => t.kg)} color={colores.proteina} ancho={300} alto={90} />
        <Text style={s.suave}>La tendencia suaviza los cambios de agua de un día para otro.</Text>
      </Tarjeta>

      {lista.map(p => (
        <Pressable
          key={p.fecha}
          onLongPress={() =>
            Alert.alert('Borrar pesaje', `¿Borrar el pesaje de ${fechaLarga(p.fecha)}?`, [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Borrar', style: 'destructive', onPress: () => borrarPesaje(p.fecha) },
            ])
          }
        >
          <View style={[s.fila, { backgroundColor: colores.tarjeta, borderRadius: 10, padding: 12 }]}>
            <Text style={[s.texto, { flex: 1 }]}>{p.kg.toFixed(1)} kg</Text>
            <Text style={s.suave}>tend. {tendenciaDe(p.fecha)?.toFixed(1)} · {fechaLarga(p.fecha)}</Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}
