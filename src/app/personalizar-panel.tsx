import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Interruptor, s, Tarjeta } from '../components/ui';
import { SECCIONES_PANEL, useDatos } from '../lib/store';
import { colores } from '../lib/theme';

export default function PersonalizarPanel() {
  const { datos, guardarAjustes } = useDatos();
  const panel = datos.ajustes.panel;

  const mover = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= panel.length) return;
    const nuevo = [...panel];
    [nuevo[i], nuevo[j]] = [nuevo[j], nuevo[i]];
    guardarAjustes({ panel: nuevo });
  };

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      <Text style={s.suave}>Elegí qué secciones ves en el Panel y en qué orden.</Text>
      <Tarjeta estilo={{ paddingVertical: 4 }}>
        {panel.map((p, i) => (
          <View key={p.clave} style={[s.fila, { paddingVertical: 10, gap: 10, borderBottomWidth: i < panel.length - 1 ? 1 : 0, borderBottomColor: colores.borde }]}>
            <Interruptor value={p.visible} onValueChange={v => guardarAjustes({ panel: panel.map(x => (x.clave === p.clave ? { ...x, visible: v } : x)) })} />
            <Text style={[s.texto, { flex: 1, opacity: p.visible ? 1 : 0.5 }]}>{SECCIONES_PANEL[p.clave]}</Text>
            <Pressable onPress={() => mover(i, -1)} hitSlop={8} accessibilityLabel="Subir">
              <Ionicons name="arrow-up" size={20} color={i === 0 ? colores.borde : colores.texto} />
            </Pressable>
            <Pressable onPress={() => mover(i, 1)} hitSlop={8} accessibilityLabel="Bajar">
              <Ionicons name="arrow-down" size={20} color={i === panel.length - 1 ? colores.borde : colores.texto} />
            </Pressable>
          </View>
        ))}
      </Tarjeta>
    </ScrollView>
  );
}
