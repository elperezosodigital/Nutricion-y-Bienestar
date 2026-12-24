import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { Anillos, Barras } from '../components/graficas';
import { s, Tarjeta } from '../components/ui';
import { desdeFecha, fechaCorta, fechaLarga, hoy, sumarDias } from '../lib/fechas';
import { avancesAnillos, pasosDe, rachaMover } from '../lib/fitness';
import { miles } from '../lib/formato';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';

const INICIAL = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

function Enlace({ icono, texto, detalle, ruta }: { icono: keyof typeof Ionicons.glyphMap; texto: string; detalle: string; ruta: '/tendencias' | '/medallas' | '/vitales' | '/ejercicio' }) {
  return (
    <Pressable onPress={() => router.push(ruta)}>
      <Tarjeta estilo={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
        <Ionicons name={icono} size={22} color={colores.texto} />
        <View style={{ flex: 1 }}>
          <Text style={[s.texto, { fontWeight: '600' }]}>{texto}</Text>
          <Text style={s.suave}>{detalle}</Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color={colores.textoSuave} />
      </Tarjeta>
    </Pressable>
  );
}

export default function Actividad() {
  const { datos } = useDatos();
  const ancho = Math.min(useWindowDimensions().width, 760) - 64;
  const [fecha, setFecha] = useState(hoy());
  // La semana que se ve no se mueve al tocar un día: solo cuando el día elegido queda fuera de ella.
  const [finSemana, setFinSemana] = useState(hoy());
  const fechas = Array.from({ length: 7 }, (_, i) => sumarDias(finSemana, i - 6));
  const irA = (f: string) => {
    if (f > hoy()) return;
    setFecha(f);
    if (f > finSemana) setFinSemana(f);
    else if (f < sumarDias(finSemana, -6)) setFinSemana(sumarDias(f, 6) > hoy() ? hoy() : sumarDias(f, 6));
  };
  const moverSemana = (n: number) => {
    const fin = sumarDias(finSemana, 7 * n);
    const nuevoFin = fin > hoy() ? hoy() : fin;
    setFinSemana(nuevoFin);
    setFecha(nuevoFin);
  };
  const dia = datos.fitness[fecha];
  const pasos = fechas.map(f => pasosDe(datos, f) ?? 0);
  const racha = rachaMover(datos, hoy());

  const fila = (color: string, nombre: string, valor: number | null | undefined, meta: number | null | undefined, unidad: string) => (
    <View style={{ gap: 2 }}>
      <Text style={[s.texto, { fontWeight: '600' }]}>{nombre}</Text>
      <Text style={{ color, fontSize: 24, fontWeight: '700' }}>
        {valor ?? '—'}/{meta ?? '—'} <Text style={{ fontSize: 15 }}>{unidad}</Text>
      </Text>
    </View>
  );

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      <View style={[s.fila, { justifyContent: 'space-between' }]}>
        <Pressable onPress={() => irA(sumarDias(fecha, -1))} hitSlop={10}>
          <Ionicons name="chevron-back" size={22} color={colores.texto} />
        </Pressable>
        <Text style={[s.texto, { fontWeight: '700', fontSize: 17 }]}>{fechaLarga(fecha)}</Text>
        <Pressable onPress={() => irA(sumarDias(fecha, 1))} hitSlop={10}>
          <Ionicons name="chevron-forward" size={22} color={fecha < hoy() ? colores.texto : colores.borde} />
        </Pressable>
      </View>

      <Tarjeta estilo={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
        <Anillos avances={avancesAnillos(dia)} tam={150} />
        <View style={{ flex: 1, gap: 10 }}>
          {fila(colores.mover, 'Moverse', dia?.mover, dia?.moverMeta, 'kcal')}
          {fila(colores.ejercicioAnillo, 'Ejercicio', dia?.ejercicio, dia?.ejercicioMeta, 'min')}
          {fila(colores.dePie, 'De pie', dia?.dePie, dia?.dePieMeta, 'h')}
        </View>
      </Tarjeta>
      {!dia ? <Text style={s.suave}>Sin datos de Fitness para este día. Los anillos llegan del Apple Watch a través de Apple Salud (Más › Apple Salud).</Text> : null}

      <Tarjeta estilo={{ gap: 8 }}>
        <View style={[s.fila, { justifyContent: 'space-between' }]}>
          <Pressable onPress={() => moverSemana(-1)} hitSlop={10}>
            <Ionicons name="chevron-back" size={18} color={colores.textoSuave} />
          </Pressable>
          <Text style={s.suave}>
            {fechaCorta(fechas[0])} – {fechaCorta(fechas[6])}
          </Text>
          <Pressable onPress={() => finSemana < hoy() && moverSemana(1)} hitSlop={10}>
            <Ionicons name="chevron-forward" size={18} color={finSemana < hoy() ? colores.textoSuave : colores.borde} />
          </Pressable>
        </View>
        <View style={[s.fila, { justifyContent: 'space-between' }]}>
          {fechas.map(f => {
            const elegido = f === fecha;
            return (
              <Pressable
                key={f}
                onPress={() => irA(f)}
                style={{ alignItems: 'center', gap: 4, paddingVertical: 6, paddingHorizontal: 4, borderRadius: 12, backgroundColor: elegido ? colores.tarjetaAlta : 'transparent', borderWidth: elegido ? 1 : 0, borderColor: colores.texto }}
              >
                <Anillos avances={avancesAnillos(datos.fitness[f])} tam={36} grosor={4} />
                <Text style={[s.suave, elegido && { color: colores.texto, fontWeight: '700' }]}>{INICIAL[desdeFecha(f).getDay()]}</Text>
                <Text style={[s.suave, { fontSize: 11 }, elegido && { color: colores.texto, fontWeight: '700' }]}>{Number(f.slice(8))}</Text>
              </Pressable>
            );
          })}
        </View>
        {racha > 0 ? <Text style={s.texto}>Racha de Moverse: {racha} {racha === 1 ? 'día' : 'días'} seguidos</Text> : null}
      </Tarjeta>

      <View style={[s.fila, { gap: 10 }]}>
        {[
          ['Pasos', pasosDe(datos, fecha) != null ? miles(pasosDe(datos, fecha) as number) : '—'],
          ['Distancia', dia?.distanciaKm != null ? `${dia.distanciaKm.toString().replace('.', ',')} km` : '—'],
          ['Calorías activas', dia?.mover != null ? `${miles(dia.mover)}` : '—'],
        ].map(([n, v]) => (
          <Tarjeta key={n} estilo={{ flex: 1, padding: 12 }}>
            <Text style={s.suave}>{n}</Text>
            <Text style={{ color: colores.texto, fontSize: 18, fontWeight: '700' }}>{v}</Text>
          </Tarjeta>
        ))}
      </View>

      <Tarjeta estilo={{ gap: 6 }}>
        <Text style={s.suave}>Pasos · 7 días</Text>
        <Barras valores={pasos} etiquetas={fechas.map(f => INICIAL[desdeFecha(f).getDay()])} color={colores.proteina} alto={110} ancho={ancho} resaltar={fechas.indexOf(fecha)} />
      </Tarjeta>

      <Enlace icono="trending-up-outline" texto="Tendencias" detalle="Últimos 90 días contra el año" ruta="/tendencias" />
      <Enlace icono="ribbon-outline" texto="Medallas" detalle="Rachas, récords y metas logradas" ruta="/medallas" />
      <Enlace icono="heart-outline" texto="Corazón y recuperación" detalle="Pulso en reposo, variabilidad, oxígeno y más" ruta="/vitales" />
      <Enlace icono="barbell-outline" texto="Entrenamientos" detalle="Gym y Apple Watch" ruta="/ejercicio" />
    </ScrollView>
  );
}
