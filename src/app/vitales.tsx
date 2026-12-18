import { ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { MiniLinea } from '../components/graficas';
import { s, Tarjeta } from '../components/ui';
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
  const { datos } = useDatos();
  const ancho = Math.min(useWindowDimensions().width, 760) - 64;
  const rec = recuperacion(datos, hoy());
  const fechas = Array.from({ length: 30 }, (_, i) => sumarDias(hoy(), i - 29));

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      <Text style={s.tituloSeccion}>Recuperación de hoy</Text>
      {rec ? (
        <Tarjeta estilo={{ gap: 10 }}>
          <View style={[s.fila, { gap: 14 }]}>
            <View style={{ width: 72, height: 72, borderRadius: 36, borderWidth: 6, borderColor: colorRecuperacion(rec.nivel), alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: colores.texto, fontSize: 24, fontWeight: '800' }}>{rec.puntaje}</Text>
            </View>
            <Text style={[s.texto, { flex: 1 }]}>{rec.mensaje}</Text>
          </View>
          {rec.partes.map(p => (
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
        </Tarjeta>
      ) : (
        <Text style={s.suave}>Hace falta el sueño de anoche o unos días de variabilidad y pulso en reposo del Apple Watch.</Text>
      )}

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
