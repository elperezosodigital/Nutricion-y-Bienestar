import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Encabezado, s } from '../../components/ui';
import { sumar } from '../../lib/calculos';
import { desdeFecha, fechaLarga, hoy, horaTexto, sumarDias } from '../../lib/fechas';
import { metaDelDia } from '../../lib/metaEntreno';
import { calcularResumen } from '../../lib/resumen';
import { useDatos } from '../../lib/store';
import { colores } from '../../lib/theme';

const INICIAL = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
const HORAS_BASE = Array.from({ length: 17 }, (_, i) => i + 7); // 7 a. m. a 11 p. m.

export default function Registro() {
  const { datos, listo, borrarEntrada, guardarNota } = useDatos();
  const arriba = useSafeAreaInsets().top;
  const [fecha, setFecha] = useState(hoy());
  const [nota, setNota] = useState('');
  useEffect(() => setNota(datos.notas[fecha] ?? ''), [fecha, listo]); // eslint-disable-line react-hooks/exhaustive-deps
  const { meta } = metaDelDia(datos, fecha);
  const delDia = datos.entradas.filter(e => e.fecha === fecha);
  const total = sumar(delDia);
  // Siempre de 7 a. m. a 11 p. m., más cualquier hora fuera de ese rango que tenga comidas.
  const horas = [...new Set([...HORAS_BASE, ...delDia.map(e => e.hora)])].sort((a, b) => a - b);
  // Semana de lunes a domingo que contiene la fecha elegida.
  const dia = desdeFecha(fecha).getDay();
  const lunes = sumarDias(fecha, -((dia + 6) % 7));
  const semana = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));

  const restante = (v: number, m: number) => Math.max(Math.round(m - v), 0);

  const confirmarBorrado = (id: string, nombre: string) =>
    Alert.alert('Borrar alimento', `¿Borrar “${nombre}” del registro?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Borrar', style: 'destructive', onPress: () => borrarEntrada(id) },
    ]);

  return (
    <View style={s.pantalla}>
      <View style={{ paddingTop: arriba + 8, paddingHorizontal: 16, gap: 10 }}>
        <Encabezado
          texto={fechaLarga(fecha)}
          derecha={
            <View style={s.fila}>
              <Pressable onPress={() => setFecha(sumarDias(fecha, -7))} hitSlop={8}>
                <Ionicons name="chevron-back" size={22} color={colores.texto} />
              </Pressable>
              <Pressable onPress={() => setFecha(hoy())} hitSlop={8}>
                <Ionicons name="calendar-outline" size={20} color={colores.texto} />
              </Pressable>
              <Pressable onPress={() => setFecha(sumarDias(fecha, 7))} hitSlop={8}>
                <Ionicons name="chevron-forward" size={22} color={colores.texto} />
              </Pressable>
            </View>
          }
        />
        <View style={[s.fila, { justifyContent: 'space-between' }]}>
          {semana.map(f => {
            const activo = f === fecha;
            const d = desdeFecha(f);
            return (
              <Pressable key={f} onPress={() => setFecha(f)} style={{ alignItems: 'center', width: 40, paddingVertical: 6, borderRadius: 20, borderWidth: 1.5, borderColor: activo ? colores.principal : colores.borde, backgroundColor: activo ? colores.tarjetaAlta : 'transparent' }}>
                <Text style={{ color: colores.texto, fontSize: 15, fontWeight: '600' }}>{d.getDate()}</Text>
                <Text style={{ color: colores.textoSuave, fontSize: 10 }}>{INICIAL[d.getDay()]}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={[s.fila, { justifyContent: 'space-between' }]}>
          {[
            { t: `${restante(total.kcal, meta.kcal)} kcal`, c: colores.calorias },
            { t: `P ${restante(total.proteina, meta.proteina)}`, c: colores.proteina },
            { t: `G ${restante(total.grasa, meta.grasa)}`, c: colores.grasa },
            { t: `C ${restante(total.carbos, meta.carbos)}`, c: colores.carbos },
          ].map(x => (
            <View key={x.t} style={{ flex: 1, marginHorizontal: 3 }}>
              <Text style={{ color: colores.texto, fontSize: 12 }}>{x.t} <Text style={s.suave}>rest.</Text></Text>
              <View style={{ height: 3, backgroundColor: x.c, borderRadius: 2, marginTop: 3 }} />
            </View>
          ))}
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        <View style={[s.fila, { gap: 8, marginBottom: 10 }]}>
          <TextInput
            placeholder="Nota del día (cómo te sentiste, comida afuera…)"
            placeholderTextColor={colores.textoSuave}
            value={nota}
            onChangeText={setNota}
            onBlur={() => guardarNota(fecha, nota)}
            multiline
            style={{ flex: 1, backgroundColor: colores.tarjeta, color: colores.texto, borderRadius: 10, padding: 10, fontSize: 14 }}
          />
          <Pressable onPress={() => router.push({ pathname: '/nutrientes', params: { fecha } })} hitSlop={6} accessibilityLabel="Nutrientes del día" style={{ backgroundColor: colores.tarjeta, borderRadius: 10, padding: 10 }}>
            <Ionicons name="nutrition-outline" size={20} color={colores.texto} />
          </Pressable>
        </View>
        {horas.map(h => {
          const items = delDia.filter(e => e.hora === h);
          const sub = sumar(items);
          return (
            <View key={h} style={{ marginBottom: 6 }}>
              <View style={[s.fila, { minHeight: 34 }]}>
                <Text style={{ color: colores.textoSuave, fontSize: 12, width: 64 }}>{horaTexto(h)}</Text>
                <Pressable onPress={() => router.push({ pathname: '/agregar', params: { fecha, hora: String(h) } })} hitSlop={6}>
                  <Ionicons name="add-circle-outline" size={20} color={colores.textoSuave} />
                </Pressable>
                {items.length ? (
                  <Text style={[s.suave, { marginLeft: 'auto' }]}>
                    {Math.round(sub.kcal)} kcal · {Math.round(sub.proteina)} P · {Math.round(sub.grasa)} G · {Math.round(sub.carbos)} C
                  </Text>
                ) : null}
              </View>
              {items.map(e => (
                <Pressable key={e.id} onLongPress={() => confirmarBorrado(e.id, e.nombre)} style={{ marginLeft: 64, backgroundColor: colores.tarjeta, borderRadius: 10, padding: 12, marginTop: 4 }}>
                  <Text style={s.texto}>{e.nombre}</Text>
                  <Text style={s.suave}>
                    {Math.round(e.kcal)} kcal · {e.proteina} P · {e.grasa} G · {e.carbos} C{e.gramos ? ` · ${e.gramos} g` : ''}
                  </Text>
                </Pressable>
              ))}
            </View>
          );
        })}
        <Text style={[s.suave, { textAlign: 'center', marginTop: 12 }]}>Mantené presionado un alimento para borrarlo.</Text>
      </ScrollView>
    </View>
  );
}
