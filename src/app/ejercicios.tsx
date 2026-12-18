import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { Boton, Campo, Pastilla, s, Tarjeta } from '../components/ui';
import { normalizar } from '../lib/alimentos';
import { EJERCICIOS_BASE, EQUIPOS, GRUPOS, historialEjercicio, ultimaVez } from '../lib/ejercicios';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import type { Ejercicio, Equipo, GrupoMuscular } from '../lib/types';
import { peso, pesoEntero } from '../lib/unidades';

/**
 * Biblioteca de ejercicios. Con ?para=sesion agrega el elegido al entrenamiento en curso;
 * con ?para=rutina&id=… lo agrega a esa rutina; sin parámetros abre su historial.
 */
export default function Ejercicios() {
  const { para, id } = useLocalSearchParams<{ para?: 'sesion' | 'rutina'; id?: string }>();
  const { datos, cambiarSesionActiva, guardarRutina, guardarEjercicio } = useDatos();
  const [busqueda, setBusqueda] = useState('');
  const [grupo, setGrupo] = useState<GrupoMuscular | null>(null);
  const [creando, setCreando] = useState(false);
  const [nuevo, setNuevo] = useState<{ nombre: string; grupo: GrupoMuscular; equipo: Equipo }>({ nombre: '', grupo: 'pecho', equipo: 'mancuernas' });

  const todos = useMemo(() => [...datos.misEjercicios, ...EJERCICIOS_BASE], [datos.misEjercicios]);
  const usados = useMemo(() => new Set(datos.sesiones.flatMap(x => x.ejercicios.map(e => e.ejercicioId))), [datos.sesiones]);
  const lista = todos
    .filter(e => (!grupo || e.grupo === grupo) && (!busqueda.trim() || normalizar(e.nombre).includes(normalizar(busqueda))))
    .sort((a, b) => Number(usados.has(b.id)) - Number(usados.has(a.id)));

  const elegir = (e: Ejercicio) => {
    if (para === 'sesion') {
      const previo = ultimaVez(e.id, datos.sesiones)?.series ?? [];
      const series = (previo.length ? previo : [{ kg: 0, reps: 10, hecha: false }, { kg: 0, reps: 10, hecha: false }, { kg: 0, reps: 10, hecha: false }]).map(x => ({ kg: x.kg, reps: x.reps, hecha: false }));
      cambiarSesionActiva(ses => ({ ...ses, ejercicios: [...ses.ejercicios, { ejercicioId: e.id, descansoSeg: 90, series }] }));
      router.back();
    } else if (para === 'rutina' && id) {
      const r = datos.rutinas.find(x => x.id === id);
      if (r) guardarRutina({ ...r, ejercicios: [...r.ejercicios, { ejercicioId: e.id, series: 3, repsMin: 8, repsMax: 12, descansoSeg: 90 }] });
      router.back();
    } else {
      router.push({ pathname: '/ejercicio-detalle', params: { id: e.id } });
    }
  };

  const crear = () => {
    if (!nuevo.nombre.trim()) return;
    const e = guardarEjercicio({ ...nuevo, nombre: nuevo.nombre.trim() });
    setCreando(false);
    setNuevo({ ...nuevo, nombre: '' });
    elegir(e);
  };

  return (
    <View style={s.pantalla}>
      <View style={{ padding: 16, gap: 10, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
        <View style={[s.campo, { gap: 8 }]}>
          <Ionicons name="search" size={18} color={colores.textoSuave} />
          <TextInput value={busqueda} onChangeText={setBusqueda} placeholder="Buscar ejercicio" placeholderTextColor={colores.textoSuave} style={s.campoTexto} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Pastilla texto="Todos" activa={!grupo} alPresionar={() => setGrupo(null)} />
          {(Object.keys(GRUPOS) as GrupoMuscular[]).map(g => (
            <Pastilla key={g} texto={GRUPOS[g]} activa={grupo === g} alPresionar={() => setGrupo(g)} />
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={lista}
        keyExtractor={e => e.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120, gap: 8, width: '100%', maxWidth: 760, alignSelf: 'center' }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          creando ? (
            <Tarjeta estilo={{ gap: 10, marginBottom: 8 }}>
              <Campo etiqueta="Nombre del ejercicio" value={nuevo.nombre} onChangeText={nombre => setNuevo({ ...nuevo, nombre })} placeholder="Ej.: Press en máquina Smith" />
              <Text style={s.etiqueta}>Grupo muscular</Text>
              <View style={[s.fila, { flexWrap: 'wrap' }]}>
                {(Object.keys(GRUPOS) as GrupoMuscular[]).map(g => (
                  <Pastilla key={g} texto={GRUPOS[g]} activa={nuevo.grupo === g} alPresionar={() => setNuevo({ ...nuevo, grupo: g })} />
                ))}
              </View>
              <Text style={s.etiqueta}>Equipo</Text>
              <View style={[s.fila, { flexWrap: 'wrap' }]}>
                {(Object.keys(EQUIPOS) as Equipo[]).map(q => (
                  <Pastilla key={q} texto={EQUIPOS[q]} activa={nuevo.equipo === q} alPresionar={() => setNuevo({ ...nuevo, equipo: q })} />
                ))}
              </View>
              <Boton texto="Guardar ejercicio" alPresionar={crear} deshabilitado={!nuevo.nombre.trim()} />
            </Tarjeta>
          ) : (
            <Pressable onPress={() => setCreando(true)} style={{ paddingVertical: 6, marginBottom: 4 }}>
              <Text style={s.accion}>+ Crear ejercicio propio</Text>
            </Pressable>
          )
        }
        renderItem={({ item }) => {
          const hist = usados.has(item.id) ? historialEjercicio(item.id, datos.sesiones) : [];
          const mejor = hist.length ? Math.max(...hist.map(h => h.unoRM)) : 0;
          return (
            <Pressable onPress={() => elegir(item)}>
              <Tarjeta estilo={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={[s.texto, { fontWeight: '600' }]}>{item.nombre}</Text>
                  <Text style={s.suave}>
                    {GRUPOS[item.grupo]} · {EQUIPOS[item.equipo]}
                    {hist.length ? ` · ${hist.length} ${hist.length === 1 ? 'sesión' : 'sesiones'}` : ''}
                    {mejor ? ` · 1RM est. ${peso(mejor, { dec: 0 })}` : ''}
                  </Text>
                </View>
                <Ionicons name={para ? 'add-circle-outline' : 'chevron-forward'} size={para ? 24 : 16} color={para ? colores.carbos : colores.textoSuave} />
              </Tarjeta>
            </Pressable>
          );
        }}
      />
    </View>
  );
}
