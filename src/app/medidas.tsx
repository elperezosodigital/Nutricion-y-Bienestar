import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { useMemo, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { MiniLinea } from '../components/graficas';
import { Boton, Campo, Pastilla, s, Tarjeta, TituloSeccion } from '../components/ui';
import { fechaCorta, fechaLarga, hoy, sumarDias } from '../lib/fechas';
import { borrarFotoProgreso, guardarFotoProgreso } from '../lib/fotos';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import type { Medida } from '../lib/types';

const PARTES = [
  ['cintura', 'Cintura'],
  ['cadera', 'Cadera'],
  ['pecho', 'Pecho'],
  ['brazo', 'Brazo'],
  ['muslo', 'Muslo'],
  ['cuello', 'Cuello'],
] as const;
type Parte = (typeof PARTES)[number][0];

const numero = (t: string) => {
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

export default function Medidas() {
  const { datos, guardarMedida, borrarMedida } = useDatos();
  const ancho = useWindowDimensions().width - 64;
  const [fecha, setFecha] = useState(hoy());
  const actual = datos.medidas.find(m => m.fecha === fecha);
  const [valores, setValores] = useState<Record<Parte, string>>(() => vacios(actual));
  const [grafica, setGrafica] = useState<Parte>('cintura');

  function vacios(m?: Medida) {
    return Object.fromEntries(PARTES.map(([k]) => [k, m?.[k] != null ? String(m[k]) : ''])) as Record<Parte, string>;
  }

  const cambiarFecha = (d: number) => {
    const f = sumarDias(fecha, d);
    if (f > hoy()) return;
    setFecha(f);
    setValores(vacios(datos.medidas.find(m => m.fecha === f)));
  };

  const guardar = (extra?: Partial<Medida>) => {
    const m: Medida = { fecha, fotos: actual?.fotos ?? [], ...extra };
    PARTES.forEach(([k]) => {
      const v = numero(valores[k]);
      if (v !== undefined) m[k] = v;
    });
    guardarMedida(m);
  };

  const agregarFoto = async (camara: boolean) => {
    if (camara) {
      const p = await ImagePicker.requestCameraPermissionsAsync();
      if (!p.granted) return Alert.alert('Sin permiso', 'Activá la cámara para NutriDúo en Ajustes.');
    }
    const opciones: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
    const r = camara ? await ImagePicker.launchCameraAsync(opciones) : await ImagePicker.launchImageLibraryAsync(opciones);
    if (r.canceled || !r.assets[0]) return;
    const uri = await guardarFotoProgreso(r.assets[0].uri, fecha);
    guardar({ fotos: [...(actual?.fotos ?? []), uri] });
  };

  const quitarFoto = (uri: string) =>
    Alert.alert('Quitar foto', '¿Quitar esta foto de progreso?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Quitar',
        style: 'destructive',
        onPress: () => {
          borrarFotoProgreso(uri);
          guardar({ fotos: (actual?.fotos ?? []).filter(f => f !== uri) });
        },
      },
    ]);

  const serie = useMemo(() => datos.medidas.filter(m => m[grafica] != null).map(m => ({ fecha: m.fecha, v: m[grafica] as number })), [datos.medidas, grafica]);
  const fotos = datos.medidas.flatMap(m => (m.fotos ?? []).map(uri => ({ fecha: m.fecha, uri }))).reverse();

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido} keyboardShouldPersistTaps="handled">
      <View style={[s.fila, { justifyContent: 'space-between' }]}>
        <Pressable onPress={() => cambiarFecha(-1)} hitSlop={8}><Ionicons name="chevron-back" size={22} color={colores.texto} /></Pressable>
        <Text style={[s.texto, { fontWeight: '600' }]}>{fechaLarga(fecha)}</Text>
        <Pressable onPress={() => cambiarFecha(1)} hitSlop={8}><Ionicons name="chevron-forward" size={22} color={fecha < hoy() ? colores.texto : colores.borde} /></Pressable>
      </View>

      <Tarjeta estilo={{ gap: 10 }}>
        {[0, 2, 4].map(i => (
          <View key={i} style={[s.fila, { gap: 8, alignItems: 'flex-start' }]}>
            {PARTES.slice(i, i + 2).map(([k, nombre]) => (
              <View key={k} style={{ flex: 1 }}>
                <Campo etiqueta={nombre} unidad="cm" keyboardType="decimal-pad" value={valores[k]} onChangeText={t => setValores({ ...valores, [k]: t })} />
              </View>
            ))}
          </View>
        ))}
        <Boton texto="Guardar medidas" alPresionar={() => guardar()} />
        {actual ? <Boton texto="Borrar este día" secundario alPresionar={() => { borrarMedida(fecha); setValores(vacios()); }} /> : null}
      </Tarjeta>

      <TituloSeccion texto="Fotos de progreso" />
      <View style={[s.fila, { gap: 8 }]}>
        <View style={{ flex: 1 }}><Boton texto="Tomar foto" secundario alPresionar={() => agregarFoto(true)} /></View>
        <View style={{ flex: 1 }}><Boton texto="Elegir foto" secundario alPresionar={() => agregarFoto(false)} /></View>
      </View>
      <Text style={s.suave}>Las fotos se guardan solo en este teléfono, dentro de la app. Mantené presionada una para quitarla.</Text>
      {fotos.length ? (
        <ScrollView horizontal contentContainerStyle={{ gap: 8 }}>
          {fotos.map(f => (
            <Pressable key={f.uri} onLongPress={() => (f.fecha === fecha ? quitarFoto(f.uri) : setFecha(f.fecha))}>
              <Image source={{ uri: f.uri }} style={{ width: 120, height: 160, borderRadius: 8, backgroundColor: colores.tarjetaAlta }} />
              <Text style={[s.suave, { textAlign: 'center' }]}>{fechaCorta(f.fecha)}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <TituloSeccion texto="Tendencia" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ backgroundColor: colores.tarjetaAlta, borderRadius: 999, padding: 3, gap: 2 }}>
        {PARTES.map(([k, nombre]) => (
          <Pastilla key={k} texto={nombre} activa={grafica === k} alPresionar={() => setGrafica(k)} />
        ))}
      </ScrollView>
      <Tarjeta estilo={{ gap: 8 }}>
        <MiniLinea valores={serie.map(x => x.v)} color={colores.proteina} alto={140} ancho={ancho} puntos />
        {serie.length > 1 ? (
          <Text style={s.suave}>
            {fechaCorta(serie[0].fecha)}: {serie[0].v} cm → {fechaCorta(serie[serie.length - 1].fecha)}: {serie[serie.length - 1].v} cm
          </Text>
        ) : null}
      </Tarjeta>
    </ScrollView>
  );
}
