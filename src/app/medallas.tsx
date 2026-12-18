import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { s } from '../components/ui';
import { fechaCorta } from '../lib/fechas';
import { medallas, type Medalla } from '../lib/medallas';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';

function Insignia({ m }: { m: Medalla }) {
  return (
    <View style={{ width: '31%', marginHorizontal: '1.1%', alignItems: 'center', gap: 6, marginBottom: 14 }}>
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 20,
          transform: [{ rotate: '45deg' }],
          backgroundColor: m.logrado ? m.color : colores.tarjetaAlta,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: m.logrado ? 1 : 0.6,
        }}
      >
        <View style={{ transform: [{ rotate: '-45deg' }] }}>
          <Ionicons name={m.icono as keyof typeof Ionicons.glyphMap} size={30} color={m.logrado ? '#121212' : colores.textoSuave} />
        </View>
      </View>
      <Text style={[s.texto, { textAlign: 'center', fontWeight: '600', fontSize: 13 }]} numberOfLines={2}>
        {m.nombre}
      </Text>
      <Text style={[s.suave, { textAlign: 'center', fontSize: 11 }]} numberOfLines={3}>
        {m.logrado ? (m.veces && m.veces > 1 ? `${m.veces} veces` : m.fecha ? fechaCorta(m.fecha) : 'Lograda') : m.avance ? `${m.avance[0]} de ${m.avance[1]}` : m.descripcion}
      </Text>
    </View>
  );
}

export default function Medallas() {
  const { datos } = useDatos();
  const lista = useMemo(() => medallas(datos), [datos]);
  const grupos = ['Actividad', 'Gym', 'Nutrición', 'Cuerpo'] as const;
  const logradas = lista.filter(m => m.logrado).length;

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      <Text style={s.suave}>
        {logradas} de {lista.length} medallas. Se calculan con tus anillos, entrenos, comidas y pesajes.
      </Text>
      {grupos.map(g => (
        <View key={g} style={{ gap: 10 }}>
          <Text style={s.tituloSeccion}>{g}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start' }}>
            {lista
              .filter(m => m.grupo === g)
              .sort((a, b) => Number(b.logrado) - Number(a.logrado))
              .map(m => (
                <Insignia key={m.id} m={m} />
              ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
