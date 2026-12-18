import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Boton, s, Tarjeta, TituloSeccion } from '../components/ui';
import { fechaCorta, hoy, sumarDias } from '../lib/fechas';
import { horasMin, miles } from '../lib/formato';
import { domingoDe, resumenSemana } from '../lib/semana';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import { peso, pesoEntero } from '../lib/unidades';

type Fila = { nombre: string; ahora: number | null; antes: number | null; fmt: (n: number) => string; mejorArriba: boolean | null };

/** Resumen de lunes a domingo: lo que mejoró y lo que falta. */
export default function ResumenSemanal() {
  const { datos } = useDatos();
  // Domingo, o lunes temprano: se ve la semana que acaba de cerrar.
  const base = useMemo(() => {
    const h = hoy();
    const dia = new Date(`${h}T12:00:00`).getDay();
    return dia === 1 ? sumarDias(h, -1) : domingoDe(h);
  }, []);
  const [hasta, setHasta] = useState(base);
  const fin = hasta > hoy() ? hoy() : hasta;
  const sem = useMemo(() => resumenSemana(datos, fin, sumarDias(hasta, -6)), [datos, fin, hasta]);
  const { actual: a, anterior: b } = sem;

  const filas: Fila[] = [
    { nombre: 'Calorías por día', ahora: a.kcal, antes: b.kcal, fmt: miles, mejorArriba: null },
    { nombre: 'Proteína por día', ahora: a.proteina, antes: b.proteina, fmt: n => `${n} g`, mejorArriba: true },
    { nombre: 'Cambio de peso', ahora: a.cambioPeso, antes: b.cambioPeso, fmt: n => peso(n, { signo: true }), mejorArriba: datos.perfil.objetivo === 'subir' ? true : datos.perfil.objetivo === 'bajar' ? false : null },
    { nombre: 'Sueño por noche', ahora: a.suenoMin, antes: b.suenoMin, fmt: horasMin, mejorArriba: true },
    { nombre: 'Pasos por día', ahora: a.pasos, antes: b.pasos, fmt: miles, mejorArriba: true },
    { nombre: 'Entrenos', ahora: sem.entrenos, antes: sem.entrenosAntes, fmt: n => `${n}`, mejorArriba: true },
    { nombre: 'Volumen levantado', ahora: sem.volumenKg || null, antes: sem.volumenAntes || null, fmt: n => pesoEntero(n), mejorArriba: true },
  ];

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={[s.contenido, { paddingBottom: 40 }]}>
      <View style={[s.fila, { justifyContent: 'space-between' }]}>
        <Pressable hitSlop={10} onPress={() => setHasta(sumarDias(hasta, -7))}>
          <Ionicons name="chevron-back" size={22} color={colores.texto} />
        </Pressable>
        <Text style={[s.texto, { fontWeight: '700', fontSize: 17 }]}>
          {fechaCorta(sem.desde)} – {fechaCorta(fin)}
        </Text>
        <Pressable hitSlop={10} disabled={hasta >= base} onPress={() => setHasta(sumarDias(hasta, 7))}>
          <Ionicons name="chevron-forward" size={22} color={hasta >= base ? colores.tarjetaAlta : colores.texto} />
        </Pressable>
      </View>

      <TituloSeccion texto="Lo que mejoró" />
      <Tarjeta estilo={{ gap: 8 }}>
        {sem.logros.length ? (
          sem.logros.map((x, i) => (
            <View key={i} style={[s.fila, { alignItems: 'flex-start' }]}>
              <Ionicons name="checkmark-circle" size={18} color={colores.carbos} />
              <Text style={[s.texto, { flex: 1 }]}>{x}</Text>
            </View>
          ))
        ) : (
          <Text style={s.suave}>Todavía no hay suficientes datos de esta semana.</Text>
        )}
      </Tarjeta>

      <TituloSeccion texto="Lo que falta" />
      <Tarjeta estilo={{ gap: 8 }}>
        {sem.pendientes.length ? (
          sem.pendientes.map((x, i) => (
            <View key={i} style={[s.fila, { alignItems: 'flex-start' }]}>
              <Ionicons name="arrow-forward-circle" size={18} color={colores.grasa} />
              <Text style={[s.texto, { flex: 1 }]}>{x}</Text>
            </View>
          ))
        ) : (
          <Text style={s.suave}>¡Nada pendiente! Semana redonda.</Text>
        )}
      </Tarjeta>

      <TituloSeccion texto="Contra la semana pasada" />
      <Tarjeta estilo={{ gap: 10 }}>
        {filas.map(f => {
          const dif = f.ahora != null && f.antes != null ? f.ahora - f.antes : null;
          const bueno = dif == null || dif === 0 || f.mejorArriba == null ? null : (dif > 0) === f.mejorArriba;
          return (
            <View key={f.nombre} style={[s.fila, { justifyContent: 'space-between' }]}>
              <Text style={[s.suave, { flex: 1 }]}>{f.nombre}</Text>
              <Text style={[s.suave, { width: 80, textAlign: 'right' }]}>{f.antes != null ? f.fmt(f.antes) : '—'}</Text>
              <Text style={[s.texto, { width: 90, textAlign: 'right', fontWeight: '600', color: bueno == null ? colores.texto : bueno ? colores.carbos : colores.mover }]}>
                {f.ahora != null ? f.fmt(f.ahora) : '—'}
              </Text>
            </View>
          );
        })}
        <Text style={[s.suave, { fontSize: 11 }]}>Gris: semana pasada · Blanco o color: esta semana</Text>
      </Tarjeta>

      {sem.records.length ? (
        <>
          <TituloSeccion texto="Récords de la semana" />
          <Tarjeta estilo={{ gap: 6 }}>
            {sem.records.map(r => (
              <Text key={r} style={s.texto}>🏆 {r}</Text>
            ))}
          </Tarjeta>
        </>
      ) : null}

      <Boton texto="Pedir consejos al entrenador" alPresionar={() => router.push('/entrenador')} />
    </ScrollView>
  );
}
