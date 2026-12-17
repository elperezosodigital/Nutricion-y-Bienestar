import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { s, Tarjeta } from '../components/ui';
import { fechaLarga, hoy, sumarDias } from '../lib/fechas';
import { calcularResumen, totalDelDia } from '../lib/resumen';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';

/** Administrador de datos de nutrición: revisar cada día y marcar los incompletos. */
export default function Dias() {
  const { datos, alternarDiaExcluido } = useDatos();
  const { meta } = calcularResumen(datos);
  const dias = Array.from({ length: 42 }, (_, i) => sumarDias(hoy(), -i));

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      <Text style={s.suave}>
        Marcá como incompleto un día en que no registraste todo lo que comiste: no cuenta para calcular tu gasto. Tocá la fecha para ver o corregir ese día.
      </Text>
      <Tarjeta estilo={{ paddingVertical: 4 }}>
        {dias.map(f => {
          const t = totalDelDia(datos, f);
          const excluido = datos.diasExcluidos.includes(f);
          const vacio = t.kcal === 0;
          const bajo = !vacio && t.kcal < meta.kcal * 0.5;
          return (
            <View key={f} style={[s.fila, { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colores.borde, opacity: excluido ? 0.5 : 1 }]}>
              <Pressable style={{ flex: 1 }} onPress={() => router.push({ pathname: '/agregar', params: { fecha: f } })}>
                <Text style={s.texto}>{fechaLarga(f)}</Text>
                <Text style={s.suave}>
                  {vacio ? 'Sin registros' : `${Math.round(t.kcal)} kcal · ${Math.round(t.proteina)} P · ${Math.round(t.grasa)} G · ${Math.round(t.carbos)} C`}
                  {bajo && !excluido ? ' · ¿incompleto?' : ''}
                </Text>
              </Pressable>
              <Pressable onPress={() => alternarDiaExcluido(f)} hitSlop={8} style={[s.fila, { gap: 4 }]}>
                <Ionicons name={excluido ? 'eye-off-outline' : 'checkmark-circle-outline'} size={20} color={excluido ? colores.textoSuave : colores.carbos} />
                <Text style={s.suave}>{excluido ? 'Incompleto' : 'Completo'}</Text>
              </Pressable>
            </View>
          );
        })}
      </Tarjeta>
    </ScrollView>
  );
}
