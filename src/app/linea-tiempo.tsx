import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo } from 'react';
import { Image, ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { s, Tarjeta } from '../components/ui';
import { pesoTendencia } from '../lib/calculos';
import { buscarEjercicio, fmtKg, historialEjercicio } from '../lib/ejercicios';
import { fechaCorta } from '../lib/fechas';
import { medallas } from '../lib/medallas';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';

interface Evento {
  fecha: string;
  icono: keyof typeof Ionicons.glyphMap;
  color: string;
  titulo: string;
  detalle?: string;
  fotos?: string[];
}

/** Antes y después: fotos, peso, medidas, récords del gym y medallas en una sola línea de tiempo. */
export default function LineaTiempo() {
  const { datos } = useDatos();
  const ancho = Math.min(useWindowDimensions().width, 760) - 48;

  const { eventos, antes, despues } = useMemo(() => {
    const ev: Evento[] = [];
    const tend = pesoTendencia(datos.pesajes);
    const pesoEn = (f: string) => [...tend].reverse().find(t => t.fecha <= f)?.kg ?? null;
    // Medidas y fotos
    for (const m of datos.medidas) {
      const partes = [m.cintura != null ? `cintura ${m.cintura} cm` : null, m.cadera != null ? `cadera ${m.cadera} cm` : null, m.brazo != null ? `brazo ${m.brazo} cm` : null].filter(Boolean);
      const peso = pesoEn(m.fecha);
      ev.push({ fecha: m.fecha, icono: m.fotos?.length ? 'camera' : 'body', color: colores.proteina, titulo: m.fotos?.length ? 'Fotos de progreso' : 'Medidas', detalle: [peso ? `${fmtKg(peso)} kg` : null, ...partes].filter(Boolean).join(' · '), fotos: m.fotos });
    }
    // Peso: un punto por mes (último pesaje del mes)
    const porMes = new Map<string, { fecha: string; kg: number }>();
    for (const t of tend) porMes.set(t.fecha.slice(0, 7), t);
    for (const t of porMes.values()) ev.push({ fecha: t.fecha, icono: 'scale', color: colores.calorias, titulo: `Peso tendencia ${fmtKg(Math.round(t.kg * 10) / 10)} kg` });
    // Récords del gym
    const terminadas = datos.sesiones.filter(x => x.fin);
    const ids = [...new Set(terminadas.flatMap(x => x.ejercicios.map(e => e.ejercicioId)))];
    for (const id of ids) {
      let mejor = 0;
      historialEjercicio(id, terminadas).forEach((h, i) => {
        if (i > 0 && h.unoRM > mejor + 0.01) ev.push({ fecha: h.fecha, icono: 'barbell', color: colores.carbos, titulo: `Récord en ${buscarEjercicio(id, datos.misEjercicios).nombre}`, detalle: `1RM estimado ${fmtKg(h.unoRM)} kg` });
        mejor = Math.max(mejor, h.unoRM);
      });
    }
    // Medallas logradas con fecha
    for (const m of medallas(datos)) if (m.logrado && m.fecha) ev.push({ fecha: m.fecha, icono: 'ribbon', color: colores.grasa, titulo: `Medalla: ${m.nombre}` });
    ev.sort((a, b) => b.fecha.localeCompare(a.fecha));
    const conFotos = datos.medidas.filter(m => m.fotos?.length).sort((a, b) => a.fecha.localeCompare(b.fecha));
    const a = conFotos[0], d = conFotos.length > 1 ? conFotos[conFotos.length - 1] : undefined;
    return {
      eventos: ev,
      antes: a ? { fecha: a.fecha, foto: a.fotos![0], peso: pesoEn(a.fecha), cintura: a.cintura } : null,
      despues: d ? { fecha: d.fecha, foto: d.fotos![d.fotos!.length - 1], peso: pesoEn(d.fecha), cintura: d.cintura } : null,
    };
  }, [datos]);

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      {antes && despues ? (
        <Tarjeta estilo={{ gap: 10 }}>
          <Text style={[s.texto, { fontWeight: '700' }]}>Antes y después</Text>
          <View style={[s.fila, { gap: 8 }]}>
            {[antes, despues].map((x, i) => (
              <View key={i} style={{ flex: 1, gap: 4 }}>
                <Image source={{ uri: x.foto }} style={{ width: '100%', height: (ancho / 2) * 1.33, borderRadius: 10, backgroundColor: colores.tarjetaAlta }} />
                <Text style={[s.texto, { fontWeight: '600' }]}>{fechaCorta(x.fecha)}</Text>
                <Text style={s.suave}>
                  {x.peso ? `${fmtKg(Math.round(x.peso * 10) / 10)} kg` : '—'}
                  {x.cintura != null ? ` · cintura ${x.cintura}` : ''}
                </Text>
              </View>
            ))}
          </View>
          {antes.peso && despues.peso ? (
            <Text style={{ color: colores.carbos, fontWeight: '600' }}>
              {despues.peso <= antes.peso ? '−' : '+'}
              {fmtKg(Math.abs(Math.round((despues.peso - antes.peso) * 10) / 10))} kg
              {antes.cintura != null && despues.cintura != null ? ` · cintura ${despues.cintura - antes.cintura <= 0 ? '−' : '+'}${Math.abs(Math.round((despues.cintura - antes.cintura) * 10) / 10)} cm` : ''}
            </Text>
          ) : null}
        </Tarjeta>
      ) : (
        <Text style={s.suave}>Guardá fotos de progreso en Más › Medidas y fotos en dos fechas distintas para ver el antes y después.</Text>
      )}

      {eventos.map((e, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ alignItems: 'center', width: 28 }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: e.color, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={e.icono} size={15} color="#121212" />
            </View>
            {i < eventos.length - 1 ? <View style={{ flex: 1, width: 2, backgroundColor: colores.borde, marginTop: 2 }} /> : null}
          </View>
          <View style={{ flex: 1, paddingBottom: 16, gap: 2 }}>
            <Text style={s.suave}>{fechaCorta(e.fecha)} {e.fecha.slice(0, 4)}</Text>
            <Text style={[s.texto, { fontWeight: '600' }]}>{e.titulo}</Text>
            {e.detalle ? <Text style={s.suave}>{e.detalle}</Text> : null}
            {e.fotos?.length ? (
              <ScrollView horizontal contentContainerStyle={{ gap: 6, marginTop: 4 }}>
                {e.fotos.map(uri => (
                  <Image key={uri} source={{ uri }} style={{ width: 70, height: 93, borderRadius: 8, backgroundColor: colores.tarjetaAlta }} />
                ))}
              </ScrollView>
            ) : null}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
