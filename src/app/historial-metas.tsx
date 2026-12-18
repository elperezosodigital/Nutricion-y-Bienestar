import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { s, Tarjeta } from '../components/ui';
import { fechaLarga } from '../lib/fechas';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import { peso, pesoEntero } from '../lib/unidades';

export default function HistorialMetas() {
  const { datos, borrarCheckin } = useDatos();
  const lista = [...datos.checkins].reverse();

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      {lista.length === 0 ? <Text style={s.suave}>Todavía no hay check-ins. El primero aparece en la Estrategia el día que elegiste.</Text> : null}
      {lista.map(c => (
        <Pressable
          key={c.fecha}
          onLongPress={() =>
            Alert.alert('Borrar check-in', '¿Borrar este check-in? La meta vuelve a la del anterior.', [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Borrar', style: 'destructive', onPress: () => borrarCheckin(c.fecha) },
            ])
          }
        >
          <Tarjeta estilo={{ gap: 8 }}>
            <View style={s.fila}>
              <Text style={[s.texto, { flex: 1, fontWeight: '600' }]}>{fechaLarga(c.fecha)}</Text>
              <Text style={s.suave}>gasto {c.gasto} kcal{c.gastoPorDatos ? '' : ' (estimado)'}</Text>
            </View>
            <View style={[s.fila, { gap: 12 }]}>
              <Text style={{ color: colores.calorias, fontWeight: '600' }}>{c.meta.kcal} kcal</Text>
              <Text style={{ color: colores.proteina }}>{c.meta.proteina} P</Text>
              <Text style={{ color: colores.grasa }}>{c.meta.grasa} G</Text>
              <Text style={{ color: colores.carbos }}>{c.meta.carbos} C</Text>
            </View>
            <Text style={s.suave}>
              {c.pesoTendenciaKg != null ? `Peso tendencia ${peso(c.pesoTendenciaKg)} · ` : ''}
              {c.promedioKcal != null ? `promedio ${c.promedioKcal} kcal · ` : ''}
              {c.diasRegistrados}/7 días registrados
            </Text>
          </Tarjeta>
        </Pressable>
      ))}
      {lista.length ? <Text style={s.suave}>Mantené presionado un check-in para borrarlo.</Text> : null}
    </ScrollView>
  );
}
