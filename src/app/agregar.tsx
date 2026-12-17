import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton, Campo, s, Tarjeta } from '../components/ui';
import { ALIMENTOS_BASE, macrosDe, normalizar } from '../lib/alimentos';
import { sumar } from '../lib/calculos';
import { hoy, horaTexto } from '../lib/fechas';
import { calcularResumen, totalDelDia } from '../lib/resumen';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import type { Alimento, Entrada } from '../lib/types';

type Pestana = 'buscar' | 'rapido' | 'biblioteca';
type EnPlato = Omit<Entrada, 'id' | 'fecha' | 'hora'> & { clave: string };

const numero = (t: string) => {
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

export default function Agregar() {
  const params = useLocalSearchParams<{ fecha?: string; hora?: string }>();
  const { datos, agregarEntrada, guardarAlimento } = useDatos();
  const abajo = useSafeAreaInsets().bottom;
  const fecha = params.fecha ?? hoy();
  const [hora, setHora] = useState(params.hora ? Number(params.hora) : new Date().getHours());
  const [pestana, setPestana] = useState<Pestana>('buscar');
  const [plato, setPlato] = useState<EnPlato[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [elegido, setElegido] = useState<Alimento | null>(null);
  const [gramos, setGramos] = useState('');

  // Agregar rápido
  const [rapido, setRapido] = useState({ nombre: '', kcal: '', proteina: '', grasa: '', carbos: '' });
  // Nuevo alimento propio (valores por porción)
  const [nuevo, setNuevo] = useState({ nombre: '', porcion: '', gramos: '', kcal: '', proteina: '', grasa: '', carbos: '' });

  const { meta } = calcularResumen(datos);
  const consumido = totalDelDia(datos, fecha).kcal + sumar(plato.map(p => ({ ...p, id: '', fecha, hora }))).kcal;

  const todos = useMemo(() => [...datos.misAlimentos, ...ALIMENTOS_BASE], [datos.misAlimentos]);
  const recientes = useMemo(() => {
    const nombres = [...datos.entradas].reverse().map(e => e.nombre);
    return todos.filter(a => nombres.includes(a.nombre)).slice(0, 8);
  }, [datos.entradas, todos]);
  const resultados = busqueda.trim() ? todos.filter(a => normalizar(a.nombre).includes(normalizar(busqueda))) : recientes.length ? recientes : todos;

  const alPlato = (p: Omit<EnPlato, 'clave'>) => setPlato(x => [...x, { ...p, clave: `${Date.now()}${x.length}` }]);

  const agregarElegido = () => {
    if (!elegido) return;
    const g = numero(gramos) || elegido.porcion.gramos;
    alPlato({ nombre: elegido.nombre, gramos: g, ...macrosDe(elegido, g) });
    setElegido(null);
    setGramos('');
  };

  const registrar = () => {
    plato.forEach(({ clave: _clave, ...p }) => agregarEntrada({ ...p, fecha, hora }));
    router.back();
  };

  const cambiarHora = (d: number) => setHora(h => (h + d + 24) % 24);

  return (
    <KeyboardAvoidingView style={s.pantalla} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[s.fila, { padding: 16, paddingTop: 20 }]}>
        <Pressable onPress={() => router.back()} style={{ backgroundColor: colores.tarjetaAlta, borderRadius: 20, padding: 8 }}>
          <Ionicons name="close" size={20} color={colores.texto} />
        </Pressable>
        <View style={[s.fila, { backgroundColor: colores.tarjetaAlta, borderRadius: 20, paddingHorizontal: 8, paddingVertical: 6 }]}>
          <Pressable onPress={() => cambiarHora(-1)} hitSlop={6}><Ionicons name="remove" size={16} color={colores.texto} /></Pressable>
          <Text style={[s.texto, { minWidth: 64, textAlign: 'center' }]}>{horaTexto(hora)}</Text>
          <Pressable onPress={() => cambiarHora(1)} hitSlop={6}><Ionicons name="add" size={16} color={colores.texto} /></Pressable>
        </View>
        <View style={{ backgroundColor: colores.tarjetaAlta, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8 }}>
          <Text style={s.texto}>{Math.round(consumido)} / {meta.kcal}</Text>
        </View>
      </View>

      <View style={[s.fila, { paddingHorizontal: 16, gap: 18, borderBottomWidth: 1, borderBottomColor: colores.borde }]}>
        {([
          ['buscar', 'search', 'Buscar'],
          ['rapido', 'flash-outline', 'Rápido'],
          ['biblioteca', 'library-outline', 'Biblioteca'],
        ] as const).map(([clave, icono, texto]) => (
          <Pressable key={clave} onPress={() => setPestana(clave)} style={[s.fila, { gap: 4, paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: pestana === clave ? colores.principal : 'transparent' }]}>
            <Ionicons name={icono} size={15} color={colores.texto} />
            <Text style={s.texto}>{texto}</Text>
          </Pressable>
        ))}
      </View>

      <View style={{ flex: 1 }}>
        {pestana === 'buscar' ? (
          elegido ? (
            <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
              <Text style={s.tituloSeccion}>{elegido.nombre}</Text>
              <Text style={s.suave}>1 {elegido.porcion.nombre} = {elegido.porcion.gramos} g</Text>
              <Campo etiqueta="Cantidad" unidad="g" keyboardType="decimal-pad" placeholder={String(elegido.porcion.gramos)} value={gramos} onChangeText={setGramos} autoFocus />
              {(() => {
                const m = macrosDe(elegido, numero(gramos) || elegido.porcion.gramos);
                return <Text style={s.texto}>{m.kcal} kcal · {m.proteina} P · {m.grasa} G · {m.carbos} C</Text>;
              })()}
              <Boton texto="Agregar al plato" alPresionar={agregarElegido} />
              <Boton texto="Volver" secundario alPresionar={() => setElegido(null)} />
            </ScrollView>
          ) : (
            <View style={{ flex: 1 }}>
              <TextInput
                placeholder="Buscar un alimento"
                placeholderTextColor={colores.textoSuave}
                value={busqueda}
                onChangeText={setBusqueda}
                style={{ margin: 16, backgroundColor: colores.tarjetaAlta, color: colores.texto, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10, fontSize: 16 }}
              />
              {!busqueda.trim() && recientes.length ? <Text style={[s.suave, { marginLeft: 16 }]}>Recientes</Text> : null}
              <FlatList
                data={resultados}
                keyExtractor={a => a.id}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => {
                  const m = macrosDe(item, item.porcion.gramos);
                  return (
                    <Pressable onPress={() => setElegido(item)} style={[s.fila, { paddingHorizontal: 16, paddingVertical: 10 }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={s.texto}>{item.nombre}</Text>
                        <Text style={s.suave}>{m.kcal} kcal · {m.proteina} P · {m.grasa} G · {m.carbos} C · 1 {item.porcion.nombre}</Text>
                      </View>
                      <Ionicons name="add-circle-outline" size={22} color={colores.textoSuave} />
                    </Pressable>
                  );
                }}
              />
            </View>
          )
        ) : null}

        {pestana === 'rapido' ? (
          <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
            <Campo etiqueta="Energía" unidad="kcal" keyboardType="decimal-pad" value={rapido.kcal} onChangeText={t => setRapido({ ...rapido, kcal: t })} />
            <View style={[s.fila, { gap: 8 }]}>
              <Campo etiqueta="Proteína" unidad="g" keyboardType="decimal-pad" value={rapido.proteina} onChangeText={t => setRapido({ ...rapido, proteina: t })} />
              <Campo etiqueta="Grasa" unidad="g" keyboardType="decimal-pad" value={rapido.grasa} onChangeText={t => setRapido({ ...rapido, grasa: t })} />
              <Campo etiqueta="Carbos" unidad="g" keyboardType="decimal-pad" value={rapido.carbos} onChangeText={t => setRapido({ ...rapido, carbos: t })} />
            </View>
            <Campo etiqueta="Nombre" placeholder="Agregado rápido" value={rapido.nombre} onChangeText={t => setRapido({ ...rapido, nombre: t })} />
            <Text style={s.suave}>Si dejás la energía vacía, se calcula con los macros.</Text>
            <Boton
              texto="Agregar al plato"
              alPresionar={() => {
                const p = numero(rapido.proteina), g = numero(rapido.grasa), c = numero(rapido.carbos);
                const kcal = numero(rapido.kcal) || Math.round(p * 4 + g * 9 + c * 4);
                if (!kcal) return;
                alPlato({ nombre: rapido.nombre.trim() || 'Agregado rápido', gramos: null, kcal, proteina: p, grasa: g, carbos: c });
                setRapido({ nombre: '', kcal: '', proteina: '', grasa: '', carbos: '' });
              }}
            />
          </ScrollView>
        ) : null}

        {pestana === 'biblioteca' ? (
          <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
            <Text style={s.tituloSeccion}>Mis alimentos</Text>
            {datos.misAlimentos.length === 0 ? <Text style={s.suave}>Todavía no hay alimentos propios.</Text> : null}
            {datos.misAlimentos.map(a => (
              <Pressable key={a.id} onPress={() => { setElegido(a); setPestana('buscar'); }}>
                <Tarjeta>
                  <Text style={s.texto}>{a.nombre}</Text>
                  <Text style={s.suave}>1 {a.porcion.nombre} ({a.porcion.gramos} g)</Text>
                </Tarjeta>
              </Pressable>
            ))}
            <Text style={s.tituloSeccion}>Crear alimento</Text>
            <Campo etiqueta="Nombre" value={nuevo.nombre} onChangeText={t => setNuevo({ ...nuevo, nombre: t })} />
            <View style={[s.fila, { gap: 8 }]}>
              <Campo etiqueta="Porción" placeholder="unidad" value={nuevo.porcion} onChangeText={t => setNuevo({ ...nuevo, porcion: t })} />
              <Campo etiqueta="Peso" unidad="g" keyboardType="decimal-pad" value={nuevo.gramos} onChangeText={t => setNuevo({ ...nuevo, gramos: t })} />
            </View>
            <Text style={s.suave}>Valores por porción, como vienen en la etiqueta:</Text>
            <View style={[s.fila, { gap: 8 }]}>
              <Campo etiqueta="kcal" keyboardType="decimal-pad" value={nuevo.kcal} onChangeText={t => setNuevo({ ...nuevo, kcal: t })} />
              <Campo etiqueta="P" unidad="g" keyboardType="decimal-pad" value={nuevo.proteina} onChangeText={t => setNuevo({ ...nuevo, proteina: t })} />
              <Campo etiqueta="G" unidad="g" keyboardType="decimal-pad" value={nuevo.grasa} onChangeText={t => setNuevo({ ...nuevo, grasa: t })} />
              <Campo etiqueta="C" unidad="g" keyboardType="decimal-pad" value={nuevo.carbos} onChangeText={t => setNuevo({ ...nuevo, carbos: t })} />
            </View>
            <Boton
              texto="Guardar alimento"
              deshabilitado={!nuevo.nombre.trim() || !numero(nuevo.gramos)}
              alPresionar={() => {
                const g = numero(nuevo.gramos);
                const f = 100 / g;
                guardarAlimento({
                  nombre: nuevo.nombre.trim(),
                  kcal: numero(nuevo.kcal) * f,
                  proteina: numero(nuevo.proteina) * f,
                  grasa: numero(nuevo.grasa) * f,
                  carbos: numero(nuevo.carbos) * f,
                  porcion: { nombre: nuevo.porcion.trim() || 'porción', gramos: g },
                });
                setNuevo({ nombre: '', porcion: '', gramos: '', kcal: '', proteina: '', grasa: '', carbos: '' });
              }}
            />
          </ScrollView>
        ) : null}
      </View>

      <View style={{ padding: 16, paddingBottom: abajo + 12, borderTopWidth: 1, borderTopColor: colores.borde, gap: 8 }}>
        <Text style={s.tituloSeccion}>Tu plato</Text>
        {plato.length === 0 ? (
          <Text style={s.suave}>Tu plato está vacío. Agregá alimentos con Buscar, Rápido o Biblioteca.</Text>
        ) : (
          plato.map(p => (
            <View key={p.clave} style={s.fila}>
              <Text style={[s.texto, { flex: 1 }]} numberOfLines={1}>{p.nombre}</Text>
              <Text style={s.suave}>{Math.round(p.kcal)} kcal</Text>
              <Pressable onPress={() => setPlato(x => x.filter(y => y.clave !== p.clave))} hitSlop={6}>
                <Ionicons name="close-circle" size={18} color={colores.textoSuave} />
              </Pressable>
            </View>
          ))
        )}
        <Boton texto="Registrar alimentos" deshabilitado={plato.length === 0} alPresionar={registrar} />
      </View>
    </KeyboardAvoidingView>
  );
}
