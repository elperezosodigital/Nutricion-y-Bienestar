import { router } from 'expo-router';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { MiniLinea } from '../components/graficas';
import { Boton, s, Tarjeta } from '../components/ui';
import { cargaYMeta, vitalesRaros } from '../lib/bienestar';
import { miles } from '../lib/formato';
import { hoy, sumarDias } from '../lib/fechas';
import { colorRecuperacion, recuperacion } from '../lib/recuperacion';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import type { DiaFitness } from '../lib/types';

const VITALES: { clave: keyof DiaFitness; nombre: string; unidad: string; dec: number; color: string }[] = [
  { clave: 'fcReposo', nombre: 'Pulso en reposo', unidad: 'lpm', dec: 0, color: colores.mover },
  { clave: 'hrv', nombre: 'Variabilidad del pulso', unidad: 'ms', dec: 0, color: colores.carbos },
  { clave: 'spo2', nombre: 'Oxígeno en sangre', unidad: '%', dec: 1, color: colores.calorias },
  { clave: 'respiracion', nombre: 'Respiración al dormir', unidad: 'rpm', dec: 1, color: colores.dePie },
  { clave: 'tempMuneca', nombre: 'Temperatura de la muñeca', unidad: '°C', dec: 2, color: colores.grasa },
  { clave: 'vo2max', nombre: 'VO₂ máx.', unidad: 'ml/kg/min', dec: 1, color: colores.ejercicioAnillo },
];

export default function Vitales() {
  const { datos, actualizar } = useDatos();
  const ancho = Math.min(useWindowDimensions().width, 760) - 64;
  const rec = recuperacion(datos, hoy());
  const fechas = Array.from({ length: 30 }, (_, i) => sumarDias(hoy(), i - 29));
  const raros = vitalesRaros(datos, hoy());
  const carga = cargaYMeta(datos, hoy(), rec?.nivel ?? null);

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      <Text style={s.tituloSeccion}>¿Cómo te sentís hoy?</Text>
      <View style={[s.fila, { justifyContent: 'space-between' }]}>
        {['😫', '😕', '😐', '🙂', '💪'].map((e, i) => {
          const activo = datos.sensaciones[hoy()] === i + 1;
          return (
            <Pressable
              key={e}
              onPress={() => actualizar(d => ({ ...d, sensaciones: { ...d.sensaciones, [hoy()]: i + 1 } }))}
              style={{ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: activo ? colores.tarjetaAlta : 'transparent', borderWidth: activo ? 2 : 0, borderColor: colores.texto }}
            >
              <Text style={{ fontSize: 28 }}>{e}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={s.suave}>Lo que sentís corrige el puntaje hasta 15 puntos: el reloj no sabe si estás con gripe o con estrés.</Text>

      {raros ? (
        <Tarjeta estilo={{ gap: 6, borderWidth: 1, borderColor: colores.peligro }}>
          <Text style={[s.texto, { fontWeight: '600', color: colores.peligro }]}>Señales fuera de lo normal</Text>
          <Text style={s.texto}>{raros.mensaje}</Text>
          {raros.fuera.map(f => <Text key={f.nombre} style={s.suave}>{f.nombre}: {String(f.valor).replace('.', ',')} (tu normal: {String(f.normal).replace('.', ',')})</Text>)}
        </Tarjeta>
      ) : null}

      <Text style={s.tituloSeccion}>Recuperación de hoy</Text>
      {rec ? (
        <Tarjeta estilo={{ gap: 10 }}>
          <View style={[s.fila, { gap: 14 }]}>
            <View style={{ width: 72, height: 72, borderRadius: 36, borderWidth: 6, borderColor: colorRecuperacion(rec.nivel), alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: colores.texto, fontSize: 24, fontWeight: '800' }}>{rec.puntaje}</Text>
            </View>
            <Text style={[s.texto, { flex: 1 }]}>{rec.mensaje}</Text>
          </View>
          {rec.partes.filter(p => p.maximo > 0).map(p => (
            <View key={p.nombre} style={{ gap: 4 }}>
              <View style={[s.fila, { justifyContent: 'space-between' }]}>
                <Text style={s.texto}>{p.nombre}</Text>
                <Text style={s.suave}>{Math.round((p.puntos / p.maximo) * 100)} %</Text>
              </View>
              <View style={{ height: 6, backgroundColor: colores.tarjetaAlta, borderRadius: 3 }}>
                <View style={{ height: 6, width: `${(p.puntos / p.maximo) * 100}%`, backgroundColor: colorRecuperacion(rec.nivel), borderRadius: 3 }} />
              </View>
              <Text style={s.suave}>{p.detalle}</Text>
            </View>
          ))}
          {rec.partes.filter(p => p.maximo === 0).map(p => (
            <Text key={p.nombre} style={s.suave}>{p.nombre}: {p.detalle} ({p.puntos > 0 ? '+' : ''}{p.puntos} puntos)</Text>
          ))}
        </Tarjeta>
      ) : (
        <Text style={s.suave}>Hace falta el sueño de anoche o unos días de variabilidad y pulso en reposo del Apple Watch.</Text>
      )}

      {carga ? (
        <>
          <Text style={s.tituloSeccion}>Esfuerzo de hoy</Text>
          <Tarjeta estilo={{ gap: 6 }}>
            <Text style={[s.texto, { fontSize: 22, fontWeight: '700' }]}>
              {miles(carga.hoy)} <Text style={s.suave}>/ {miles(carga.meta)} kcal activas</Text>
            </Text>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: colores.tarjetaAlta }}>
              <View style={{ height: 8, borderRadius: 4, width: `${Math.min(100, (carga.hoy / Math.max(1, carga.meta)) * 100)}%`, backgroundColor: colores.mover }} />
            </View>
            <Text style={s.suave}>Meta según tu recuperación{datos.pausa ? ' y el modo pausa' : ''}. Carga de 7 días: {miles(carga.aguda)} por día contra {miles(carga.cronica)} de tu mes (×{String(carga.ratio).replace('.', ',')}).</Text>
            {carga.aviso ? <Text style={[s.texto, { color: carga.ratio > 1.3 ? colores.peligro : colores.textoSuave }]}>{carga.aviso}</Text> : null}
          </Tarjeta>
        </>
      ) : null}

      <Boton texto="Diario de hábitos y sueño" secundario alPresionar={() => router.push('/habitos-sueno')} />

      <Text style={s.tituloSeccion}>Últimos 30 días</Text>
      {VITALES.map(v => {
        const valores = fechas.map(f => datos.fitness[f]?.[v.clave]).filter((x): x is number => typeof x === 'number');
        if (!valores.length) return null;
        const ultimo = valores[valores.length - 1];
        return (
          <Tarjeta key={v.clave} estilo={{ gap: 6 }}>
            <View style={[s.fila, { justifyContent: 'space-between' }]}>
              <Text style={[s.texto, { fontWeight: '600' }]}>{v.nombre}</Text>
              <Text style={{ color: colores.texto, fontWeight: '700' }}>
                {ultimo.toLocaleString('es-CR', { maximumFractionDigits: v.dec })} <Text style={s.suave}>{v.unidad}</Text>
              </Text>
            </View>
            <MiniLinea valores={valores} color={v.color} alto={50} ancho={ancho} />
          </Tarjeta>
        );
      })}
      <Text style={s.suave}>Datos del Apple Watch leídos de Apple Salud. No es un diagnóstico médico.</Text>
    </ScrollView>
  );
}
