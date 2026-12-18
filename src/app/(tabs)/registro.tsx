import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton, Encabezado, Pastilla, s, Tarjeta } from '../../components/ui';
import { comidasParaMi, miPerfil, nubeDisponible, type ComidaCompartida } from '../../lib/nube';
import { nuevoId } from '../../lib/fechas';
import type { Entrada } from '../../lib/types';
import { sumar } from '../../lib/calculos';
import { desdeFecha, fechaLarga, hoy, horaTexto, sumarDias } from '../../lib/fechas';
import { metaDelDia } from '../../lib/metaEntreno';
import { calcularResumen } from '../../lib/resumen';
import { useDatos } from '../../lib/store';
import { colores } from '../../lib/theme';

const INICIAL = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
const HORAS_BASE = Array.from({ length: 17 }, (_, i) => i + 7); // 7 a. m. a 11 p. m.

export default function Registro() {
  const { datos, listo, borrarEntrada, guardarNota, actualizar, agregarEntrada } = useDatos();
  const [elegidas, setElegidas] = useState<Entrada[] | null>(null);
  const [diasCopia, setDiasCopia] = useState<string[]>([]);
  const [deLaPareja, setDeLaPareja] = useState<ComidaCompartida[]>([]);
  const nombrePareja = 'Tu pareja';

  useEffect(() => {
    if (!listo || !nubeDisponible() || !datos.ajustes.parejaUnida) return;
    miPerfil()
      .then(async yo => {
        if (!yo) return;
        setDeLaPareja(await comidasParaMi(yo.id, sumarDias(hoy(), -3)));
      })
      .catch(() => undefined);
  }, [listo, datos.ajustes.parejaUnida]);
  const pendientes = deLaPareja.filter(c => !datos.compartidasVistas.includes(c.id));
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

  const copiar = () => {
    if (!elegidas) return;
    for (const f of diasCopia) for (const { id: _id, origenId: _o, ...e } of elegidas) agregarEntrada({ ...e, fecha: f });
    Alert.alert('Copiado', `${elegidas.length === 1 ? elegidas[0].nombre : `${elegidas.length} alimentos`} a ${diasCopia.length} ${diasCopia.length === 1 ? 'día' : 'días'}.`);
    setElegidas(null);
    setDiasCopia([]);
  };

  const favorito = (e: Entrada) => {
    actualizar(d => ({
      ...d,
      favoritos: [{ id: nuevoId(), nombre: e.nombre, gramos: e.gramos, kcal: e.kcal, proteina: e.proteina, grasa: e.grasa, carbos: e.carbos }, ...d.favoritos.filter(f => f.nombre !== e.nombre)].slice(0, 40),
    }));
    setElegidas(null);
  };

  const aceptarCompartida = (c: ComidaCompartida, factor: number) => {
    for (const a of c.alimentos) {
      const r = (n: number) => Math.round(n * factor * 10) / 10;
      agregarEntrada({ fecha: c.fecha, hora: c.hora, nombre: a.nombre, gramos: a.gramos ? Math.round(a.gramos * factor) : null, kcal: Math.round(a.kcal * factor), proteina: r(a.proteina), grasa: r(a.grasa), carbos: r(a.carbos) });
    }
    actualizar(d => ({ ...d, compartidasVistas: [...d.compartidasVistas, c.id].slice(-200) }));
  };

  return (
    <View style={s.pantalla}>
      <Modal visible={!!elegidas} transparent animationType="slide" onRequestClose={() => setElegidas(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' }} onPress={() => setElegidas(null)} />
        {elegidas ? (
          <View style={{ backgroundColor: colores.tarjeta, padding: 16, paddingBottom: 36, gap: 10, borderTopLeftRadius: 16, borderTopRightRadius: 16 }}>
            <Text style={[s.texto, { fontWeight: '700', fontSize: 17 }]}>{elegidas.length === 1 ? elegidas[0].nombre : `${elegidas.length} alimentos de las ${horaTexto(elegidas[0].hora)}`}</Text>
            <Text style={s.suave}>Copiar a estos días (misma hora):</Text>
            <View style={[s.fila, { flexWrap: 'wrap' }]}>
              {Array.from({ length: 10 }, (_, i) => sumarDias(fecha, i - 2)).filter(f => f !== fecha).map(f => (
                <Pastilla key={f} texto={fechaLarga(f)} activa={diasCopia.includes(f)} alPresionar={() => setDiasCopia(x => (x.includes(f) ? x.filter(y => y !== f) : [...x, f]))} />
              ))}
            </View>
            <Boton texto={diasCopia.length ? `Copiar a ${diasCopia.length} ${diasCopia.length === 1 ? 'día' : 'días'}` : 'Elegí los días'} deshabilitado={!diasCopia.length} alPresionar={copiar} />
            {elegidas.length === 1 ? <Boton texto="Guardar en favoritos" secundario alPresionar={() => favorito(elegidas[0])} /> : null}
            {elegidas.length === 1 ? (
              <Boton texto="Borrar" secundario alPresionar={() => { const e = elegidas[0]; setElegidas(null); confirmarBorrado(e.id, e.nombre); }} />
            ) : null}
          </View>
        ) : null}
      </Modal>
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
        {pendientes.map(c => {
          const factor = c.metaKcalDe ? Math.round((meta.kcal / c.metaKcalDe) * 20) / 20 : 1;
          const kcal = c.alimentos.reduce((t, a) => t + a.kcal, 0);
          return (
            <Tarjeta key={c.id} estilo={{ gap: 6, marginBottom: 8, borderWidth: 1, borderColor: colores.grasa }}>
              <Text style={[s.texto, { fontWeight: '600' }]}>{nombrePareja} te compartió una comida · {fechaLarga(c.fecha)} {horaTexto(c.hora)}</Text>
              <Text style={s.suave} numberOfLines={2}>{c.alimentos.map(a => a.nombre).join(', ')}</Text>
              <Text style={s.suave}>Su porción: {Math.round(kcal)} kcal. Tu porción sugerida según tu meta: {Math.round(kcal * factor)} kcal (×{String(factor).replace('.', ',')}).</Text>
              <View style={[s.fila, { gap: 8 }]}>
                <View style={{ flex: 1 }}><Boton texto="Agregar mi porción" alPresionar={() => aceptarCompartida(c, factor)} /></View>
                <View style={{ flex: 1 }}><Boton texto="Igual que la suya" secundario alPresionar={() => aceptarCompartida(c, 1)} /></View>
              </View>
              <Text style={[s.suave, { textAlign: 'center' }]} onPress={() => actualizar(d => ({ ...d, compartidasVistas: [...d.compartidasVistas, c.id].slice(-200) }))}>Descartar</Text>
            </Tarjeta>
          );
        })}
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
                {items.length > 1 ? (
                  <Pressable onPress={() => { setDiasCopia([]); setElegidas(items); }} hitSlop={6} style={{ marginLeft: 8 }} accessibilityLabel="Copiar la comida completa">
                    <Ionicons name="copy-outline" size={16} color={colores.textoSuave} />
                  </Pressable>
                ) : null}
                {items.length ? (
                  <Text style={[s.suave, { marginLeft: 'auto' }]}>
                    {Math.round(sub.kcal)} kcal · {Math.round(sub.proteina)} P · {Math.round(sub.grasa)} G · {Math.round(sub.carbos)} C
                  </Text>
                ) : null}
              </View>
              {items.map(e => (
                <Pressable key={e.id} onPress={() => { setDiasCopia([]); setElegidas([e]); }} onLongPress={() => confirmarBorrado(e.id, e.nombre)} style={{ marginLeft: 64, backgroundColor: colores.tarjeta, borderRadius: 10, padding: 12, marginTop: 4 }}>
                  <Text style={s.texto}>{e.nombre}</Text>
                  <Text style={s.suave}>
                    {Math.round(e.kcal)} kcal · {e.proteina} P · {e.grasa} G · {e.carbos} C{e.gramos ? ` · ${e.gramos} g` : ''}
                  </Text>
                </Pressable>
              ))}
            </View>
          );
        })}
        <Text style={[s.suave, { textAlign: 'center', marginTop: 12 }]}>Tocá un alimento para copiarlo a otros días o guardarlo en favoritos. Mantenelo presionado para borrarlo.</Text>
      </ScrollView>
    </View>
  );
}
