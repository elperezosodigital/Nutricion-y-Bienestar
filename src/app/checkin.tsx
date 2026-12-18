import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Boton, s, Tarjeta } from '../components/ui';
import { fechaLarga } from '../lib/fechas';
import { calcularResumen, fechaCheckinActual, prepararCheckin } from '../lib/resumen';
import { useDatos } from '../lib/store';
import { colores } from '../lib/theme';
import { peso, pesoEntero } from '../lib/unidades';

function Dato({ titulo, valor, unidad }: { titulo: string; valor: string; unidad?: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ color: colores.texto, fontSize: 22, fontWeight: '600' }}>
        {valor} {unidad ? <Text style={s.suave}>{unidad}</Text> : null}
      </Text>
      <Text style={s.suave}>{titulo}</Text>
    </View>
  );
}

const signo = (n: number) => (n > 0 ? `+${n}` : `${n}`);

export default function Checkin() {
  const { datos, guardarCheckin } = useDatos();
  const fecha = fechaCheckinActual(datos);
  const nuevo = useMemo(() => prepararCheckin(datos, fecha), [datos, fecha]);
  const { ultimoCheckin, meta: metaAnterior } = calcularResumen(datos);
  const cambioPeso =
    ultimoCheckin?.pesoTendenciaKg != null && nuevo.pesoTendenciaKg != null
      ? Math.round((nuevo.pesoTendenciaKg - ultimoCheckin.pesoTendenciaKg) * 10) / 10
      : null;

  return (
    <ScrollView style={s.pantalla} contentContainerStyle={s.contenido}>
      <Text style={s.suave}>Check-in del {fechaLarga(fecha).toLowerCase()}</Text>

      <Tarjeta estilo={{ gap: 14 }}>
        <Text style={[s.texto, { fontWeight: '600' }]}>Tu semana</Text>
        <View style={s.fila}>
          <Dato titulo="Promedio comido" valor={nuevo.promedioKcal != null ? String(nuevo.promedioKcal) : '—'} unidad="kcal" />
          <Dato titulo="Días registrados" valor={`${nuevo.diasRegistrados}/7`} />
        </View>
        <View style={s.fila}>
          <Dato titulo="Peso tendencia" valor={nuevo.pesoTendenciaKg != null ? peso(nuevo.pesoTendenciaKg) : '—'} />
          <Dato titulo="Cambio desde el último" valor={cambioPeso != null ? peso(cambioPeso, { signo: true }) : '—'} />
        </View>
      </Tarjeta>

      <Tarjeta estilo={{ gap: 10 }}>
        <Text style={[s.texto, { fontWeight: '600' }]}>Gasto energético</Text>
        <Text style={{ color: colores.calorias, fontSize: 28, fontWeight: '700' }}>{nuevo.gasto} kcal</Text>
        <Text style={s.suave}>
          {nuevo.gastoPorDatos
            ? `Calculado con lo que comiste y tu peso de las últimas 4 semanas${ultimoCheckin ? ` (antes ${ultimoCheckin.gasto} kcal)` : ''}.`
            : 'Todavía es una estimación por tu perfil: hacen falta 7 días de comidas y 2 pesajes en las últimas 4 semanas.'}
        </Text>
      </Tarjeta>

      <Tarjeta estilo={{ gap: 10 }}>
        <Text style={[s.texto, { fontWeight: '600' }]}>Nueva meta diaria</Text>
        {(
          [
            ['Calorías', 'kcal', colores.calorias, metaAnterior.kcal, nuevo.meta.kcal],
            ['Proteína', 'g', colores.proteina, metaAnterior.proteina, nuevo.meta.proteina],
            ['Grasa', 'g', colores.grasa, metaAnterior.grasa, nuevo.meta.grasa],
            ['Carbos', 'g', colores.carbos, metaAnterior.carbos, nuevo.meta.carbos],
          ] as const
        ).map(([nombre, unidad, color, antes, despues]) => (
          <View key={nombre} style={s.fila}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color, marginRight: 8 }} />
            <Text style={[s.texto, { flex: 1 }]}>{nombre}</Text>
            <Text style={s.suave}>{antes} → </Text>
            <Text style={[s.texto, { fontWeight: '600' }]}>{despues} {unidad}</Text>
          </View>
        ))}
      </Tarjeta>

      <Boton
        texto="Aplicar nueva meta"
        alPresionar={() => {
          guardarCheckin(nuevo);
          router.back();
        }}
      />
      <Boton texto="Ahora no" secundario alPresionar={() => router.back()} />
    </ScrollView>
  );
}
