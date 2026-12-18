import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton, Campo, Interruptor, Pastilla, s, Tarjeta } from '../components/ui';
import { BotonVoz } from '../components/voz';
import { BEBIDAS, bebida } from '../lib/ayuno';
import { ALIMENTOS_BASE, macrosDe, normalizar } from '../lib/alimentos';
import { sumar } from '../lib/calculos';
import { hoy, horaTexto } from '../lib/fechas';
import { estimarComida, iaDisponible, importarReceta, leerEtiqueta, type Estimacion } from '../lib/ia';
import { compartirComida, miPerfil, nubeDisponible } from '../lib/nube';
import { nuevoId } from '../lib/fechas';
import { metaDelDia } from '../lib/metaEntreno';
import { calcularResumen, totalDelDia } from '../lib/resumen';
import { salud } from '../lib/salud';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import type { Alimento, Entrada } from '../lib/types';

type Pestana = 'buscar' | 'rapido' | 'ia' | 'biblioteca';
type EnPlato = Omit<Entrada, 'id' | 'fecha' | 'hora'> & { clave: string };

/** Lo que más se olvida anotar: aceite, mantequilla y salsas (porción típica). */
const EXTRAS = [
  { nombre: 'Aceite (1 cda)', gramos: 14, kcal: 124, proteina: 0, grasa: 14, carbos: 0 },
  { nombre: 'Mantequilla (1 cdita)', gramos: 5, kcal: 36, proteina: 0, grasa: 4.1, carbos: 0 },
  { nombre: 'Natilla (1 cda)', gramos: 15, kcal: 30, proteina: 0.4, grasa: 2.8, carbos: 0.7 },
  { nombre: 'Salsa Lizano (1 cda)', gramos: 15, kcal: 13, proteina: 0.2, grasa: 0, carbos: 3 },
  { nombre: 'Mayonesa (1 cda)', gramos: 14, kcal: 94, proteina: 0.1, grasa: 10, carbos: 0.1 },
  { nombre: 'Aderezo (1 cda)', gramos: 15, kcal: 60, proteina: 0.1, grasa: 6, carbos: 1.5 },
  { nombre: 'Azúcar (1 cdita)', gramos: 4, kcal: 16, proteina: 0, grasa: 0, carbos: 4 },
];

const numero = (t: string) => {
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

export default function Agregar() {
  const params = useLocalSearchParams<{ fecha?: string; hora?: string; alimentoId?: string }>();
  const { datos, agregarEntrada, guardarAlimento, actualizar } = useDatos();
  const abajo = useSafeAreaInsets().bottom;
  const fecha = params.fecha ?? hoy();
  const [hora, setHora] = useState(params.hora ? Number(params.hora) : new Date().getHours());
  const [pestana, setPestana] = useState<Pestana>('buscar');
  const [plato, setPlato] = useState<EnPlato[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [elegido, setElegido] = useState<Alimento | null>(null);
  const [gramos, setGramos] = useState('');

  // IA: foto o descripción
  const [textoIa, setTextoIa] = useState('');
  const [pensando, setPensando] = useState(false);
  const [estimacion, setEstimacion] = useState<Estimacion | null>(null);
  // Receta: lo que está en el plato se guarda como un alimento con ingredientes
  const [receta, setReceta] = useState({ nombre: '', porciones: '1' });
  const [urlReceta, setUrlReceta] = useState('');
  const [leyendo, setLeyendo] = useState<'' | 'etiqueta' | 'receta'>('');
  // Mandar la misma comida a la pareja, con su porción ajustada a su meta
  const [paraPareja, setParaPareja] = useState(false);

  // Agregar rápido
  const [rapido, setRapido] = useState({ nombre: '', kcal: '', proteina: '', grasa: '', carbos: '' });
  // Nuevo alimento propio (valores por porción)
  const [nuevo, setNuevo] = useState({ nombre: '', porcion: '', gramos: '', kcal: '', proteina: '', grasa: '', carbos: '' });

  const { meta } = metaDelDia(datos, fecha);
  const consumido = totalDelDia(datos, fecha).kcal + sumar(plato.map(p => ({ ...p, id: '', fecha, hora }))).kcal;

  const todos = useMemo(() => [...datos.misAlimentos, ...ALIMENTOS_BASE], [datos.misAlimentos]);
  const recientes = useMemo(() => {
    const nombres = [...datos.entradas].reverse().map(e => e.nombre);
    return todos.filter(a => nombres.includes(a.nombre)).slice(0, 8);
  }, [datos.entradas, todos]);
  const resultados = busqueda.trim() ? todos.filter(a => normalizar(a.nombre).includes(normalizar(busqueda))) : recientes.length ? recientes : todos;

  // Al volver del escáner llega el id del producto encontrado
  useEffect(() => {
    const a = params.alimentoId ? datos.misAlimentos.find(x => x.id === params.alimentoId) : undefined;
    if (a) {
      setPestana('buscar');
      setElegido(a);
    }
  }, [params.alimentoId, datos.misAlimentos]);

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
    if (paraPareja && nubeDisponible()) {
      const alimentos = plato.map(({ clave: _c, ...p }) => ({ nombre: p.nombre, gramos: p.gramos, kcal: p.kcal, proteina: p.proteina, grasa: p.grasa, carbos: p.carbos }));
      miPerfil()
        .then(yo => {
          if (!yo?.pareja_id) throw new Error('Todavía no estás unido con tu pareja (Más › Cuenta y pareja).');
          return compartirComida({ id: nuevoId(), de: yo.id, para: yo.pareja_id, fecha, hora, alimentos, metaKcalDe: meta.kcal });
        })
        .catch(e => Alert.alert('No se mandó a tu pareja', e instanceof Error ? e.message : 'Sin conexión.'));
    }
    if (datos.ajustes.saludActiva && datos.ajustes.escribirComidas && salud.disponible()) {
      const t = sumar(plato.map(p => ({ ...p, id: '', fecha, hora })));
      const [a, m, d] = fecha.split('-').map(Number);
      salud.guardarComida(new Date(a, m - 1, d, hora), t.kcal, t.proteina, t.grasa, t.carbos).catch(() => {});
    }
    router.back();
  };

  const analizar = async (desdeFoto: 'camara' | 'galeria' | null) => {
    try {
      let imagen: string | undefined;
      let tipo: string | undefined;
      if (desdeFoto) {
        const opciones: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], base64: true, quality: 0.5 };
        if (desdeFoto === 'camara') {
          const permiso = await ImagePicker.requestCameraPermissionsAsync();
          if (!permiso.granted) return Alert.alert('Sin permiso', 'Activá la cámara para NutriDúo en Ajustes.');
        }
        const r = desdeFoto === 'camara' ? await ImagePicker.launchCameraAsync(opciones) : await ImagePicker.launchImageLibraryAsync(opciones);
        if (r.canceled || !r.assets[0]?.base64) return;
        imagen = r.assets[0].base64;
        tipo = r.assets[0].mimeType ?? 'image/jpeg';
      } else if (!textoIa.trim()) return;
      setPensando(true);
      setEstimacion(await estimarComida({ texto: textoIa.trim() || undefined, imagen, tipo }));
    } catch (e) {
      Alert.alert('No se pudo analizar', e instanceof Error ? e.message : 'Probá de nuevo.');
    } finally {
      setPensando(false);
    }
  };

  const guardarReceta = () => {
    const porciones = Math.max(1, numero(receta.porciones));
    const pesoTotal = plato.reduce((x, p) => x + (p.gramos ?? 0), 0);
    if (!receta.nombre.trim() || !pesoTotal) return;
    const t = sumar(plato.map(p => ({ ...p, id: '', fecha, hora })));
    const f = 100 / pesoTotal;
    guardarAlimento({
      nombre: receta.nombre.trim(),
      kcal: t.kcal * f,
      proteina: t.proteina * f,
      grasa: t.grasa * f,
      carbos: t.carbos * f,
      porcion: { nombre: 'porción', gramos: Math.round(pesoTotal / porciones) },
      ingredientes: plato.filter(p => p.gramos).map(p => ({ nombre: p.nombre, gramos: p.gramos as number })),
    });
    setReceta({ nombre: '', porciones: '1' });
    Alert.alert('Receta guardada', 'La encontrás en Biblioteca y en Buscar.');
  };

  const elegirFoto = async (desde: 'camara' | 'galeria') => {
    const opciones: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], base64: true, quality: 0.5 };
    if (desde === 'camara') {
      const permiso = await ImagePicker.requestCameraPermissionsAsync();
      if (!permiso.granted) {
        Alert.alert('Sin permiso', 'Activá la cámara para NutriDúo en Ajustes.');
        return null;
      }
    }
    const r = desde === 'camara' ? await ImagePicker.launchCameraAsync(opciones) : await ImagePicker.launchImageLibraryAsync(opciones);
    if (r.canceled || !r.assets[0]?.base64) return null;
    return { imagen: r.assets[0].base64, tipo: r.assets[0].mimeType ?? 'image/jpeg' };
  };

  /** Foto de la tabla nutricional: llena el formulario de alimento nuevo. */
  const desdeEtiqueta = async (desde: 'camara' | 'galeria') => {
    try {
      const foto = await elegirFoto(desde);
      if (!foto) return;
      setLeyendo('etiqueta');
      const e = await leerEtiqueta([foto]);
      const r = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
      setNuevo({ nombre: e.nombre, porcion: e.porcionNombre, gramos: r(e.porcionGramos), kcal: r(e.kcal), proteina: r(e.proteina), grasa: r(e.grasa), carbos: r(e.carbos) });
      if (e.nota) Alert.alert('Revisá los datos', e.nota);
    } catch (e) {
      Alert.alert('No se pudo leer la etiqueta', e instanceof Error ? e.message : 'Probá con otra foto.');
    } finally {
      setLeyendo('');
    }
  };

  /** Receta desde un enlace o una foto: los ingredientes van al plato. */
  const traerReceta = async (fuente: 'url' | 'camara' | 'galeria') => {
    try {
      let r;
      if (fuente === 'url') {
        if (!/^https?:\/\//.test(urlReceta.trim())) return Alert.alert('Enlace no válido', 'Pegá la dirección completa de la receta (https://…).');
        setLeyendo('receta');
        r = await importarReceta({ url: urlReceta.trim() });
      } else {
        const foto = await elegirFoto(fuente);
        if (!foto) return;
        setLeyendo('receta');
        r = await importarReceta(foto);
      }
      r.ingredientes.forEach(a => alPlato({ nombre: a.nombre, gramos: Math.round(a.gramos), kcal: Math.round(a.kcal), proteina: a.proteina, grasa: a.grasa, carbos: a.carbos }));
      setReceta({ nombre: r.nombre, porciones: String(r.porciones || 1) });
      setUrlReceta('');
      Alert.alert('Receta importada', `${r.ingredientes.length} ingredientes quedaron en el plato. Revisalos y tocá “Guardar receta”.${r.nota ? `\n\n${r.nota}` : ''}`);
    } catch (e) {
      Alert.alert('No se pudo importar', e instanceof Error ? e.message : 'Probá de nuevo.');
    } finally {
      setLeyendo('');
    }
  };

  const guardarFavorito = (p: Omit<EnPlato, 'clave'>) => {
    actualizar(d => ({
      ...d,
      favoritos: [{ id: nuevoId(), nombre: p.nombre, gramos: p.gramos, kcal: p.kcal, proteina: p.proteina, grasa: p.grasa, carbos: p.carbos }, ...d.favoritos.filter(f => f.nombre !== p.nombre)].slice(0, 40),
    }));
    Alert.alert('Guardado en favoritos', `${p.nombre} aparece arriba en Buscar, con la misma porción.`);
  };

  /** Cambia los gramos de un alimento que estimó la IA y escala sus macros. */
  const cambiarGramosIa = (i: number, texto: string) =>
    setEstimacion(e => {
      if (!e) return e;
      const g = numero(texto);
      return {
        ...e,
        alimentos: e.alimentos.map((a, j) => {
          if (j !== i || !g || !a.gramos) return a;
          const f = g / a.gramos;
          return { ...a, gramos: g, kcal: a.kcal * f, proteina: a.proteina * f, grasa: a.grasa * f, carbos: a.carbos * f };
        }),
      };
    });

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
          ['ia', 'sparkles-outline', 'IA'],
          ['biblioteca', 'library-outline', 'Biblioteca'],
        ] as const).map(([clave, icono, texto]) => (
          <Pressable key={clave} onPress={() => setPestana(clave)} style={[s.fila, { gap: 4, paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: pestana === clave ? colores.principal : 'transparent' }]}>
            <Ionicons name={icono} size={15} color={colores.texto} />
            <Text style={s.texto}>{texto}</Text>
          </Pressable>
        ))}
        <Pressable onPress={() => router.push({ pathname: '/escanear', params: { fecha, hora: String(hora) } })} style={[s.fila, { gap: 4, paddingVertical: 10 }]}>
          <Ionicons name="barcode-outline" size={15} color={colores.texto} />
          <Text style={s.texto}>Escanear</Text>
        </Pressable>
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
              {!busqueda.trim() && datos.favoritos.length ? (
                <View style={{ marginBottom: 6 }}>
                  <Text style={[s.suave, { marginLeft: 16 }]}>Favoritos (tocá para sumarlo con su porción)</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingTop: 6 }}>
                    {datos.favoritos.map(f => (
                      <Pressable
                        key={f.id}
                        onPress={() => alPlato({ nombre: f.nombre, gramos: f.gramos, kcal: f.kcal, proteina: f.proteina, grasa: f.grasa, carbos: f.carbos })}
                        onLongPress={() => actualizar(d => ({ ...d, favoritos: d.favoritos.filter(x => x.id !== f.id) }))}
                        style={{ backgroundColor: colores.tarjetaAlta, borderRadius: 12, padding: 10, maxWidth: 170 }}
                      >
                        <Text style={s.texto} numberOfLines={1}>★ {f.nombre}</Text>
                        <Text style={s.suave}>{Math.round(f.kcal)} kcal{f.gramos ? ` · ${f.gramos} g` : ''}</Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              ) : null}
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
            <Text style={s.tituloSeccion}>Bebidas con alcohol</Text>
            <Text style={s.suave}>Tocá una bebida para sumarla al plato con sus calorías (7 kcal por gramo de alcohol más el azúcar).</Text>
            <View style={[s.fila, { flexWrap: 'wrap' }]}>
              {BEBIDAS.map(b => {
                const x = bebida(b.ml, b.pct, b.carbos);
                return (
                  <Pastilla
                    key={b.nombre}
                    texto={`${b.nombre} · ${x.kcal} kcal`}
                    activa={false}
                    alPresionar={() => alPlato({ nombre: b.nombre, gramos: b.ml, kcal: x.kcal, proteina: 0, grasa: 0, carbos: x.carbos, alcoholG: x.alcoholG })}
                  />
                );
              })}
            </View>
            <Text style={s.tituloSeccion}>Agregar rápido</Text>
            <Text style={s.suave}>Podés anotar solo las calorías, sin macros. Si dejás la energía vacía, se calcula con los macros.</Text>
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

        {pestana === 'ia' ? (
          <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
            {!iaDisponible() ? (
              <Tarjeta>
                <Text style={s.texto}>La IA todavía no está configurada.</Text>
                <Text style={s.suave}>Hace falta publicar el servicio de IA y poner su dirección en la app (ver README).</Text>
              </Tarjeta>
            ) : null}
            <Text style={s.suave}>Tomale una foto al plato, describí lo que comiste o decilo con la voz. Si mandás foto, lo que escribas abajo sirve de nota para corregirla (ej.: “el arroz era integral, como 1 taza”).</Text>
            <BotonVoz alTerminar={t => setTextoIa(x => (x.trim() ? `${x.trim()} ${t}` : t))} />
            <View style={[s.fila, { gap: 8 }]}>
              <View style={{ flex: 1 }}><Boton texto="Tomar foto" alPresionar={() => analizar('camara')} deshabilitado={pensando || !iaDisponible()} /></View>
              <View style={{ flex: 1 }}><Boton texto="Elegir foto" secundario alPresionar={() => analizar('galeria')} deshabilitado={pensando || !iaDisponible()} /></View>
            </View>
            <Campo etiqueta="Descripción o nota para la foto" placeholder="Ej.: un casado con pollo y un fresco de cas" value={textoIa} onChangeText={setTextoIa} multiline />
            <Boton texto="Analizar descripción" alPresionar={() => analizar(null)} deshabilitado={pensando || !textoIa.trim() || !iaDisponible()} />
            {pensando ? <ActivityIndicator color={colores.principal} /> : null}
            {estimacion ? (
              <Tarjeta>
                {estimacion.alimentos.map((a, i) => (
                  <View key={i} style={[s.fila, { paddingVertical: 6, gap: 8 }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.texto}>{a.nombre}</Text>
                      <Text style={s.suave}>{Math.round(a.kcal)} kcal · {Math.round(a.proteina)} P · {Math.round(a.grasa)} G · {Math.round(a.carbos)} C</Text>
                    </View>
                    <TextInput
                      defaultValue={String(Math.round(a.gramos))}
                      onEndEditing={e => cambiarGramosIa(i, e.nativeEvent.text)}
                      keyboardType="decimal-pad"
                      selectTextOnFocus
                      style={{ width: 64, backgroundColor: colores.tarjetaAlta, color: colores.texto, borderRadius: 8, paddingVertical: 6, textAlign: 'center' }}
                    />
                    <Text style={s.suave}>g</Text>
                  </View>
                ))}
                {estimacion.nota ? <Text style={[s.suave, { marginTop: 6 }]}>{estimacion.nota}</Text> : null}
                <Text style={[s.suave, { marginTop: 8 }]}>¿Olvidaste el aceite o la salsa? Tocá para sumarlo:</Text>
                <View style={[s.fila, { flexWrap: 'wrap', marginVertical: 6 }]}>
                  {EXTRAS.map(x => (
                    <Pastilla
                      key={x.nombre}
                      texto={`+ ${x.nombre}`}
                      activa={estimacion.alimentos.some(a => a.nombre === x.nombre)}
                      alPresionar={() => setEstimacion(e => (e && !e.alimentos.some(a => a.nombre === x.nombre) ? { ...e, alimentos: [...e.alimentos, { ...x }] } : e))}
                    />
                  ))}
                </View>
                {estimacion.alimentos.length ? (
                  <Boton
                    texto="Agregar todo al plato"
                    alPresionar={() => {
                      estimacion.alimentos.forEach(a => alPlato({ nombre: a.nombre, gramos: Math.round(a.gramos), kcal: Math.round(a.kcal), proteina: a.proteina, grasa: a.grasa, carbos: a.carbos }));
                      setEstimacion(null);
                      setTextoIa('');
                    }}
                  />
                ) : null}
              </Tarjeta>
            ) : null}
          </ScrollView>
        ) : null}

        {pestana === 'biblioteca' ? (
          <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
            <Text style={s.tituloSeccion}>Mis alimentos</Text>
            {datos.misAlimentos.length === 0 ? <Text style={s.suave}>Todavía no hay alimentos propios.</Text> : null}
            {datos.misAlimentos.map(a => (
              <Pressable key={a.id} onPress={() => { setElegido(a); setPestana('buscar'); }}>
                <Tarjeta>
                  <Text style={s.texto}>{a.ingredientes ? '🍲 ' : ''}{a.nombre}</Text>
                  <Text style={s.suave}>1 {a.porcion.nombre} ({a.porcion.gramos} g){a.ingredientes ? ` · ${a.ingredientes.length} ingredientes` : ''}{a.codigo ? ' · escaneado' : ''}</Text>
                </Tarjeta>
              </Pressable>
            ))}
            <Text style={s.tituloSeccion}>Importar una receta</Text>
            <Text style={s.suave}>Pegá el enlace de una receta, o tomale foto a un libro o a una receta escrita a mano. Los ingredientes quedan en el plato.</Text>
            <Campo etiqueta="Enlace" placeholder="https://…" autoCapitalize="none" autoCorrect={false} keyboardType="url" value={urlReceta} onChangeText={setUrlReceta} />
            <View style={[s.fila, { gap: 8 }]}>
              <View style={{ flex: 1 }}><Boton texto="Desde enlace" alPresionar={() => traerReceta('url')} deshabilitado={!!leyendo || !urlReceta.trim() || !iaDisponible()} /></View>
              <View style={{ flex: 1 }}><Boton texto="Foto" secundario alPresionar={() => traerReceta('camara')} deshabilitado={!!leyendo || !iaDisponible()} /></View>
              <View style={{ flex: 1 }}><Boton texto="Galería" secundario alPresionar={() => traerReceta('galeria')} deshabilitado={!!leyendo || !iaDisponible()} /></View>
            </View>
            {leyendo === 'receta' ? <ActivityIndicator color={colores.principal} /> : null}
            <Text style={s.tituloSeccion}>Guardar el plato como receta</Text>
            <Text style={s.suave}>Agregá los ingredientes al plato (con gramos) y guardalos juntos como una receta.</Text>
            <View style={[s.fila, { gap: 8 }]}>
              <View style={{ flex: 2 }}><Campo etiqueta="Nombre de la receta" value={receta.nombre} onChangeText={t => setReceta({ ...receta, nombre: t })} /></View>
              <View style={{ flex: 1 }}><Campo etiqueta="Porciones" keyboardType="number-pad" value={receta.porciones} onChangeText={t => setReceta({ ...receta, porciones: t })} /></View>
            </View>
            <Boton texto="Guardar receta" secundario deshabilitado={!receta.nombre.trim() || !plato.some(p => p.gramos)} alPresionar={guardarReceta} />
            <Text style={s.tituloSeccion}>Crear alimento</Text>
            <Text style={s.suave}>Tomale foto a la tabla nutricional y se llena sola.{datos.ajustes.compartir.alimentos ? ' Se comparte con tu pareja.' : ''}</Text>
            <View style={[s.fila, { gap: 8 }]}>
              <View style={{ flex: 1 }}><Boton texto="Foto de etiqueta" alPresionar={() => desdeEtiqueta('camara')} deshabilitado={!!leyendo || !iaDisponible()} /></View>
              <View style={{ flex: 1 }}><Boton texto="Desde galería" secundario alPresionar={() => desdeEtiqueta('galeria')} deshabilitado={!!leyendo || !iaDisponible()} /></View>
            </View>
            {leyendo === 'etiqueta' ? <ActivityIndicator color={colores.principal} /> : null}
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
              <Pressable onPress={() => guardarFavorito(p)} hitSlop={6} accessibilityLabel="Guardar en favoritos">
                <Ionicons name="star-outline" size={18} color={colores.textoSuave} />
              </Pressable>
              <Pressable onPress={() => setPlato(x => x.filter(y => y.clave !== p.clave))} hitSlop={6}>
                <Ionicons name="close-circle" size={18} color={colores.textoSuave} />
              </Pressable>
            </View>
          ))
        )}
        {plato.length && datos.ajustes.parejaUnida ? (
          <View style={[s.fila, { justifyContent: 'space-between' }]}>
            <View style={{ flex: 1 }}>
              <Text style={s.texto}>También para mi pareja</Text>
              <Text style={s.suave}>Le llega con la porción ajustada a su meta, y decide si la agrega.</Text>
            </View>
            <Interruptor value={paraPareja} onValueChange={setParaPareja} />
          </View>
        ) : null}
        <Boton texto="Registrar alimentos" deshabilitado={plato.length === 0} alPresionar={registrar} />
      </View>
    </KeyboardAvoidingView>
  );
}
