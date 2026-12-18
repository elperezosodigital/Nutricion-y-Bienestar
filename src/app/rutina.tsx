import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { Boton, s, Tarjeta } from '../components/ui';
import { buscarEjercicio } from '../lib/ejercicios';
import { planificador } from '../lib/planificar';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import type { EjercicioRutina, Rutina } from '../lib/types';

const DESCANSOS = [30, 60, 90, 120, 180];

function Contador({ etiqueta, valor, alCambiar, min = 0, paso = 1, formato }: { etiqueta: string; valor: number; alCambiar: (n: number) => void; min?: number; paso?: number; formato?: (n: number) => string }) {
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <Text style={s.suave}>{etiqueta}</Text>
      <View style={[s.fila, { backgroundColor: colores.tarjetaAlta, borderRadius: 8 }]}>
        <Pressable onPress={() => alCambiar(Math.max(min, valor - paso))} hitSlop={6} style={{ paddingHorizontal: 10, paddingVertical: 6 }}>
          <Text style={[s.texto, { fontSize: 18 }]}>−</Text>
        </Pressable>
        <Text style={[s.texto, { minWidth: 30, textAlign: 'center', fontWeight: '600' }]}>{formato ? formato(valor) : valor}</Text>
        <Pressable onPress={() => alCambiar(valor + paso)} hitSlop={6} style={{ paddingHorizontal: 10, paddingVertical: 6 }}>
          <Text style={[s.texto, { fontSize: 18 }]}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function EditarRutina() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { datos, guardarRutina, borrarRutina, empezarSesion } = useDatos();
  const r = datos.rutinas.find(x => x.id === id);
  if (!r) return <View style={s.pantalla} />;

  const cambiar = (c: Partial<Rutina>) => guardarRutina({ ...r, ...c });
  const cambiarEj = (i: number, c: Partial<EjercicioRutina>) => cambiar({ ejercicios: r.ejercicios.map((x, j) => (j === i ? { ...x, ...c } : x)) });
  const mover = (i: number, paso: number) => {
    const j = i + paso;
    if (j < 0 || j >= r.ejercicios.length) return;
    const lista = [...r.ejercicios];
    [lista[i], lista[j]] = [lista[j], lista[i]];
    cambiar({ ejercicios: lista });
  };

  const borrar = () =>
    Alert.alert('Borrar rutina', `¿Borrar “${r.nombre}”? El historial de entrenamientos se conserva.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: () => {
          router.back();
          borrarRutina(r.id);
        },
      },
    ]);

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido} keyboardShouldPersistTaps="handled">
      <TextInput
        value={r.nombre}
        onChangeText={nombre => cambiar({ nombre })}
        placeholder="Nombre de la rutina"
        placeholderTextColor={colores.textoSuave}
        style={{ color: colores.texto, fontSize: 24, fontWeight: '800' }}
      />

      {r.ejercicios.map((x, i) => (
        <Tarjeta key={`${x.ejercicioId}-${i}`} estilo={{ gap: 10 }}>
          <View style={[s.fila, { justifyContent: 'space-between' }]}>
            <Text style={[s.texto, { fontWeight: '700', flex: 1, color: colores.proteina }]}>{buscarEjercicio(x.ejercicioId, datos.misEjercicios).nombre}</Text>
            <Pressable onPress={() => mover(i, -1)} hitSlop={6}>
              <Ionicons name="arrow-up" size={18} color={colores.textoSuave} />
            </Pressable>
            <Pressable onPress={() => mover(i, 1)} hitSlop={6}>
              <Ionicons name="arrow-down" size={18} color={colores.textoSuave} />
            </Pressable>
            <Pressable onPress={() => cambiar({ ejercicios: r.ejercicios.filter((_, j) => j !== i) })} hitSlop={6}>
              <Ionicons name="trash-outline" size={18} color={colores.proteina} />
            </Pressable>
          </View>
          <View style={[s.fila, { justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 8 }]}>
            <Contador etiqueta="Series" valor={x.series} min={1} alCambiar={n => cambiarEj(i, { series: n })} />
            <Contador etiqueta="Reps mín." valor={x.repsMin} min={1} alCambiar={n => cambiarEj(i, { repsMin: n, repsMax: Math.max(n, x.repsMax) })} />
            <Contador etiqueta="Reps máx." valor={x.repsMax} min={1} alCambiar={n => cambiarEj(i, { repsMax: n, repsMin: Math.min(n, x.repsMin) })} />
          </View>
          <View style={[s.fila, { flexWrap: 'wrap' }]}>
            <Text style={s.suave}>Descanso:</Text>
            {DESCANSOS.map(d => (
              <Pressable key={d} onPress={() => cambiarEj(i, { descansoSeg: d })} style={[s.pastilla, x.descansoSeg === d && s.pastillaActiva, { paddingVertical: 5 }]}>
                <Text style={[s.pastillaTexto, x.descansoSeg === d && { color: colores.principalTexto }]}>{d < 60 ? `${d} s` : `${d / 60} min`}</Text>
              </Pressable>
            ))}
          </View>
        </Tarjeta>
      ))}

      <Boton texto="+ Agregar ejercicio" secundario alPresionar={() => router.push({ pathname: '/ejercicios', params: { para: 'rutina', id: r.id } })} />
      {r.ejercicios.length && !datos.sesionActiva ? (
        <Boton
          texto="Empezar esta rutina"
          alPresionar={() => {
            empezarSesion(r, planificador(datos));
            router.replace('/entrenar');
          }}
        />
      ) : null}
      <Pressable onPress={borrar} style={{ alignItems: 'center', padding: 12 }}>
        <Text style={{ color: colores.proteina }}>Borrar rutina</Text>
      </Pressable>
    </ScrollView>
  );
}
